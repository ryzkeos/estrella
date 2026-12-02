import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { conflict, invalid, not_found } from "../../core/errors/application_error.js";
import { destroy_user_sessions, require_user } from "../../core/middleware/authentication.js";
import { hash_password } from "../../core/security/password.js";
import { db } from "../../infrastructure/database/database_client.js";
import { USER_ROLES } from "../../shared/constants/domain.js";
import { now_iso } from "../../shared/utils/time_utils.js";
import { email_field, id_param, parse_input, password_field, text_field } from "../../shared/utils/validation.js";

const params_schema = z.object({ id: id_param });
const create_schema = z.object({ name: text_field("Name", 2, 80), email: email_field, role: z.enum(USER_ROLES, { error: "Pick a role." }), password: password_field });
const update_schema = z.object({
  name: text_field("Name", 2, 80).optional(),
  role: z.enum(USER_ROLES, { error: "Pick a role." }).optional(),
  active: z.boolean().optional(),
  password: password_field.optional(),
});
const list_schema = z.object({ q: z.string().trim().max(60).optional(), role: z.enum(USER_ROLES).optional() });

const columns = `u.id, u.name, u.email, u.role, u.active, u.created_at, (SELECT c.name FROM counters c WHERE c.teller_user_id = u.id) AS counter_name`;

export async function user_routes(app: FastifyInstance): Promise<void> {
  app.get("/api/users", async (request) => {
    require_user(request, "admin");
    const filters = parse_input(list_schema, request.query);
    const where: string[] = [];
    const params: string[] = [];
    if (filters.role) {
      where.push("u.role = ?");
      params.push(filters.role);
    }
    if (filters.q) {
      where.push("(u.name LIKE ? OR u.email LIKE ?)");
      params.push(`%${filters.q}%`, `%${filters.q}%`);
    }
    const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
    return { users: db.prepare(`SELECT ${columns} FROM users u ${clause} ORDER BY u.id DESC`).all(...params) };
  });

  app.post("/api/users", async (request, reply) => {
    require_user(request, "admin");
    const input = parse_input(create_schema, request.body);
    if (db.prepare("SELECT id FROM users WHERE email = ?").get(input.email)) throw invalid("Some fields need attention.", { email: "This email is already registered." });
    const now = now_iso();
    const result = db
      .prepare("INSERT INTO users (name, email, password_hash, role, active, created_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)")
      .run(input.name, input.email, hash_password(input.password), input.role, now, now);
    reply.code(201);
    return { user: db.prepare(`SELECT ${columns} FROM users u WHERE u.id = ?`).get(Number(result.lastInsertRowid)) };
  });

  app.patch("/api/users/:id", async (request) => {
    const admin = require_user(request, "admin");
    const { id } = parse_input(params_schema, request.params);
    const input = parse_input(update_schema, request.body);
    const current = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as { name: string; role: string; active: number } | undefined;
    if (!current) throw not_found("User not found.");
    if (id === admin.id && ((input.role && input.role !== "admin") || input.active === false)) throw conflict("You cannot remove your own admin access.");
    const next_role = input.role ?? current.role;
    const next_active = input.active === undefined ? current.active : input.active ? 1 : 0;
    if ((next_role !== "teller" || !next_active) && db.prepare("SELECT id FROM counters WHERE teller_user_id = ?").get(id)) {
      db.prepare("UPDATE counters SET teller_user_id = NULL WHERE teller_user_id = ?").run(id);
    }
    db.prepare("UPDATE users SET name = ?, role = ?, active = ?, updated_at = ? WHERE id = ?").run(input.name ?? current.name, next_role, next_active, now_iso(), id);
    if (input.password) db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hash_password(input.password), id);
    if (input.password || input.active === false || input.role) destroy_user_sessions(id);
    return { user: db.prepare(`SELECT ${columns} FROM users u WHERE u.id = ?`).get(id) };
  });
}
