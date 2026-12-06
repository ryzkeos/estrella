import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { data_dir } from './paths.js';

function load_session_secret(): string {
  const from_env = process.env.SESSION_SECRET?.trim();
  if (from_env) return from_env;
  const file = path.join(data_dir, 'session_secret');
  if (existsSync(file)) return readFileSync(file, 'utf8').trim();
  mkdirSync(data_dir, { recursive: true });
  const created = randomBytes(32).toString('hex');
  writeFileSync(file, created, { mode: 0o600 });
  try {
    chmodSync(file, 0o600);
  } catch {}
  return created;
}

const session_secret = load_session_secret();
if (session_secret.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');

const default_admin_password = 'admin777';
const is_production = process.env.NODE_ENV === 'production';
const admin_password = process.env.ADMIN_PASSWORD || default_admin_password;
if (admin_password.length < 8) throw new Error('ADMIN_PASSWORD must be at least 8 characters');
if (is_production && admin_password === default_admin_password) {
  throw new Error('ADMIN_PASSWORD must be changed from the default in production');
}

export const config = {
  port: Number(process.env.PORT ?? 4052),
  host: (process.env.HOST ?? '0.0.0.0').trim(),
  cors_origins: (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((value) => value.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  cors_allow_lan: (process.env.CORS_ALLOW_LAN ?? 'true').toLowerCase() !== 'false',
  is_production,
  admin_name: (process.env.ADMIN_NAME ?? '').trim() || 'John Ruenz',
  admin_email: (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase() || 'admin@local.com',
  admin_password,
  session_secret,
  session_ttl_ms: 1000 * 60 * 60 * 8,
  max_body_bytes: 64 * 1024,
  login_max_attempts: 5,
  login_window_ms: 1000 * 60 * 15,
};
