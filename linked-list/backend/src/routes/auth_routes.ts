import { clear_session_cookie, create_token, is_https, login_limiter, session_cookie } from '../auth.js';
import { HttpError, send_empty, send_json } from '../http_utils.js';
import type { Router } from '../router.js';
import { check_credentials, to_public_user } from '../users.js';

export function register_auth_routes(router: Router): void {
  router.add(
    'GET',
    '/api/auth/me',
    async ({ res, user }) => {
      send_json(res, 200, { user });
    },
    { access: 'public' },
  );

  router.add(
    'POST',
    '/api/auth/login',
    async ({ req, res, body }) => {
      const ip = req.socket.remoteAddress ?? 'unknown';
      if (!login_limiter.is_allowed(ip)) throw new HttpError(429, 'too many attempts. try again later.');
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const matched = email && password ? await check_credentials(email, password) : null;
      if (!matched) {
        login_limiter.record(ip);
        throw new HttpError(401, 'invalid email or password');
      }
      login_limiter.clear(ip);
      res.setHeader('Set-Cookie', session_cookie(create_token(matched.id), is_https(req)));
      send_json(res, 200, { user: to_public_user(matched) });
    },
    { access: 'public' },
  );

  router.add(
    'POST',
    '/api/auth/logout',
    async ({ req, res }) => {
      res.setHeader('Set-Cookie', clear_session_cookie(is_https(req)));
      send_empty(res);
    },
    { access: 'public', body: false },
  );
}
