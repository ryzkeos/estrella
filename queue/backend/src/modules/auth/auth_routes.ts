import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { env } from "../../config/environment.js";
import { AppError, invalid } from "../../core/errors/application_error.js";
import { clear_session_cookie, create_session, destroy_session, destroy_user_sessions, require_user, set_session_cookie } from "../../core/middleware/authentication.js";
import { hash_password, verify_password } from "../../core/security/password.js";
import { db } from "../../infrastructure/database/database_client.js";
import { LOGIN_WINDOW_MS, MAX_LOGIN_ATTEMPTS } from "../../shared/constants/domain.js";
import type { UserRow } from "../../shared/types/rows.js";
import { now_iso } from "../../shared/utils/time_utils.js";
import { email_field, parse_input, password_field } from "../../shared/utils/validation.js";

const login_schema = z.object({ email: email_field, password: z.string({ error: "Password is required." }).min(1, "Password is required.") });
const change_password_schema = z.object({
  current_password: z.string({ error: "Current password is required." }).min(1, "Current password is required."),
  new_password: password_field,
});

const attempts = new Map<string, { count: number; reset_at: number }>();

function check_attempts(key: string): void {
  const entry = attempts.get(key);
  if (entry && entry.reset_at > Date.now() && entry.count >= MAX_LOGIN_ATTEMPTS) {
    throw new AppError(429, "too_many_attempts", "Too many log in attempts. Try again in a few minutes.");
  }
}

function record_failure(key: string): void {
  const entry = attempts.get(key);
  if (!entry || entry.reset_at <= Date.now()) attempts.set(key, { count: 1, reset_at: Date.now() + LOGIN_WINDOW_MS });
  else entry.count += 1;
}

const public_user = (row: Pick<UserRow, "id" | "name" | "email" | "role">) => ({ id: row.id, name: row.name, email: row.email, role: row.role });

export async function auth_routes(app: FastifyInstance): Promise<void> {
  app.post("/api/auth/login", async (request, reply) => {
    const input = parse_input(login_schema, request.body);
    const key = `${request.ip}:${input.email}`;
    check_attempts(key);
    const row = db.prepare("SELECT * FROM users WHERE email = ?").get(input.email) as UserRow | undefined;
    if (!row || !row.active || !verify_password(input.password, row.password_hash)) {
      record_failure(key);
      throw new AppError(401, "invalid_credentials", "Email or password is not correct.");
    }
    attempts.delete(key);
    const session = create_session(row.id);
    set_session_cookie(request, reply, session.token, session.max_age_seconds);
    return { user: public_user(row) };
  });

  app.post("/api/auth/logout", async (request, reply) => {
    const token = request.cookies[env.cookie_name];
    if (token) destroy_session(token);
    clear_session_cookie(reply);
    return { ok: true };
  });

  app.get("/api/auth/me", async (request) => ({ user: require_user(request) }));

  app.post("/api/auth/change_password", async (request, reply) => {
    const user = require_user(request);
    const input = parse_input(change_password_schema, request.body);
    const row = db.prepare("SELECT * FROM users WHERE id = ?").get(user.id) as UserRow;
    if (!verify_password(input.current_password, row.password_hash)) throw invalid("Some fields need attention.", { current_password: "Current password is not correct." });
    db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(hash_password(input.new_password), now_iso(), user.id);
    destroy_user_sessions(user.id);
    const session = create_session(user.id);
    set_session_cookie(request, reply, session.token, session.max_age_seconds);
    return { ok: true };
  });
}
