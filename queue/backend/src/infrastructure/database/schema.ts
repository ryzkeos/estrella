export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','teller')),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  avg_minutes INTEGER NOT NULL DEFAULT 5 CHECK (avg_minutes > 0),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS counters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number INTEGER NOT NULL UNIQUE CHECK (number > 0),
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'closed' CHECK (status IN ('open','break','closed')),
  teller_user_id INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS counter_one_per_teller ON counters (teller_user_id) WHERE teller_user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS counter_services (
  counter_id INTEGER NOT NULL REFERENCES counters(id),
  service_id INTEGER NOT NULL REFERENCES services(id),
  PRIMARY KEY (counter_id, service_id)
);

CREATE TABLE IF NOT EXISTS tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_date TEXT NOT NULL,
  service_id INTEGER NOT NULL REFERENCES services(id),
  seq INTEGER NOT NULL,
  number TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting','serving','done','skipped','cancelled')),
  counter_id INTEGER REFERENCES counters(id),
  source TEXT NOT NULL DEFAULT 'kiosk' CHECK (source IN ('kiosk','staff')),
  issued_by_user_id INTEGER REFERENCES users(id),
  served_by_user_id INTEGER REFERENCES users(id),
  recall_count INTEGER NOT NULL DEFAULT 0,
  issued_at TEXT NOT NULL,
  called_at TEXT,
  completed_at TEXT,
  UNIQUE (business_date, service_id, seq),
  UNIQUE (business_date, number)
);
CREATE INDEX IF NOT EXISTS ticket_lookup ON tickets (business_date, status, counter_id);
CREATE UNIQUE INDEX IF NOT EXISTS counter_one_serving ON tickets (counter_id) WHERE status = 'serving';

CREATE TABLE IF NOT EXISTS activity_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id INTEGER REFERENCES tickets(id),
  counter_id INTEGER REFERENCES counters(id),
  actor_user_id INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  detail TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS activity_recent ON activity_log (id DESC);
`;
