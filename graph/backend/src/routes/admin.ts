import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';
import { authMiddleware, requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import { remove_upload, store_image_upload } from '../middleware/upload.js';
import { validateBody, validateQuery } from '../middleware/validation.js';
import { normalize_hours } from '../lib/hours.js';
import { map_product, map_store, refresh_rating, type ProductRow, type StoreRow } from '../lib/stores.js';
import { find_user, map_user, type UserRow } from '../lib/users.js';
import { importOsmFolder, listOsmFiles } from '../osm/importer.js';
import { seed_categories } from '../seed/accounts.js';
import { DIETARY_TAGS, STORE_TYPES } from '../seed/catalog.js';
import { sync_stores_from_osm } from '../seed/stores_from_osm.js';
import { osm_status } from './graph.js';

const router = Router();
router.use(authMiddleware, requireRole('admin'));

const page_schema = z.object({
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(100).default(15),
});

const like = (value: string) => `%${value.replace(/[%_\\]/g, match => `\\${match}`)}%`;

router.get('/stats', (_req, res) => {
  const count = (sql: string) => (db.prepare(sql).get() as { total: number }).total;
  const by_type = db.prepare('SELECT store_type AS type, COUNT(*) AS total FROM stores GROUP BY store_type ORDER BY total DESC').all() as { type: string; total: number }[];
  const by_category = db.prepare(`
    SELECT c.name, COUNT(p.id) AS total FROM categories c LEFT JOIN products p ON p.category_id = c.id GROUP BY c.id ORDER BY c.sort_order
  `).all() as { name: string; total: number }[];
  const recent_reviews = db.prepare(`
    SELECT r.id, r.rating, r.comment, r.created_at, s.name AS store_name, u.name AS user_name
    FROM reviews r JOIN stores s ON s.id = r.store_id JOIN users u ON u.id = r.user_id ORDER BY r.created_at DESC LIMIT 5
  `).all() as { id: string; rating: number; comment: string | null; created_at: string; store_name: string; user_name: string }[];
  const top_stores = db.prepare('SELECT id, name, average_rating, review_count FROM stores WHERE review_count > 0 ORDER BY average_rating DESC, review_count DESC LIMIT 5').all() as {
    id: string; name: string; average_rating: number; review_count: number;
  }[];
  res.json({
    totals: {
      stores: count('SELECT COUNT(*) AS total FROM stores'),
      activeStores: count('SELECT COUNT(*) AS total FROM stores WHERE is_active = 1'),
      verifiedStores: count('SELECT COUNT(*) AS total FROM stores WHERE is_verified = 1'),
      products: count('SELECT COUNT(*) AS total FROM products'),
      outOfStock: count('SELECT COUNT(*) AS total FROM products WHERE in_stock = 0'),
      categories: count('SELECT COUNT(*) AS total FROM categories'),
      buyers: count("SELECT COUNT(*) AS total FROM users WHERE role = 'buyer'"),
      admins: count("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'"),
      reviews: count('SELECT COUNT(*) AS total FROM reviews'),
      storesWithoutProducts: count('SELECT COUNT(*) AS total FROM stores WHERE id NOT IN (SELECT store_id FROM products)'),
    },
    byType: by_type,
    byCategory: by_category,
    recentReviews: recent_reviews.map(row => ({ id: row.id, rating: row.rating, comment: row.comment, createdAt: row.created_at, storeName: row.store_name, userName: row.user_name })),
    topStores: top_stores.map(row => ({ id: row.id, name: row.name, averageRating: row.average_rating, reviewCount: row.review_count })),
    osm: osm_status(),
  });
});

const store_schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  description: z.string().trim().max(1000).nullable().optional(),
  storeType: z.enum(STORE_TYPES),
  address: z
    .object({
      street: z.string().trim().max(160).nullable().optional(),
      city: z.string().trim().max(80).nullable().optional(),
      state: z.string().trim().max(80).nullable().optional(),
      country: z.string().trim().max(80).nullable().optional(),
    })
    .optional(),
  coordinates: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }),
  phone: z.string().trim().max(40).nullable().optional(),
  email: z.string().trim().email('Enter a valid email address').max(160).nullable().optional().or(z.literal('')),
  website: z.string().trim().url('Enter a full link starting with https://').max(240).nullable().optional().or(z.literal('')),
  hours: z.record(z.string(), z.any()).optional(),
  offersDelivery: z.boolean().optional(),
  offersPickup: z.boolean().optional(),
  coldChain: z.boolean().optional(),
  priceLevel: z.number().int().min(1).max(3).optional(),
  isActive: z.boolean().optional(),
  isVerified: z.boolean().optional(),
});

