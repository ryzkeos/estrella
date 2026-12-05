import { Router, Response } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config.js';
import { db } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';
import { authMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { avatar_upload, remove_upload } from '../middleware/upload.js';
import { validateBody } from '../middleware/validation.js';
import { find_user, map_user, type UserRow } from '../lib/users.js';
import { generateToken } from '../utils/jwt.js';
import { hashPassword, validatePassword, verifyPassword } from '../utils/password.js';

const router = Router();

const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(160);
const name = z.string().trim().min(2, 'Name must be at least 2 characters').max(80);

function set_session(res: Response, user: UserRow) {
  const token = generateToken({ id: user.id, email: user.email, name: user.name, role: user.role });
  res.cookie('estrella_graph_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

router.post('/register', validateBody(z.object({ name, email, password: z.string().max(100) })), async (req, res) => {
  const { name: full_name, email: address, password } = req.body;
  const check = validatePassword(password);
  if (!check.valid) throw new AppError('WEAK_PASSWORD', check.errors[0], 400, { password: check.errors[0] });
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(address)) {
    throw new AppError('EMAIL_TAKEN', 'An account with this email already exists', 409, { email: 'This email is already registered' });
  }
  const id = uuidv4();
  db.prepare('INSERT INTO users (id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?)').run(id, address, await hashPassword(password), full_name, 'buyer');
  const user = find_user(id)!;
  set_session(res, user);
  res.status(201).json({ user: map_user(user) });
});

router.post('/login', validateBody(z.object({ email, password: z.string().min(1).max(100) })), async (req, res) => {
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(req.body.email) as UserRow | undefined;
  const valid = row ? await verifyPassword(req.body.password, row.password_hash) : false;
  if (!row || !valid) throw new AppError('INVALID_CREDENTIALS', 'Email or password is incorrect', 401);
  if (!row.is_active) throw new AppError('ACCOUNT_DISABLED', 'This account has been disabled', 403);
  set_session(res, row);
  res.json({ user: map_user(row) });
});

router.post('/logout', (_req, res) => {
  res.clearCookie('estrella_graph_token', { httpOnly: true, sameSite: 'lax', secure: config.nodeEnv === 'production', path: '/' });
  res.json({ ok: true });
});

router.get('/me', authMiddleware, (req: AuthenticatedRequest, res) => {
  res.json({ user: map_user(find_user(req.user!.id)!) });
});

router.patch('/me', authMiddleware, validateBody(z.object({ name: name.optional(), phone: z.string().trim().max(30).nullable().optional() })), (req: AuthenticatedRequest, res) => {
  const current = find_user(req.user!.id)!;
  const next_name = req.body.name ?? current.name;
  const next_phone = req.body.phone === undefined ? current.phone : req.body.phone || null;
  db.prepare('UPDATE users SET name = ?, phone = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(next_name, next_phone, current.id);
  res.json({ user: map_user(find_user(current.id)!) });
});

router.post('/me/password', authMiddleware, validateBody(z.object({ currentPassword: z.string().max(100), newPassword: z.string().max(100) })), async (req: AuthenticatedRequest, res) => {
  const user = find_user(req.user!.id)!;
  if (!(await verifyPassword(req.body.currentPassword, user.password_hash))) {
    throw new AppError('INVALID_CREDENTIALS', 'Current password is incorrect', 400, { currentPassword: 'Current password is incorrect' });
  }
  const check = validatePassword(req.body.newPassword);
  if (!check.valid) throw new AppError('WEAK_PASSWORD', check.errors[0], 400, { newPassword: check.errors[0] });
  db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(await hashPassword(req.body.newPassword), user.id);
  res.json({ ok: true });
});

router.post('/me/avatar', authMiddleware, avatar_upload, (req: AuthenticatedRequest, res) => {
  if (!req.file) throw new AppError('NO_FILE', 'Choose an image to upload', 400);
  const user = find_user(req.user!.id)!;
  remove_upload(user.avatar_url);
  db.prepare('UPDATE users SET avatar_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(`/uploads/avatars/${req.file.filename}`, user.id);
  res.json({ user: map_user(find_user(user.id)!) });
});

router.delete('/me/avatar', authMiddleware, (req: AuthenticatedRequest, res) => {
  const user = find_user(req.user!.id)!;
  remove_upload(user.avatar_url);
  db.prepare('UPDATE users SET avatar_url = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(user.id);
  res.json({ user: map_user(find_user(user.id)!) });
});

export default router;
