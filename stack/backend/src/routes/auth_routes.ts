import {
  clear_session_cookie,
  is_https,
  create_token,
  login_limiter,
  register_limiter,
  session_cookie,
} from '../auth.js';
import { HttpError, send_json } from '../http_utils.js';
import type { Router } from '../router.js';
import { find_user_by_email, find_user_by_id, set_user_avatar, set_user_password, update_user_info } from '../queries.js';
import { delete_upload, detect_image, save_upload } from '../uploads.js';
import { hash_password, verify_password } from '../passwords.js';
import {
  check_credentials,
  check_name,
  check_password_rules,
  create_user,
  normalize_email,
  to_public_user,
} from '../users.js';

export function register_auth_routes(router: Router): void {
  router.add('GET', '/api/auth/me', async ({ res, user }) => {
    send_json(res, 200, { user });
  });

  router.add('POST', '/api/auth/register', async ({ req, res, body }) => {
    const ip = req.socket.remoteAddress ?? 'unknown';
    if (!register_limiter.is_allowed(ip)) throw new HttpError(429, 'too many sign ups. try again later.');
    register_limiter.record(ip);
    const name = check_name(body.name);
    const email = normalize_email(body.email);
    const password = check_password_rules(body.password);
    if (find_user_by_email(email)) throw new HttpError(409, 'an account with this email already exists');
    const created = await create_user(email, name, password, 'user');
    res.setHeader('Set-Cookie', session_cookie(create_token(created.id), is_https(req)));
    send_json(res, 201, { user: to_public_user(created) });
  });

  router.add('POST', '/api/auth/login', async ({ req, res, body }) => {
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
  });

  router.add('PUT', '/api/auth/profile', async ({ req, res, body, user }) => {
    if (!user) throw new HttpError(401, 'log in first');
    const ip = req.socket.remoteAddress ?? 'unknown';
    if (!login_limiter.is_allowed(ip)) throw new HttpError(429, 'too many attempts. try again later.');
    const current = find_user_by_id(user.id);
    if (!current) throw new HttpError(401, 'log in first');
    const name = check_name(body.name);
    const email = normalize_email(body.email);
    const new_password = typeof body.new_password === 'string' && body.new_password ? check_password_rules(body.new_password) : '';
    if (email !== current.email || new_password) {
      const given = typeof body.current_password === 'string' ? body.current_password : '';
      if (!given || !(await verify_password(given, current.password_hash))) {
        login_limiter.record(ip);
        throw new HttpError(403, 'current password is wrong');
      }
    }
    const taken = find_user_by_email(email);
    if (taken && taken.id !== current.id) throw new HttpError(409, 'an account with this email already exists');
    update_user_info(current.id, name, email);
    if (new_password) set_user_password(current.id, await hash_password(new_password));
    const updated = find_user_by_id(current.id);
    send_json(res, 200, { user: updated ? to_public_user(updated) : null });
  });

  router.add(
    'POST',
    '/api/profile/avatar',
    async ({ res, raw, user }) => {
      if (!user) throw new HttpError(401, 'log in first');
      if (raw.length === 0) throw new HttpError(400, 'no file received');
      const kind = detect_image(raw);
      if (!kind) throw new HttpError(415, 'only png, jpg and webp images are allowed');
      const current = find_user_by_id(user.id);
      if (!current) throw new HttpError(401, 'log in first');
      const url = await save_upload(raw, kind.extension);
      set_user_avatar(current.id, url);
      await delete_upload(current.avatar_url);
      const updated = find_user_by_id(current.id);
      send_json(res, 200, { user: updated ? to_public_user(updated) : null });
    },
    { raw: true },
  );

  router.add(
    'DELETE',
    '/api/profile/avatar',
    async ({ res, user }) => {
      if (!user) throw new HttpError(401, 'log in first');
      const current = find_user_by_id(user.id);
      if (!current) throw new HttpError(401, 'log in first');
      set_user_avatar(current.id, '');
      await delete_upload(current.avatar_url);
      const updated = find_user_by_id(current.id);
      send_json(res, 200, { user: updated ? to_public_user(updated) : null });
    },
    { body: false },
  );

  router.add(
    'POST',
    '/api/auth/logout',
    async ({ req, res }) => {
      res.setHeader('Set-Cookie', clear_session_cookie(is_https(req)));
      send_json(res, 200, { user: null });
    },
    { body: false },
  );
}
