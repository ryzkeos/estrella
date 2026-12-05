import dotenv from 'dotenv';
import * as path from 'path';
import { fileURLToPath } from 'url';
dotenv.config();

const backend_root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const config = {
  port: parseInt(process.env.PORT || '4051', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  dbPath: process.env.DB_PATH || './data/cold_route.sqlite',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_secret_change_me_before_production_use',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  timezone: process.env.STORE_TIMEZONE || 'Asia/Manila',
  currency: process.env.CURRENCY || 'PHP',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:6051',
  seedAdmin: {
    email: (process.env.SEED_ADMIN_EMAIL || 'admin@local.com').trim().toLowerCase(),
    password: process.env.SEED_ADMIN_PASSWORD || 'admin777',
    name: process.env.SEED_ADMIN_NAME?.trim() || 'Store Admin',
  },
  seedBuyer: {
    email: 'buyer@coldroute.com',
    password: 'Password123',
    name: 'Demo Buyer',
  },
  osmDir: path.resolve(backend_root, process.env.OSM_DIR || 'osm'),
  uploadDir: process.env.UPLOAD_DIR || './uploads',
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '5242880', 10),
  rateLimit: {
    windowMs: 15 * 60 * 1000,
    maxRequests: 2000,
    maxAuthRequests: 40,
  },
};
