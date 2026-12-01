import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root_dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

try {
  process.loadEnvFile(path.join(root_dir, '.env'));
} catch {}

const in_memory = process.env.DATABASE_FILE === ':memory:';

export const database_file = in_memory
  ? ':memory:'
  : path.resolve(root_dir, process.env.DATABASE_FILE ?? 'data/frostline_deck.sqlite');
export const data_dir = in_memory ? path.join(root_dir, 'data') : path.dirname(database_file);
export const frontend_dist = path.resolve(root_dir, process.env.FRONTEND_DIST ?? '../frontend/dist');
