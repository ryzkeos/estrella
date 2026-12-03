import path from "node:path";
import { fileURLToPath } from "node:url";

const backend_root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

try {
  process.loadEnvFile(path.join(backend_root, ".env"));
} catch {
  /* optional file */
}

function read_int(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export const env = {
  port: read_int("PORT", 4020),
  host: process.env.HOST ?? "0.0.0.0",
  db_path: path.resolve(backend_root, process.env.DB_PATH ?? "data/frost_path.sqlite"),
  cookie_name: process.env.COOKIE_NAME ?? "fp_session",
  session_days: read_int("SESSION_DAYS", 7),
  cookie_secure: process.env.COOKIE_SECURE === "true",
  seed_password: process.env.SEED_PASSWORD ?? "Password123",
  admin_first_name: process.env.ADMIN_FIRST_NAME ?? "John",
  admin_last_name: process.env.ADMIN_LAST_NAME ?? "Ruenz",
  admin_email: process.env.ADMIN_EMAIL ?? "admin@local.com",
  admin_password: process.env.ADMIN_PASSWORD ?? "admin777",
};
