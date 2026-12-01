import Database from 'better-sqlite3';
import type { Database as DatabaseType } from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';
import { config } from '../config.js';

const db_dir = path.dirname(config.dbPath);
if (!fs.existsSync(db_dir)) fs.mkdirSync(db_dir, { recursive: true });

export const db: DatabaseType = new Database(config.dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initialize_database() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      avatar_url TEXT,
      phone TEXT,
      role TEXT NOT NULL DEFAULT 'buyer',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT 'snowflake',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS stores (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      store_type TEXT NOT NULL,
      address_street TEXT,
      address_city TEXT,
      address_state TEXT,
      address_country TEXT,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      phone TEXT,
      email TEXT,
      website TEXT,
      hours TEXT NOT NULL DEFAULT '{}',
      offers_delivery INTEGER NOT NULL DEFAULT 0,
      offers_pickup INTEGER NOT NULL DEFAULT 1,
      cold_chain INTEGER NOT NULL DEFAULT 0,
      price_level INTEGER NOT NULL DEFAULT 2,
      image_url TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      is_verified INTEGER NOT NULL DEFAULT 0,
      osm_ref TEXT UNIQUE,
      average_rating REAL NOT NULL DEFAULT 0,
      review_count INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      store_id TEXT NOT NULL,
      category_id TEXT NOT NULL,
      name TEXT NOT NULL,
      brand TEXT,
      price REAL NOT NULL,
      size_label TEXT,
      in_stock INTEGER NOT NULL DEFAULT 1,
      tags TEXT NOT NULL DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      store_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      comment TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE (store_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS favorites (
      user_id TEXT NOT NULL,
      store_id TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, store_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS osm_nodes (
      id INTEGER PRIMARY KEY,
      lat REAL NOT NULL,
      lng REAL NOT NULL
    );
    CREATE TABLE IF NOT EXISTS osm_segments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      way_id INTEGER NOT NULL,
      a INTEGER NOT NULL,
      b INTEGER NOT NULL,
      length_m REAL NOT NULL,
      name TEXT,
      highway TEXT NOT NULL,
      speed_kmh REAL NOT NULL,
      flags INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS osm_places (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      osm_type TEXT NOT NULL,
      osm_id INTEGER NOT NULL,
      name TEXT,
      kind TEXT,
      brand TEXT,
      street TEXT,
      phone TEXT,
      opening_hours TEXT,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      UNIQUE (osm_type, osm_id)
    );
    CREATE TABLE IF NOT EXISTS osm_sources (
      file TEXT PRIMARY KEY,
      size INTEGER NOT NULL,
      mtime_ms INTEGER NOT NULL,
      imported_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_stores_type ON stores(store_type);
    CREATE INDEX IF NOT EXISTS idx_stores_active ON stores(is_active);
    CREATE INDEX IF NOT EXISTS idx_products_store ON products(store_id);
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_reviews_store ON reviews(store_id);
    CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id);
    CREATE INDEX IF NOT EXISTS idx_osm_segments_a ON osm_segments(a);
  `);
}

initialize_database();