const blank = (value: string | null | undefined) => (value ? value : null);

router.get('/stores', validateQuery(page_schema.extend({ status: z.enum(['all', 'active', 'hidden']).default('all'), type: z.string().optional() })), (req, res) => {
  const q = req.query as unknown as z.infer<typeof page_schema> & { status: string; type?: string };
  const where: string[] = ['1=1'];
  const values: unknown[] = [];
  if (q.q) {
    where.push("(name LIKE ? ESCAPE '\\' OR address_street LIKE ? ESCAPE '\\')");
    values.push(like(q.q), like(q.q));
  }
  if (q.status === 'active') where.push('is_active = 1');
  if (q.status === 'hidden') where.push('is_active = 0');
  if (q.type) {
    where.push('store_type = ?');
    values.push(q.type);
  }
  const total = (db.prepare(`SELECT COUNT(*) AS total FROM stores WHERE ${where.join(' AND ')}`).get(...values) as { total: number }).total;
  const rows = db.prepare(`
    SELECT s.*, (SELECT COUNT(*) FROM products p WHERE p.store_id = s.id) AS product_count
    FROM stores s WHERE ${where.join(' AND ')} ORDER BY s.name COLLATE NOCASE LIMIT ? OFFSET ?
  `).all(...values, q.page_size, (q.page - 1) * q.page_size) as (StoreRow & { product_count: number })[];
  res.json({ data: rows.map(row => map_store(row, { productCount: row.product_count })), total, page: q.page, pages: Math.max(1, Math.ceil(total / q.page_size)) });
});

