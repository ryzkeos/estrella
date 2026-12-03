import { Router } from "express";
import { z } from "zod";
import { get_all, get_one, run } from "../db/connection.js";
import { require_role } from "../middleware/auth.js";
import { ROLES, type AuthUser } from "../types.js";
import { log_activity } from "../utils/activity.js";
import { AppError, forbidden } from "../utils/errors.js";
import { assert_found, int_param, like, now_iso, page_params, text_query } from "../utils/helpers.js";
import { hash_password } from "../utils/password.js";
import { email_rule, parse, password_rule, text } from "../utils/validate.js";

export const users_router = Router();
users_router.use(require_role("admin"));

const COLUMNS = "id, first_name, last_name, email, role, status, created_at, last_login_at, avatar_updated_at AS avatar_version";

users_router.get("/", (req, res) => {
  const { page, size, offset } = page_params(req, 15);
  const search = text_query(req, "q");
  const role = text_query(req, "role");
  const status = text_query(req, "status");
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (search) {
    clauses.push("(first_name LIKE ? ESCAPE '\\' OR last_name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\')");
    params.push(like(search), like(search), like(search));
  }
  if ((ROLES as readonly string[]).includes(role)) {
    clauses.push("role = ?");
    params.push(role);
  }
  if (status === "active" || status === "inactive") {
    clauses.push("status = ?");
    params.push(status);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const total = get_one<{ c: number }>(`SELECT COUNT(*) AS c FROM users ${where}`, ...params)?.c ?? 0;
  const items = get_all(
    `SELECT ${COLUMNS}, (SELECT COUNT(*) FROM summaries WHERE user_id = users.id) AS summaries_count
     FROM users ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    ...params,
    size,
    offset,
  );
  res.json({ items, total, page, size });
});

const create_schema = z.object({
  first_name: text("First name", 60),
  last_name: text("Last name", 60),
  email: email_rule,
  role: z.enum(ROLES, "Choose a role."),
  password: password_rule,
});

users_router.post("/", (req, res) => {
  const admin = req.user as AuthUser;
  const body = parse(create_schema, req.body);
  if (get_one("SELECT id FROM users WHERE email = ?", body.email))
    throw new AppError(409, "email_taken", "This Email Is Already Registered.", {
      email: "This email is already registered.",
    });
  const now = now_iso();
  const result = run(
    `INSERT INTO users (first_name, last_name, email, password_hash, role, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'active', ?, ?)`,
    body.first_name,
    body.last_name,
    body.email,
    hash_password(body.password),
    body.role,
    now,
    now,
  );
  const id = Number(result.lastInsertRowid);
  log_activity(admin.id, "user_create", "user", id, `${body.role}: ${body.email}`);
  res.status(201).json({ user: get_one(`SELECT ${COLUMNS} FROM users WHERE id = ?`, id) });
});

const update_schema = z.object({
  first_name: text("First name", 60),
  last_name: text("Last name", 60),
  role: z.enum(ROLES, "Choose a role."),
  status: z.enum(["active", "inactive"], "Choose a status."),
  password: password_rule.optional(),
});

users_router.patch("/:id", (req, res) => {
  const admin = req.user as AuthUser;
  const id = int_param(req, "id");
  const target = assert_found(get_one<AuthUser>(`SELECT ${COLUMNS} FROM users WHERE id = ?`, id), "User");
  const body = parse(update_schema, req.body);
  if (id === admin.id && (body.role !== target.role || body.status !== target.status))
    throw forbidden("You Cannot Change Your Own Role Or Status.");
  run(
    "UPDATE users SET first_name = ?, last_name = ?, role = ?, status = ?, updated_at = ? WHERE id = ?",
    body.first_name,
    body.last_name,
    body.role,
    body.status,
    now_iso(),
    id,
  );
  if (body.password) run("UPDATE users SET password_hash = ? WHERE id = ?", hash_password(body.password), id);
  if (body.status === "inactive" || body.password) run("DELETE FROM sessions WHERE user_id = ?", id);
  log_activity(admin.id, "user_update", "user", id, `${body.role}, ${body.status}`);
  res.json({ user: get_one(`SELECT ${COLUMNS} FROM users WHERE id = ?`, id) });
});
