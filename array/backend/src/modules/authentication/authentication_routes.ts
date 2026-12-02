import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ENV } from "../../config/environment";
import { query_one, run } from "../../infrastructure/database/database_connection";
import { ApplicationError } from "../../core/errors/application_error";
import { SESSION_COOKIE, require_auth, sign_session } from "../../core/middleware/authentication_middleware";
import { client_ip } from "../../shared/utils/route_utils";
import { write_audit } from "../audit/audit_service";

const register_schema = z.object({
  full_name: z.string().trim().min(2, "Enter Your Full Name").max(120),
  email: z.string().trim().email("Enter A Valid Email").max(120),
  password: z.string().min(8, "Use At Least 8 Characters").regex(/[A-Za-z]/, "Include A Letter").regex(/\d/, "Include A Number"),
});

function make_username(email: string): string {
  const base = email.split("@")[0].replace(/[^A-Za-z0-9_.]/g, "").slice(0, 30) || "user";
  let candidate = base;
  let n = 1;
  while (query_one("SELECT id FROM users WHERE username = ?", candidate)) candidate = `${base}${++n}`;
  return candidate;
}

const LOGIN_LIMIT = 8;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const attempts = new Map<string, { count: number; reset_at: number }>();

const login_schema = z.object({
  username: z.string().trim().min(1, "Enter Your Username Or Email"),
  password: z.string().min(1, "Enter Your Password"),
});

function check_limit(key: string) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (entry && entry.reset_at > now && entry.count >= LOGIN_LIMIT) {
    throw new ApplicationError(429, "too_many_attempts", "Too Many Attempts. Try Again In 15 Minutes");
  }
}

function record_failure(key: string) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.reset_at <= now) attempts.set(key, { count: 1, reset_at: now + LOGIN_WINDOW_MS });
  else entry.count += 1;
}

export const authentication_router = Router();

authentication_router.post("/login", (req, res) => {
  const { username, password } = login_schema.parse(req.body);
  const key = `${client_ip(req)}:${username.toLowerCase()}`;
  check_limit(key);
  const user = query_one<{ id: number; password_hash: string; is_active: number }>(
    "SELECT id, password_hash, is_active FROM users WHERE username = ? OR email = ?",
    username,
    username,
  );
  const valid = user ? bcrypt.compareSync(password, user.password_hash) : false;
  if (!user || !valid || !user.is_active) {
    record_failure(key);
    write_audit(user?.id ?? null, "login_failed", "user", user?.id ?? null, { username }, client_ip(req));
    throw new ApplicationError(401, "invalid_credentials", "Username Or Password Is Incorrect");
  }
  attempts.delete(key);
  run("UPDATE users SET last_login_at = ? WHERE id = ?", new Date().toISOString(), user.id);
  write_audit(user.id, "login", "user", user.id, null, client_ip(req));
  res.cookie(SESSION_COOKIE, sign_session(user.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: req.secure,
    maxAge: ENV.session_hours * 3600 * 1000,
    path: "/",
  });
  res.json({ data: load_profile(user.id) });
});

authentication_router.post("/register", (req, res) => {
  const body = register_schema.parse(req.body);
  if (query_one("SELECT id FROM users WHERE email = ?", body.email)) {
    throw new ApplicationError(400, "validation_error", "Email Is Already Used", { email: "This Email Is Already Used" });
  }
  const id = run("INSERT INTO users (full_name, username, email, role, password_hash) VALUES (?,?,?,?,?)", body.full_name, make_username(body.email), body.email, "buyer", bcrypt.hashSync(body.password, 12)).id;
  write_audit(id, "registered", "user", id, null, client_ip(req));
  res.cookie(SESSION_COOKIE, sign_session(id), { httpOnly: true, sameSite: "lax", secure: req.secure, maxAge: ENV.session_hours * 3600 * 1000, path: "/" });
  res.status(201).json({ data: load_profile(id) });
});

authentication_router.post("/logout", require_auth, (req, res) => {
  write_audit(req.user!.id, "logout", "user", req.user!.id, null, client_ip(req));
  res.clearCookie(SESSION_COOKIE, { path: "/" });
  res.json({ data: { ok: true } });
});

authentication_router.get("/me", require_auth, (req, res) => {
  res.json({ data: load_profile(req.user!.id) });
});

authentication_router.post("/change_password", require_auth, (req, res) => {
  const body = z
    .object({
      current_password: z.string().min(1, "Enter Your Current Password"),
      new_password: z.string().min(8, "Use At Least 8 Characters").regex(/[A-Za-z]/, "Include A Letter").regex(/\d/, "Include A Number"),
    })
    .parse(req.body);
  const row = query_one<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", req.user!.id);
  if (!row || !bcrypt.compareSync(body.current_password, row.password_hash)) {
    throw new ApplicationError(400, "validation_error", "Current Password Is Incorrect", { current_password: "Current Password Is Incorrect" });
  }
  run("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", bcrypt.hashSync(body.new_password, 12), new Date().toISOString(), req.user!.id);
  write_audit(req.user!.id, "password_changed", "user", req.user!.id, null, client_ip(req));
  res.json({ data: { ok: true } });
});

function load_profile(user_id: number) {
  return query_one(
    "SELECT id, full_name, username, email, phone, role, last_login_at, created_at, avatar_updated_at AS avatar_version FROM users WHERE id = ?",
    user_id,
  );
}
