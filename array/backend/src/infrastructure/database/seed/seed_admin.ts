import bcrypt from "bcryptjs";
import { ENV } from "../../../config/environment";
import { query_one, run } from "../database_connection";
import { create_schema } from "../schema";

export function seed_admin(): { created: boolean; email: string; password: string; name: string } {
  create_schema();
  const email = ENV.seed_admin_email;
  const exists = query_one<{ id: number }>("SELECT id FROM users WHERE email = ? OR username = 'admin'", email);
  if (!exists) {
    run(
      "INSERT INTO users (full_name, username, email, role, password_hash) VALUES (?,?,?,?,?)",
      ENV.seed_admin_name,
      "admin",
      email,
      "admin",
      bcrypt.hashSync(ENV.seed_admin_password, 12),
    );
  }
  return { created: !exists, email, password: ENV.seed_admin_password, name: ENV.seed_admin_name };
}
