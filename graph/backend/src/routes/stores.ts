import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';
import { authMiddleware, optionalAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validation.js';
import { search_stores, type SearchParams } from '../lib/search.js';
import { map_product, map_store, refresh_rating, store_categories, type ProductRow, type StoreRow } from '../lib/stores.js';
import { haversineM } from '../osm/geo.js';

const router = Router();

const list = z
  .string()
  .optional()
  .transform(value => (value ? value.split(',').map(item => item.trim()).filter(Boolean).slice(0, 20) : []));
const flag = z
  .enum(['true', 'false', '1', '0'])
  .optional()
  .transform(value => value === 'true' || value === '1');

const search_schema = z.object({
  q: z.string().trim().max(120).optional(),
  category: list,
  type: list,
  tag: list,
  open_now: flag,
  delivery: flag,
  pickup: flag,
  cold_chain: flag,
  in_stock: flag,
  verified: flag,
  favorites: flag,
  min_rating: z.coerce.number().min(0).max(5).default(0),
  max_price_level: z.coerce.number().int().min(1).max(3).default(3),
  sort: z.string().default(''),
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(60).default(20),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  mode: z.enum(['walk', 'drive']).default('drive'),
  optimize: z.enum(['distance', 'time']).default('distance'),
  max_km: z.coerce.number().min(0.2).max(200).optional(),
});

router.get('/', optionalAuth, validateQuery(search_schema), (req: AuthenticatedRequest, res) => {
  const q = req.query as unknown as z.infer<typeof search_schema>;
  if (q.favorites && !req.user) throw new AppError('UNAUTHORIZED', 'Sign in to see your saved stores', 401);
  const has_point = q.lat !== undefined && q.lng !== undefined;
  const params: SearchParams = {
    q: q.q,
    categories: q.category,
    types: q.type,
    tags: q.tag,
    open_now: q.open_now,
    delivery: q.delivery,
    pickup: q.pickup,
    cold_chain: q.cold_chain,
    in_stock: q.in_stock,
    verified: q.verified,
    min_rating: q.min_rating,
    max_price_level: q.max_price_level,
    favorites_user: q.favorites ? req.user!.id : undefined,
    sort: q.sort,
    page: q.page,
    page_size: q.page_size,
    lat: has_point ? q.lat : undefined,
    lng: has_point ? q.lng : undefined,
    mode: q.mode,
    optimize: q.optimize,
    max_km: has_point ? q.max_km : undefined,
  };
  const result = search_stores(params);
  let favorite_ids: string[] = [];
  if (req.user) {
    favorite_ids = (db.prepare('SELECT store_id FROM favorites WHERE user_id = ?').all(req.user.id) as { store_id: string }[]).map(row => row.store_id);
  }
  const favorites = new Set(favorite_ids);
  res.json({ ...result, data: result.data.map(store => ({ ...store, isFavorite: favorites.has(store.id) })) });
});

router.get('/:id', optionalAuth, (req: AuthenticatedRequest, res) => {
  const row = db.prepare('SELECT * FROM stores WHERE id = ?').get(req.params.id) as StoreRow | undefined;
  if (!row || (!row.is_active && req.user?.role !== 'admin')) throw new AppError('STORE_NOT_FOUND', 'Store not found', 404);
  const favorite = req.user ? Boolean(db.prepare('SELECT 1 FROM favorites WHERE user_id = ? AND store_id = ?').get(req.user.id, row.id)) : false;
  const product_total = (db.prepare('SELECT COUNT(*) AS total FROM products WHERE store_id = ?').get(row.id) as { total: number }).total;
  const rating_rows = db.prepare('SELECT rating, COUNT(*) AS total FROM reviews WHERE store_id = ? GROUP BY rating').all(row.id) as { rating: number; total: number }[];
  const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const entry of rating_rows) distribution[entry.rating] = entry.total;
  res.json({
    data: map_store(row, {
      isFavorite: favorite,
      productCount: product_total,
      categories: store_categories(row.id).map(category => ({ id: category.id, slug: category.slug, name: category.name, icon: category.icon, productCount: category.product_count })),
      ratingDistribution: distribution,
    }),
  });
});

