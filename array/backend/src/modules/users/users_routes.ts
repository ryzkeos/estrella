import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { query_all, query_one, run } from "../../infrastructure/database/database_connection";
import { bad_request, not_found } from "../../core/errors/application_error";
import { require_auth } from "../../core/middleware/authentication_middleware";
import { require_role } from "../../core/middleware/authorization_middleware";
import { USER_ROLES } from "../../shared/constants/user_roles";
import { client_ip, parse_id } from "../../shared/utils/route_utils";
import { write_audit } from "../audit/audit_service";

const password_rule = z.string().min(8, "Use At Least 8 Characters").regex(/[A-Za-z]/, "Include A Letter").regex(/\d/, "Include A Number");
const optional_text = z.string().trim().max(120).optional().nullable().transform((v) => v || null);

const create_schema = z.object({
  full_name: z.string().trim().min(2, "Enter The Full Name").max(120),
  username: z.string().trim().min(3, "Use At Least 3 Characters").max(40).regex(/^[A-Za-z0-9_.]+$/, "Use Letters, Numbers, Dots Or Underscores"),
  email: z.string().trim().email("Enter A Valid Email"),
  phone: optional_text,
  role: z.enum(USER_ROLES, { message: "Choose A Role" }),
  password: password_rule,
});

const update_schema = z.object({
  full_name: z.string().trim().min(2, "Enter The Full Name").max(120).optional(),
  email: z.string().trim().email("Enter A Valid Email").optional(),
  phone: optional_text,
  role: z.enum(USER_ROLES, { message: "Choose A Role" }).optional(),
  is_active: z.boolean().optional(),
  password: password_rule.optional(),
});

const USER_COLUMNS = "id, full_name, username, email, phone, role, is_active, last_login_at, created_at, avatar_updated_at AS avatar_version";

export const users_router = Router();
users_router.use(require_auth, require_role("admin"));

users_router.get("/", (_req, res) => {
  res.json({ data: query_all(`SELECT ${USER_COLUMNS} FROM users ORDER BY role, full_name`) });
});

users_router.post("/", (req, res) => {
  const body = create_schema.parse(req.body);
  const id = run(
    "INSERT INTO users (full_name, username, email, phone, role, password_hash) VALUES (?,?,?,?,?,?)",
    body.full_name, body.username, body.email, body.phone, body.role, bcrypt.hashSync(body.password, 12),
  ).id;
  write_audit(req.user!.id, "user_created", "user", id, { email: body.email, role: body.role }, client_ip(req));
  res.status(201).json({ data: query_one(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, id) });
});

users_router.patch("/:id", (req, res) => {
  const id = parse_id(req.params.id);
  const body = update_schema.parse(req.body);
  if (id === req.user!.id && (body.is_active === false || (body.role && body.role !== "admin"))) {
    throw bad_request("You Cannot Deactivate Or Demote Your Own Account");
  }
  if (!query_one("SELECT id FROM users WHERE id = ?", id)) throw not_found("User");
  const sets: string[] = [];
  const values: (string | number | null)[] = [];
  const add = (column: string, value: string | number | null | undefined) => {
    if (value !== undefined) { sets.push(`${column} = ?`); values.push(value); }
  };
  add("full_name", body.full_name);
  add("email", body.email);
  add("phone", body.phone);
  add("role", body.role);
  add("is_active", body.is_active === undefined ? undefined : body.is_active ? 1 : 0);
  if (body.password) add("password_hash", bcrypt.hashSync(body.password, 12));
  if (sets.length) {
    add("updated_at", new Date().toISOString());
    run(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`, ...values, id);
  }
  write_audit(req.user!.id, "user_updated", "user", id, { fields: Object.keys(body).filter((k) => k !== "password"), password_reset: Boolean(body.password) }, client_ip(req));
  res.json({ data: query_one(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, id) });
});
