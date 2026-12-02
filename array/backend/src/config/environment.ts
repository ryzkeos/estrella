import crypto from "node:crypto";

function read_secret(): string {
  const value = process.env.JWT_SECRET?.trim();
  if (value && value.length >= 32) return value;
  console.warn("JWT_SECRET is missing or shorter than 32 characters. Using a temporary secret. Sessions end on restart.");
  return crypto.randomBytes(48).toString("hex");
}

export const ENV = {
  port: Number(process.env.PORT ?? 4022),
  host: process.env.HOST ?? "0.0.0.0",
  database_path: process.env.DATABASE_PATH ?? "./data/slot_stage.sqlite",
  jwt_secret: read_secret(),
  session_hours: Number(process.env.SESSION_HOURS ?? 8),
  seed_admin_email: process.env.SEED_ADMIN_EMAIL?.trim() || "admin@local.com",
  seed_admin_password: process.env.SEED_ADMIN_PASSWORD?.trim() || "admin777",
  seed_admin_name: process.env.SEED_ADMIN_NAME?.trim() || "John Ruenz",
};
