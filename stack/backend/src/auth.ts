import { createHmac, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import { config } from './config.js';
import { create_rate_limiter } from './rate_limit.js';

export const cookie_name = 'estrella_stack_session';

export const login_limiter = create_rate_limiter(config.login_max_attempts, config.login_window_ms);
export const register_limiter = create_rate_limiter(config.register_max_attempts, config.register_window_ms);

function sign(value: string): string {
  return createHmac('sha256', config.session_secret).update(value).digest('base64url');
}

export function create_token(user_id: string): string {
  const payload = `${user_id}.${Date.now() + config.session_ttl_ms}`;
  return `${payload}.${sign(payload)}`;
}

export function verify_token(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [user_id, expires_at, signature] = parts as [string, string, string];
  const expected = Buffer.from(sign(`${user_id}.${expires_at}`));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  return Number(expires_at) > Date.now() ? user_id : null;
}

function cookie_parts(value: string, max_age: number, secure: boolean): string {
  const parts = [`${cookie_name}=${value}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', `Max-Age=${max_age}`];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function is_https(req: IncomingMessage): boolean {
  return Boolean((req.socket as { encrypted?: boolean }).encrypted) || req.headers['x-forwarded-proto'] === 'https';
}

export function session_cookie(token: string, secure: boolean): string {
  return cookie_parts(token, Math.floor(config.session_ttl_ms / 1000), secure);
}

export function clear_session_cookie(secure: boolean): string {
  return cookie_parts('', 0, secure);
}
