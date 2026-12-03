import express, { Router } from "express";
import { z } from "zod";
import { get_one, run } from "../db/connection.js";
import {
  clear_session_cookie,
  create_session,
  destroy_session,
  require_auth,
  sfp_session_cookie,
} from "../middleware/auth.js";
import type { AuthUser } from "../types.js";
import { log_activity } from "../utils/activity.js";
import { AppError } from "../utils/errors.js";
import { now_iso } from "../utils/helpers.js";
import { detect_image_type } from "../utils/image.js";
import { hash_password, verify_password } from "../utils/password.js";
import { email_rule, parse, password_rule, text } from "../utils/validate.js";

export const auth_router = Router();

const USER_COLUMNS = "id, first_name, last_name, email, role, status, created_at, last_login_at, avatar_updated_at AS avatar_version";

const attempts_map = new Map<string, { count: number; reset_at: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED = 10;

function check_limit(key: string) {
  const entry = attempts_map.get(key);
  if (entry && entry.reset_at > Date.now() && entry.count >= MAX_FAILED)
    throw new AppError(429, "too_many_attempts", "Too Many Failed Logins. Try Again In A Few Minutes.");
}

function record_failure(key: string) {
  const entry = attempts_map.get(key);
  if (!entry || entry.reset_at <= Date.now()) attempts_map.set(key, { count: 1, reset_at: Date.now() + WINDOW_MS });
  else entry.count += 1;
}

const signup_schema = z.object({
  first_name: text("First name", 60),
  last_name: text("Last name", 60),
  email: email_rule,
  password: password_rule,
});

const login_schema = z.object({
  email: z.string("Email is required.").trim().min(1, "Email is required."),
  password: z.string("Password is required.").min(1, "Password is required."),
});

auth_router.post("/signup", (req, res) => {
  const body = parse(signup_schema, req.body);
  const exists = get_one("SELECT id FROM users WHERE email = ?", body.email);
  if (exists)
    throw new AppError(409, "email_taken", "This Email Is Already Registered.", {
      email: "This email is already registered.",
    });
  const now = now_iso();
  const result = run(
    `INSERT INTO users (first_name, last_name, email, password_hash, role, status, created_at, updated_at, last_login_at)
     VALUES (?, ?, ?, ?, 'user', 'active', ?, ?, ?)`,
    body.first_name,
    body.last_name,
    body.email,
    hash_password(body.password),
    now,
    now,
    now,
  );
  const id = Number(result.lastInsertRowid);
  const session = create_session(id);
  sfp_session_cookie(req, res, session.token, session.max_age);
  log_activity(id, "signup", "user", id, "User account created");
  res.status(201).json({ user: get_one<AuthUser>(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, id) });
});

auth_router.post("/login", (req, res) => {
  const body = parse(login_schema, req.body);
  const key = `${req.ip}:${body.email.toLowerCase()}`;
  check_limit(key);
  const row = get_one<AuthUser & { password_hash: string }>(
    `SELECT ${USER_COLUMNS}, password_hash FROM users WHERE email = ?`,
    body.email,
  );
  if (!row || !verify_password(body.password, row.password_hash)) {
    record_failure(key);
    throw new AppError(401, "invalid_credentials", "Email Or Password Is Incorrect.");
  }
  if (row.status !== "active")
    throw new AppError(403, "inactive", "This Account Is Inactive. Contact An Admin.");
  attempts_map.delete(key);
  const now = now_iso();
  run("UPDATE users SET last_login_at = ? WHERE id = ?", now, row.id);
  const session = create_session(row.id);
  sfp_session_cookie(req, res, session.token, session.max_age);
  log_activity(row.id, "login", "user", row.id);
  const { password_hash: _omit, ...user } = row;
  res.json({ user: { ...user, last_login_at: now } });
});

auth_router.post("/logout", (req, res) => {
  if (req.session_id) destroy_session(req.session_id);
  if (req.user) log_activity(req.user.id, "logout", "user", req.user.id);
  clear_session_cookie(res);
  res.json({ ok: true });
});

auth_router.get("/me", require_auth, (req, res) => {
  res.json({ user: req.user });
});

const profile_schema = z.object({
  first_name: text("First name", 60),
  last_name: text("Last name", 60),
});

auth_router.patch("/me", require_auth, (req, res) => {
  const user = req.user as AuthUser;
  const body = parse(profile_schema, req.body);
  run(
    "UPDATE users SET first_name = ?, last_name = ?, updated_at = ? WHERE id = ?",
    body.first_name,
    body.last_name,
    now_iso(),
    user.id,
  );
  log_activity(user.id, "profile_update", "user", user.id);
  res.json({ user: get_one<AuthUser>(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, user.id) });
});

const password_schema = z.object({
  current_password: z.string("Current password is required.").min(1, "Current password is required."),
  new_password: password_rule,
});

auth_router.post("/password", require_auth, (req, res) => {
  const user = req.user as AuthUser;
  const body = parse(password_schema, req.body);
  const row = get_one<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", user.id);
  if (!row || !verify_password(body.current_password, row.password_hash))
    throw new AppError(422, "validation_failed", "Check The Highlighted Fields And Try Again.", {
      current_password: "Current password is incorrect.",
    });
  run("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", hash_password(body.new_password), now_iso(), user.id);
  run("DELETE FROM sessions WHERE user_id = ? AND id != ?", user.id, req.session_id ?? "");
  log_activity(user.id, "password_change", "user", user.id);
  res.json({ ok: true });
});

const AVATAR_LIMIT_BYTES = 2 * 1024 * 1024;

auth_router.put(
  "/avatar",
  require_auth,
  express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: AVATAR_LIMIT_BYTES }),
  (req, res) => {
    const user = req.user as AuthUser;
    const body: unknown = req.body;
    const type = Buffer.isBuffer(body) && body.length > 0 ? detect_image_type(body) : null;
    if (!Buffer.isBuffer(body) || !type)
      throw new AppError(415, "bad_type", "Choose A JPEG, PNG, Or WebP Image Up To 2 MB.");
    const now = now_iso();
    run("UPDATE users SET avatar = ?, avatar_type = ?, avatar_updated_at = ?, updated_at = ? WHERE id = ?", body, type, now, now, user.id);
    log_activity(user.id, "avatar_update", "user", user.id);
    res.json({ user: get_one<AuthUser>(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, user.id) });
  },
);

auth_router.delete("/avatar", require_auth, (req, res) => {
  const user = req.user as AuthUser;
  run("UPDATE users SET avatar = NULL, avatar_type = NULL, avatar_updated_at = NULL, updated_at = ? WHERE id = ?", now_iso(), user.id);
  log_activity(user.id, "avatar_remove", "user", user.id);
  res.json({ user: get_one<AuthUser>(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, user.id) });
});