router.post('/stores', validateBody(store_schema), (req, res) => {
  const body = req.body as z.infer<typeof store_schema>;
  const id = uuidv4();
  db.prepare(`
    INSERT INTO stores (id, name, description, store_type, address_street, address_city, address_state, address_country, lat, lng, phone, email, website, hours,
      offers_delivery, offers_pickup, cold_chain, price_level, is_active, is_verified)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, body.name, blank(body.description), body.storeType, blank(body.address?.street), blank(body.address?.city), blank(body.address?.state), blank(body.address?.country),
    body.coordinates.lat, body.coordinates.lng, blank(body.phone), blank(body.email), blank(body.website), JSON.stringify(normalize_hours(body.hours)),
    body.offersDelivery ? 1 : 0, body.offersPickup === false ? 0 : 1, body.coldChain ? 1 : 0, body.priceLevel ?? 2, body.isActive === false ? 0 : 1, body.isVerified ? 1 : 0,
  );
  res.status(201).json({ data: map_store(db.prepare('SELECT * FROM stores WHERE id = ?').get(id) as StoreRow) });
});

router.patch('/stores/:id', validateBody(store_schema.partial()), (req, res) => {
  const current = db.prepare('SELECT * FROM stores WHERE id = ?').get(req.params.id) as StoreRow | undefined;
  if (!current) throw new AppError('STORE_NOT_FOUND', 'Store not found', 404);
  const body = req.body as Partial<z.infer<typeof store_schema>>;
  const next = {
    name: body.name ?? current.name,
    description: body.description === undefined ? current.description : blank(body.description),
    store_type: body.storeType ?? current.store_type,
    street: body.address && 'street' in body.address ? blank(body.address.street) : current.address_street,
    city: body.address && 'city' in body.address ? blank(body.address.city) : current.address_city,
    state: body.address && 'state' in body.address ? blank(body.address.state) : current.address_state,
    country: body.address && 'country' in body.address ? blank(body.address.country) : current.address_country,
    lat: body.coordinates?.lat ?? current.lat,
    lng: body.coordinates?.lng ?? current.lng,
    phone: body.phone === undefined ? current.phone : blank(body.phone),
    email: body.email === undefined ? current.email : blank(body.email),
    website: body.website === undefined ? current.website : blank(body.website),
    hours: body.hours === undefined ? current.hours : JSON.stringify(normalize_hours(body.hours)),
    delivery: body.offersDelivery === undefined ? current.offers_delivery : body.offersDelivery ? 1 : 0,
    pickup: body.offersPickup === undefined ? current.offers_pickup : body.offersPickup ? 1 : 0,
    cold_chain: body.coldChain === undefined ? current.cold_chain : body.coldChain ? 1 : 0,
    price_level: body.priceLevel ?? current.price_level,
    active: body.isActive === undefined ? current.is_active : body.isActive ? 1 : 0,
    verified: body.isVerified === undefined ? current.is_verified : body.isVerified ? 1 : 0,
  };
  db.prepare(`
    UPDATE stores SET name = ?, description = ?, store_type = ?, address_street = ?, address_city = ?, address_state = ?, address_country = ?, lat = ?, lng = ?,
      phone = ?, email = ?, website = ?, hours = ?, offers_delivery = ?, offers_pickup = ?, cold_chain = ?, price_level = ?, is_active = ?, is_verified = ?,
      updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `).run(next.name, next.description, next.store_type, next.street, next.city, next.state, next.country, next.lat, next.lng, next.phone, next.email, next.website, next.hours,
    next.delivery, next.pickup, next.cold_chain, next.price_level, next.active, next.verified, current.id);
  res.json({ data: map_store(db.prepare('SELECT * FROM stores WHERE id = ?').get(current.id) as StoreRow) });
});

router.delete('/stores/:id', (req, res) => {
  const current = db.prepare('SELECT image_url FROM stores WHERE id = ?').get(req.params.id) as { image_url: string | null } | undefined;
  if (!current) throw new AppError('STORE_NOT_FOUND', 'Store not found', 404);
  db.prepare('DELETE FROM stores WHERE id = ?').run(req.params.id);
  remove_upload(current.image_url);
  res.json({ ok: true });
});

router.post('/stores/:id/image', store_image_upload, (req, res) => {
  if (!req.file) throw new AppError('NO_FILE', 'Choose an image to upload', 400);
  const current = db.prepare('SELECT image_url FROM stores WHERE id = ?').get(req.params.id) as { image_url: string | null } | undefined;
  if (!current) {
    remove_upload(`/uploads/stores/${req.file.filename}`);
    throw new AppError('STORE_NOT_FOUND', 'Store not found', 404);
  }
  remove_upload(current.image_url);
  db.prepare('UPDATE stores SET image_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(`/uploads/stores/${req.file.filename}`, req.params.id);
  res.json({ data: map_store(db.prepare('SELECT * FROM stores WHERE id = ?').get(req.params.id) as StoreRow) });
});

router.delete('/stores/:id/image', (req, res) => {
  const current = db.prepare('SELECT image_url FROM stores WHERE id = ?').get(req.params.id) as { image_url: string | null } | undefined;
  if (!current) throw new AppError('STORE_NOT_FOUND', 'Store not found', 404);
  remove_upload(current.image_url);
  db.prepare('UPDATE stores SET image_url = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(req.params.id);
  res.json({ data: map_store(db.prepare('SELECT * FROM stores WHERE id = ?').get(req.params.id) as StoreRow) });
});

const product_schema = z.object({
  storeId: z.string().min(1),
  categoryId: z.string().min(1),
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  brand: z.string().trim().max(80).nullable().optional(),
  price: z.number().min(0, 'Price cannot be negative').max(1000000),
  sizeLabel: z.string().trim().max(60).nullable().optional(),
  inStock: z.boolean().optional(),
  tags: z.array(z.enum(DIETARY_TAGS as [string, ...string[]])).max(DIETARY_TAGS.length).optional(),
});

function product_by_id(id: string) {
  return db.prepare('SELECT p.*, c.name AS category_name, c.slug AS category_slug FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?').get(id) as ProductRow | undefined;
}

router.post('/products', validateBody(product_schema), (req, res) => {
  const body = req.body as z.infer<typeof product_schema>;
  if (!db.prepare('SELECT 1 FROM stores WHERE id = ?').get(body.storeId)) throw new AppError('STORE_NOT_FOUND', 'Store not found', 404);
  if (!db.prepare('SELECT 1 FROM categories WHERE id = ?').get(body.categoryId)) throw new AppError('CATEGORY_NOT_FOUND', 'Category not found', 404);
  const id = uuidv4();
  db.prepare('INSERT INTO products (id, store_id, category_id, name, brand, price, size_label, in_stock, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    id, body.storeId, body.categoryId, body.name, blank(body.brand), body.price, blank(body.sizeLabel), body.inStock === false ? 0 : 1, JSON.stringify(body.tags ?? []),
  );
  res.status(201).json({ data: map_product(product_by_id(id)!) });
});

router.patch('/products/:id', validateBody(product_schema.omit({ storeId: true }).partial()), (req, res) => {
  const current = product_by_id(req.params.id as string);
  if (!current) throw new AppError('PRODUCT_NOT_FOUND', 'Product not found', 404);
  const body = req.body as Partial<z.infer<typeof product_schema>>;
  if (body.categoryId && !db.prepare('SELECT 1 FROM categories WHERE id = ?').get(body.categoryId)) throw new AppError('CATEGORY_NOT_FOUND', 'Category not found', 404);
  db.prepare('UPDATE products SET category_id = ?, name = ?, brand = ?, price = ?, size_label = ?, in_stock = ?, tags = ? WHERE id = ?').run(
    body.categoryId ?? current.category_id,
    body.name ?? current.name,
    body.brand === undefined ? current.brand : blank(body.brand),
    body.price ?? current.price,
    body.sizeLabel === undefined ? current.size_label : blank(body.sizeLabel),
    body.inStock === undefined ? current.in_stock : body.inStock ? 1 : 0,
    body.tags === undefined ? current.tags : JSON.stringify(body.tags),
    current.id,
  );
  res.json({ data: map_product(product_by_id(current.id)!) });
});

router.delete('/products/:id', (req, res) => {
  const result = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  if (result.changes === 0) throw new AppError('PRODUCT_NOT_FOUND', 'Product not found', 404);
  res.json({ ok: true });
});

const category_schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  icon: z.string().trim().max(30).optional(),
});

const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'category';

router.get('/categories', (_req, res) => {
  const rows = db.prepare(`
    SELECT c.id, c.slug, c.name, c.icon, c.sort_order, COUNT(p.id) AS product_count
    FROM categories c LEFT JOIN products p ON p.category_id = c.id GROUP BY c.id ORDER BY c.sort_order, c.name
  `).all() as { id: string; slug: string; name: string; icon: string; sort_order: number; product_count: number }[];
  res.json({ data: rows.map(row => ({ id: row.id, slug: row.slug, name: row.name, icon: row.icon, sortOrder: row.sort_order, productCount: row.product_count })) });
});

router.post('/categories', validateBody(category_schema), (req, res) => {
  const base = slugify(req.body.name);
  let slug = base;
  for (let n = 2; db.prepare('SELECT 1 FROM categories WHERE slug = ?').get(slug); n += 1) slug = `${base}_${n}`;
  const order = (db.prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM categories').get() as { next: number }).next;
  const id = `cat_${slug}`;
  db.prepare('INSERT INTO categories (id, slug, name, icon, sort_order) VALUES (?, ?, ?, ?, ?)').run(id, slug, req.body.name, req.body.icon || 'snowflake', order);
  res.status(201).json({ data: { id, slug, name: req.body.name, icon: req.body.icon || 'snowflake', sortOrder: order, productCount: 0 } });
});

router.patch('/categories/:id', validateBody(category_schema.partial()), (req, res) => {
  const current = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id) as { id: string; name: string; icon: string } | undefined;
  if (!current) throw new AppError('CATEGORY_NOT_FOUND', 'Category not found', 404);
  db.prepare('UPDATE categories SET name = ?, icon = ? WHERE id = ?').run(req.body.name ?? current.name, req.body.icon ?? current.icon, current.id);
  res.json({ ok: true });
});

router.delete('/categories/:id', (req, res) => {
  const used = (db.prepare('SELECT COUNT(*) AS total FROM products WHERE category_id = ?').get(req.params.id) as { total: number }).total;
  if (used > 0) throw new AppError('CATEGORY_IN_USE', `${used} product${used === 1 ? ' uses' : 's use'} this category. Move or delete them first.`, 409);
  const result = db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
  if (result.changes === 0) throw new AppError('CATEGORY_NOT_FOUND', 'Category not found', 404);
  res.json({ ok: true });
});

router.get('/users', validateQuery(page_schema.extend({ role: z.enum(['all', 'buyer', 'admin']).default('all') })), (req, res) => {
  const q = req.query as unknown as z.infer<typeof page_schema> & { role: string };
  const where: string[] = ['1=1'];
  const values: unknown[] = [];
  if (q.q) {
    where.push("(name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\')");
    values.push(like(q.q), like(q.q));
  }
  if (q.role !== 'all') {
    where.push('role = ?');
    values.push(q.role);
  }
  const total = (db.prepare(`SELECT COUNT(*) AS total FROM users WHERE ${where.join(' AND ')}`).get(...values) as { total: number }).total;
  const rows = db.prepare(`SELECT * FROM users WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...values, q.page_size, (q.page - 1) * q.page_size) as UserRow[];
  res.json({ data: rows.map(map_user), total, page: q.page, pages: Math.max(1, Math.ceil(total / q.page_size)) });
});

