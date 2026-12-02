import type { FastifyReply, FastifyRequest } from "fastify";
import { createHash, randomBytes } from "node:crypto";
import { env } from "../../config/environment.js";
import { db } from "../../infrastructure/database/database_client.js";
import type { UserRole } from "../../shared/constants/domain.js";
import type { SessionUser } from "../../shared/types/rows.js";
import { add_minutes, now_iso } from "../../shared/utils/time_utils.js";
import { forbidden, unauthorized } from "../errors/application_error.js";

declare module "fastify" {
  interface FastifyRequest {
    user: SessionUser | null;
  }
}

const hash_token = (token: string) => createHash("sha256").update(token).digest("hex");

export function create_session(user_id: number): { token: string; max_age_seconds: number } {
  const token = randomBytes(32).toString("base64url");
  const created_at = now_iso();
  const expires_at = add_minutes(created_at, env.session_days * 24 * 60);
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(created_at);
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)").run(
    hash_token(token),
    user_id,
    expires_at,
    created_at,
  );
  return { token, max_age_seconds: env.session_days * 24 * 60 * 60 };
}

export function destroy_session(token: string): void {
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hash_token(token));
}

export function destroy_user_sessions(user_id: number): void {
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(user_id);
}

export function find_session_user(token: string): SessionUser | null {
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1`,
    )
    .get(hash_token(token), now_iso());
  return (row as SessionUser | undefined) ?? null;
}

export async function load_user(request: FastifyRequest): Promise<void> {
  const token = request.cookies[env.cookie_name];
  request.user = token ? find_session_user(token) : null;
}

export function set_session_cookie(request: FastifyRequest, reply: FastifyReply, token: string, max_age: number): void {
  reply.setCookie(env.cookie_name, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: request.protocol === "https",
    maxAge: max_age,
  });
}

export function clear_session_cookie(reply: FastifyReply): void {
  reply.clearCookie(env.cookie_name, { path: "/" });
}

export function require_user(request: FastifyRequest, ...roles: UserRole[]): SessionUser {
  if (!request.user) throw unauthorized();
  if (roles.length > 0 && !roles.includes(request.user.role)) throw forbidden();
  return request.user;
}
