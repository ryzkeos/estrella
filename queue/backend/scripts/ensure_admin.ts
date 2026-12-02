import { env } from "../src/config/environment.js";
import { hash_password } from "../src/core/security/password.js";
import { db } from "../src/infrastructure/database/database_client.js";
import { now_iso } from "../src/shared/utils/time_utils.js";

export const DEFAULT_SERVICES = [
  { code: "D", name: "Deposit", description: "Cash or check deposits", avg_minutes: 4 },
  { code: "W", name: "Withdrawal", description: "Cash withdrawals", avg_minutes: 4 },
  { code: "P", name: "Bills Payment", description: "Utilities, cards, and loans", avg_minutes: 5 },
  { code: "A", name: "New Account", description: "Open a savings or checking account", avg_minutes: 12 },
  { code: "L", name: "Loans", description: "Loan applications and inquiries", avg_minutes: 15 },
  { code: "I", name: "Inquiries", description: "Balances, cards, and general questions", avg_minutes: 3 },
];

export function ensure_admin(): number {
  const email = env.seed_admin_email.toLowerCase();
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email) as { id: number } | undefined;
  if (existing) {
    console.log(`admin exists: ${email}`);
    return existing.id;
  }
  const now = now_iso();
  const result = db
    .prepare("INSERT INTO users (name, email, password_hash, role, active, created_at, updated_at) VALUES (?, ?, ?, 'admin', 1, ?, ?)")
    .run(env.seed_admin_name, email, hash_password(env.seed_admin_password), now, now);
  console.log(`admin created: ${env.seed_admin_name}`);
  return Number(result.lastInsertRowid);
}

export function ensure_services(): void {
  const now = now_iso();
  let added = 0;
  for (const service of DEFAULT_SERVICES) {
    const result = db
      .prepare("INSERT OR IGNORE INTO services (code, name, description, avg_minutes, active, created_at) VALUES (?, ?, ?, ?, 1, ?)")
      .run(service.code, service.name, service.description, service.avg_minutes, now);
    added += result.changes;
  }
  console.log(added > 0 ? `services added: ${added}` : "services exist");
}

export function print_admin_login(): void {
  console.log(`  admin   ${env.seed_admin_email.toLowerCase()}  ${env.seed_admin_password}`);
}
