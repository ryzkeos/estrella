import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root_dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

try {
  process.loadEnvFile(path.join(root_dir, '.env'));
} catch {}

export const database_file = path.resolve(root_dir, process.env.DATABASE_FILE ?? 'data/frost_aisle.sqlite');
export const data_dir = path.dirname(database_file);
export const uploads_dir = path.join(data_dir, 'uploads');
export const frontend_dist = path.resolve(root_dir, process.env.FRONTEND_DIST ?? '../frontend/dist');
