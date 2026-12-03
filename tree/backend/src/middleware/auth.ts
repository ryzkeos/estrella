import { createHash, randomBytes } from "node:crypto";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { env } from "../config/env.js";
import { get_one, run } from "../db/connection.js";
import type { AuthUser, Role } from "../types.js";
import { AppError, forbidden } from "../utils/errors.js";
import { now_iso } from "../utils/helpers.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      session_id?: string;
    }
  }
}

const USER_COLUMNS =
  "u.id, u.first_name, u.last_name, u.email, u.role, u.status, u.created_at, u.last_login_at, u.avatar_updated_at AS avatar_version";

const hash_token = (token: string) => createHash("sha256").update(token).digest("hex");

export function create_session(user_id: number): { token: string; max_age: number } {
  const token = randomBytes(32).toString("base64url");
  const max_age = env.session_days * 24 * 60 * 60 * 1000;
  run(
    "INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
    hash_token(token),
    user_id,
    now_iso(),
    new Date(Date.now() + max_age).toISOString(),
  );
  return { token, max_age };
}

export function sfp_session_cookie(req: Request, res: Response, token: string, max_age: number) {
  res.cookie(env.cookie_name, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.cookie_secure || req.secure,
    maxAge: max_age,
    path: "/",
  });
}

export function clear_session_cookie(res: Response) {
  res.clearCookie(env.cookie_name, { path: "/" });
}

export function destroy_session(id: string) {
  run("DELETE FROM sessions WHERE id = ?", id);
}

export function purge_expired_sessions() {
  run("DELETE FROM sessions WHERE expires_at < ?", now_iso());
}

export const load_user: RequestHandler = (req, _res, next) => {
  const token = req.cookies?.[env.cookie_name];
  if (typeof token === "string" && token) {
    const session_id = hash_token(token);
    const user = get_one<AuthUser>(
      `SELECT ${USER_COLUMNS} FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.id = ? AND s.expires_at > ? AND u.status = 'active'`,
      session_id,
      now_iso(),
    );
    if (user) {
      req.user = user;
      req.session_id = session_id;
    }
  }
  next();
};

export function require_auth(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) throw new AppError(401, "unauthorized", "Log In To Continue.");
  next();
}

export function require_role(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw new AppError(401, "unauthorized", "Log In To Continue.");
    if (!roles.includes(req.user.role)) throw forbidden();
    next();
  };
}
