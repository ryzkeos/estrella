import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ENV } from "../../config/environment";
import { query_one } from "../../infrastructure/database/database_connection";
import { ApplicationError } from "../errors/application_error";
import type { UserRole } from "../../shared/constants/user_roles";

export const SESSION_COOKIE = "slot_stage_session";

export interface AuthUser {
  id: number;
  full_name: string;
  username: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function sign_session(user_id: number): string {
  return jwt.sign({ sub: user_id }, ENV.jwt_secret, { expiresIn: `${ENV.session_hours}h` });
}

export function optional_auth(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) return next();
  try {
    const user_id = Number((jwt.verify(token, ENV.jwt_secret) as jwt.JwtPayload).sub);
    const user = query_one<AuthUser & { is_active: number }>("SELECT id, full_name, username, role, is_active FROM users WHERE id = ?", user_id);
    if (user && user.is_active) req.user = { id: user.id, full_name: user.full_name, username: user.username, role: user.role };
  } catch {
    req.user = undefined;
  }
  next();
}

export function require_auth(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) throw new ApplicationError(401, "unauthenticated", "Log In To Continue");
  let user_id: number;
  try {
    user_id = Number((jwt.verify(token, ENV.jwt_secret) as jwt.JwtPayload).sub);
  } catch {
    throw new ApplicationError(401, "unauthenticated", "Session Expired. Log In Again");
  }
  const user = query_one<AuthUser & { is_active: number }>(
    "SELECT id, full_name, username, role, is_active FROM users WHERE id = ?",
    user_id,
  );
  if (!user || !user.is_active) throw new ApplicationError(401, "unauthenticated", "Account Is Not Active");
  req.user = { id: user.id, full_name: user.full_name, username: user.username, role: user.role };
  next();
}
