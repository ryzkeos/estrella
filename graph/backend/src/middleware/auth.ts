import { Request, Response, NextFunction } from 'express';
import { extractTokenFromHeader, verifyToken, TokenPayload } from '../utils/jwt.js';
import { db } from '../db/connection.js';

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload & { id: string };
}

export function extractRequestToken(req: Request): string | null {
  const headerToken = extractTokenFromHeader(req.headers.authorization);
  if (headerToken) return headerToken;

  const cookies = (req as Request & { cookies?: Record<string, string | undefined> }).cookies;
  const cookieToken = cookies?.estrella_graph_token;
  return cookieToken ? cookieToken : null;
}

export function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractRequestToken(req);
  if (!token) {
    return res.status(401).json({ code: 'UNAUTHORIZED', message: 'Authentication required' });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ code: 'INVALID_TOKEN', message: 'Invalid or expired token' });
  }

  const user = db.prepare('SELECT id, email, role, is_active FROM users WHERE id = ?').get(payload.userId) as { id: string; email: string; role: string; is_active: number } | undefined;
  if (!user) {
    return res.status(401).json({ code: 'USER_NOT_FOUND', message: 'User no longer exists' });
  }
  if (!user.is_active) {
    return res.status(403).json({ code: 'ACCOUNT_DISABLED', message: 'This account has been disabled' });
  }

  req.user = { ...payload, role: user.role as TokenPayload['role'], id: user.id };
  next();
}

export function optionalAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractRequestToken(req);
  if (!token) {
    return next();
  }

  const payload = verifyToken(token);
  if (payload) {
    const user = db.prepare('SELECT id, email, role, is_active FROM users WHERE id = ?').get(payload.userId) as { id: string; email: string; role: string; is_active: number } | undefined;
    if (user && user.is_active) {
      req.user = { ...payload, role: user.role as TokenPayload['role'], id: user.id };
    }
  }
  next();
}

export function requireRole(...roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ code: 'UNAUTHORIZED', message: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ code: 'FORBIDDEN', message: 'Insufficient permissions' });
    }
    next();
  };
}