router.patch('/users/:id', validateBody(z.object({ role: z.enum(['buyer', 'admin']).optional(), isActive: z.boolean().optional() })), (req: AuthenticatedRequest, res) => {
  const target = find_user(req.params.id as string);
  if (!target) throw new AppError('USER_NOT_FOUND', 'User not found', 404);
  if (target.id === req.user!.id) throw new AppError('SELF_CHANGE', 'You cannot change your own role or status', 400);
  db.prepare('UPDATE users SET role = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
    req.body.role ?? target.role,
    req.body.isActive === undefined ? target.is_active : req.body.isActive ? 1 : 0,
    target.id,
  );
  res.json({ data: map_user(find_user(target.id)!) });
});

router.get('/reviews', validateQuery(page_schema.extend({ max_rating: z.coerce.number().int().min(1).max(5).default(5) })), (req, res) => {
  const q = req.query as unknown as z.infer<typeof page_schema> & { max_rating: number };
  const where = ["(? = '' OR s.name LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\' OR r.comment LIKE ? ESCAPE '\\')", 'r.rating <= ?'];
  const term = q.q ? like(q.q) : '';
  const values = [q.q ?? '', term, term, term, q.max_rating];
  const base = `FROM reviews r JOIN stores s ON s.id = r.store_id JOIN users u ON u.id = r.user_id WHERE ${where.join(' AND ')}`;
  const total = (db.prepare(`SELECT COUNT(*) AS total ${base}`).get(...values) as { total: number }).total;
  const rows = db.prepare(`
    SELECT r.id, r.rating, r.comment, r.created_at, s.id AS store_id, s.name AS store_name, u.name AS user_name, u.email AS user_email
    ${base} ORDER BY r.created_at DESC LIMIT ? OFFSET ?
  `).all(...values, q.page_size, (q.page - 1) * q.page_size) as {
    id: string; rating: number; comment: string | null; created_at: string; store_id: string; store_name: string; user_name: string; user_email: string;
  }[];
  res.json({
    data: rows.map(row => ({ id: row.id, rating: row.rating, comment: row.comment, createdAt: row.created_at, storeId: row.store_id, storeName: row.store_name, userName: row.user_name, userEmail: row.user_email })),
    total,
    page: q.page,
    pages: Math.max(1, Math.ceil(total / q.page_size)),
  });
});

router.delete('/reviews/:id', (req, res) => {
  const row = db.prepare('SELECT store_id FROM reviews WHERE id = ?').get(req.params.id) as { store_id: string } | undefined;
  if (!row) throw new AppError('REVIEW_NOT_FOUND', 'Review not found', 404);
  db.prepare('DELETE FROM reviews WHERE id = ?').run(req.params.id);
  refresh_rating(row.store_id);
  res.json({ ok: true });
});

router.get('/map-data', (_req, res) => {
  res.json(osm_status());
});

router.post('/map-data/import', (_req, res) => {
  if (listOsmFiles().length === 0) throw new AppError('NO_MAP_FILES', 'No .json files found in the osm folder', 400);
  seed_categories();
  const summary = importOsmFolder(() => undefined);
  const stores = sync_stores_from_osm();
  res.json({ summary, stores, status: osm_status() });
});

export default router;
