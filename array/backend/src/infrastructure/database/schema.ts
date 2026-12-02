import { db } from "./database_connection";

export const TABLES = ["audit_logs", "tickets", "orders", "slots", "sections", "concerts", "users"];
export const LEGACY_TABLES = ["payments", "areas", "levels", "vehicle_types"];

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  phone TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin','staff','buyer')),
  password_hash TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  last_login_at TEXT,
  avatar BLOB,
  avatar_type TEXT,
  avatar_updated_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS concerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  artist TEXT NOT NULL,
  genre TEXT NOT NULL,
  venue TEXT NOT NULL,
  city TEXT NOT NULL,
  description TEXT,
  starts_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','cancelled')),
  max_per_order INTEGER NOT NULL DEFAULT 6 CHECK (max_per_order BETWEEN 1 AND 10),
  poster BLOB,
  poster_type TEXT,
  poster_updated_at TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS sections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  concert_id INTEGER NOT NULL REFERENCES concerts(id),
  name TEXT NOT NULL,
  rows INTEGER NOT NULL CHECK (rows BETWEEN 1 AND 40),
  cols INTEGER NOT NULL CHECK (cols BETWEEN 1 AND 40),
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (concert_id, name)
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no TEXT UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  concert_id INTEGER NOT NULL REFERENCES concerts(id),
  status TEXT NOT NULL CHECK (status IN ('pending','paid','cancelled','expired','refunded')),
  total_cents INTEGER NOT NULL,
  payment_method TEXT CHECK (payment_method IN ('card','ewallet','bank')),
  expires_at TEXT,
  paid_at TEXT,
  refunded_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS slots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  section_id INTEGER NOT NULL REFERENCES sections(id),
  slot_index INTEGER NOT NULL,
  row_no INTEGER NOT NULL,
  col_no INTEGER NOT NULL,
  label TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','held','taken','blocked')),
  order_id INTEGER REFERENCES orders(id),
  held_until TEXT,
  blocked_reason TEXT,
  UNIQUE (section_id, slot_index)
);
CREATE TABLE IF NOT EXISTS tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_code TEXT NOT NULL UNIQUE,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  concert_id INTEGER NOT NULL REFERENCES concerts(id),
  section_id INTEGER NOT NULL REFERENCES sections(id),
  slot_id INTEGER NOT NULL REFERENCES slots(id),
  slot_index INTEGER NOT NULL,
  label TEXT NOT NULL,
  section_name TEXT NOT NULL,
  price_cents INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'valid' CHECK (status IN ('valid','used','cancelled')),
  checked_in_at TEXT,
  checked_in_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id INTEGER,
  details TEXT,
  ip_address TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_slots_section_status ON slots(section_id, status);
CREATE INDEX IF NOT EXISTS idx_slots_order ON slots(order_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_concert ON orders(concert_id, status);
CREATE INDEX IF NOT EXISTS idx_tickets_order ON tickets(order_id);
CREATE INDEX IF NOT EXISTS idx_concerts_starts ON concerts(starts_at);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);
`;

export function has_legacy_schema(): boolean {
  const names = new Set((db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).map((row) => row.name));
  return LEGACY_TABLES.some((name) => names.has(name));
}

export function create_schema(): void {
  if (has_legacy_schema()) {
    throw new Error("This database belongs to the old parking system. Run npm run seed:reset to wipe it, then npm run seed.");
  }
  db.exec(SCHEMA_SQL);
}
