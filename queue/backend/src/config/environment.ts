try {
  process.loadEnvFile();
} catch {}

function read_int(name: string, fallback: number): number {
  const value = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export const env = {
  port: read_int("PORT", 4011),
  host: process.env.HOST ?? "0.0.0.0",
  database_path: process.env.DATABASE_PATH ?? "data/queue_teller.sqlite",
  session_days: read_int("SESSION_DAYS", 7),
  cookie_name: "queue_teller_session",
  seed_admin_name: process.env.SEED_ADMIN_NAME || "John Ruenz",
  seed_admin_email: process.env.SEED_ADMIN_EMAIL || "admin@local.com",
  seed_admin_password: process.env.SEED_ADMIN_PASSWORD || "admin777",
};