const products_schema = z.object({
  category: z.string().optional(),
  q: z.string().trim().max(80).optional(),
  in_stock: flag,
  tag: list,
});

router.get('/:id/products', validateQuery(products_schema), (req, res) => {
  const q = req.query as unknown as z.infer<typeof products_schema>;
  const conditions = ['p.store_id = ?'];
  const values: unknown[] = [req.params.id];
  if (q.category) {
    conditions.push('c.slug = ?');
    values.push(q.category);
  }
  if (q.q) {
    conditions.push("(p.name LIKE ? ESCAPE '\\' OR p.brand LIKE ? ESCAPE '\\')");
    const term = `%${q.q.replace(/[%_\\]/g, match => `\\${match}`)}%`;
    values.push(term, term);
  }
  if (q.in_stock) conditions.push('p.in_stock = 1');
  for (const tag of q.tag) {
    conditions.push('p.tags LIKE ?');
    values.push(`%"${tag}"%`);
  }
  const rows = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p JOIN categories c ON c.id = p.category_id
    WHERE ${conditions.join(' AND ')} ORDER BY c.sort_order, p.name
  `).all(...values) as ProductRow[];
  res.json({ data: rows.map(map_product) });
});

router.get('/:id/reviews', (req, res) => {
  const rows = db.prepare(`
    SELECT r.id, r.rating, r.comment, r.created_at, r.user_id, u.name AS user_name, u.avatar_url
    FROM reviews r JOIN users u ON u.id = r.user_id
    WHERE r.store_id = ? ORDER BY r.created_at DESC LIMIT 100
  `).all(req.params.id) as { id: string; rating: number; comment: string | null; created_at: string; user_id: string; user_name: string; avatar_url: string | null }[];
  res.json({
    data: rows.map(row => ({ id: row.id, rating: row.rating, comment: row.comment, createdAt: row.created_at, userId: row.user_id, userName: row.user_name, userAvatarUrl: row.avatar_url })),
  });
});

router.post(
  '/:id/reviews',
  authMiddleware,
  validateBody(z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(600).optional() })),
  (req: AuthenticatedRequest, res) => {
    const store = db.prepare('SELECT id FROM stores WHERE id = ? AND is_active = 1').get(req.params.id);
    if (!store) throw new AppError('STORE_NOT_FOUND', 'Store not found', 404);
    const existing = db.prepare('SELECT id FROM reviews WHERE store_id = ? AND user_id = ?').get(req.params.id, req.user!.id) as { id: string } | undefined;
    if (existing) {
      db.prepare('UPDATE reviews SET rating = ?, comment = ? WHERE id = ?').run(req.body.rating, req.body.comment || null, existing.id);
    } else {
      db.prepare('INSERT INTO reviews (id, store_id, user_id, rating, comment) VALUES (?, ?, ?, ?, ?)').run(uuidv4(), req.params.id, req.user!.id, req.body.rating, req.body.comment || null);
    }
    refresh_rating(req.params.id as string);
    res.status(existing ? 200 : 201).json({ ok: true });
  },
);

router.delete('/:id/reviews/mine', authMiddleware, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM reviews WHERE store_id = ? AND user_id = ?').run(req.params.id, req.user!.id);
  refresh_rating(req.params.id as string);
  res.json({ ok: true });
});

router.get('/:id/nearby', (req, res) => {
  const row = db.prepare('SELECT * FROM stores WHERE id = ?').get(req.params.id) as StoreRow | undefined;
  if (!row) throw new AppError('STORE_NOT_FOUND', 'Store not found', 404);
  const others = db.prepare('SELECT * FROM stores WHERE is_active = 1 AND id != ?').all(row.id) as StoreRow[];
  const data = others
    .map(other => ({ other, straight: haversineM(row.lat, row.lng, other.lat, other.lng) }))
    .sort((a, b) => a.straight - b.straight)
    .slice(0, 4)
    .map(item => map_store(item.other, { straightM: Math.round(item.straight) }));
  res.json({ data });
});

export default router;
