import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { database_file } from './paths.js';

const migrations: string[] = [
  `
  CREATE TABLE categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE brands (
    id TEXT PRIMARY KEY,
    category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    name TEXT NOT NULL COLLATE NOCASE,
    origin TEXT NOT NULL DEFAULT '',
    founded_year INTEGER,
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    UNIQUE (category_id, name)
  );
  CREATE TABLE products (
    id TEXT PRIMARY KEY,
    brand_id TEXT NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
    name TEXT NOT NULL COLLATE NOCASE,
    sku TEXT NOT NULL DEFAULT '',
    form TEXT NOT NULL DEFAULT '',
    pack_size_g INTEGER,
    price_php INTEGER,
    storage_temp_c INTEGER NOT NULL DEFAULT -18,
    shelf_life_days INTEGER,
    allergens TEXT NOT NULL DEFAULT '',
    ingredients TEXT NOT NULL DEFAULT '',
    calories_kcal INTEGER,
    protein_g INTEGER,
    fat_g INTEGER,
    carbs_g INTEGER,
    origin TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    UNIQUE (brand_id, name)
  );
  CREATE TABLE batches (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    lot_code TEXT NOT NULL COLLATE NOCASE,
    received_on TEXT NOT NULL,
    expires_on TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity >= 0),
    location TEXT NOT NULL DEFAULT '',
    CHECK (expires_on >= received_on),
    UNIQUE (product_id, lot_code)
  );
  CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name TEXT NOT NULL DEFAULT '',
    avatar_url TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'user')),
    created_at TEXT NOT NULL
  );
  CREATE INDEX idx_brands_category ON brands(category_id);
  CREATE INDEX idx_products_brand ON products(brand_id);
  CREATE INDEX idx_batches_product ON batches(product_id);
  CREATE INDEX idx_batches_expires ON batches(expires_on);
  `,
];

mkdirSync(path.dirname(database_file), { recursive: true });

export const db = new DatabaseSync(database_file);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');
db.exec('PRAGMA busy_timeout = 5000');
db.function('ulower', { deterministic: true }, (value) => (value === null ? null : String(value).toLowerCase()));

export type Params = SQLInputValue[];

export function transaction<T>(work: () => T): T {
  db.exec('BEGIN');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function run_migrations(): void {
  const row = db.prepare('PRAGMA user_version').get() as { user_version: number };
  for (let version = row.user_version; version < migrations.length; version += 1) {
    transaction(() => {
      db.exec(migrations[version]!);
      db.exec(`PRAGMA user_version = ${version + 1}`);
    });
  }
}

run_migrations();

export function close_database(): void {
  db.close();
}
