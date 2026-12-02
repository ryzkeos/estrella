import { Router } from 'express';
import { db } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';
import { authMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { DIETARY_TAGS, STORE_TYPES } from '../seed/catalog.js';

const router = Router();

router.get('/categories', (_req, res) => {
  const rows = db.prepare(`
    SELECT c.id, c.slug, c.name, c.icon,
      (SELECT COUNT(DISTINCT p.store_id) FROM products p JOIN stores s ON s.id = p.store_id WHERE p.category_id = c.id AND s.is_active = 1) AS store_count
    FROM categories c ORDER BY c.sort_order, c.name
  `).all() as { id: string; slug: string; name: string; icon: string; store_count: number }[];
  res.json({ data: rows.map(row => ({ id: row.id, slug: row.slug, name: row.name, icon: row.icon, storeCount: row.store_count })) });
});

router.get('/facets', (_req, res) => {
  const types = db.prepare('SELECT store_type AS type, COUNT(*) AS total FROM stores WHERE is_active = 1 GROUP BY store_type').all() as { type: string; total: number }[];
  const counts = new Map(types.map(row => [row.type, row.total]));
  res.json({
    types: STORE_TYPES.map(type => ({ type, count: counts.get(type) ?? 0 })),
    tags: DIETARY_TAGS,
    totalStores: types.reduce((sum, row) => sum + row.total, 0),
  });
});

router.put('/favorites/:storeId', authMiddleware, (req: AuthenticatedRequest, res) => {
  if (!db.prepare('SELECT 1 FROM stores WHERE id = ?').get(req.params.storeId)) throw new AppError('STORE_NOT_FOUND', 'Store not found', 404);
  db.prepare('INSERT OR IGNORE INTO favorites (user_id, store_id) VALUES (?, ?)').run(req.user!.id, req.params.storeId);
  res.json({ isFavorite: true });
});

router.delete('/favorites/:storeId', authMiddleware, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM favorites WHERE user_id = ? AND store_id = ?').run(req.user!.id, req.params.storeId);
  res.json({ isFavorite: false });
});

export default router;
