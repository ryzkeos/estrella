import { HttpError, send_empty, send_json } from '../http_utils.js';
import { count_admins, delete_user, find_user_by_email, find_user_by_id, list_users, set_user_role, update_user_info } from '../queries.js';
import type { Router } from '../router.js';
import { delete_upload } from '../uploads.js';
import { check_name, normalize_email, to_public_user } from '../users.js';

const admin = { admin: true };

export function register_user_routes(router: Router): void {
  router.add(
    'GET',
    '/api/users',
    async ({ res }) => {
      send_json(res, 200, list_users());
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/users/:id',
    async ({ res, params, body }) => {
      const target = find_user_by_id(params.id!);
      if (!target) throw new HttpError(404, 'user not found');
      const name = check_name(body.name);
      const email = normalize_email(body.email);
      const taken = find_user_by_email(email);
      if (taken && taken.id !== target.id) throw new HttpError(409, 'an account with this email already exists');
      update_user_info(target.id, name, email);
      send_json(res, 200, to_public_user({ ...target, name, email }));
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/users/:id/role',
    async ({ res, params, body }) => {
      if (body.role !== 'admin' && body.role !== 'user') throw new HttpError(400, 'role must be admin or user');
      const target = find_user_by_id(params.id!);
      if (!target) throw new HttpError(404, 'user not found');
      if (target.role === 'admin' && body.role === 'user' && count_admins() <= 1) {
        throw new HttpError(409, 'there must be at least one admin');
      }
      set_user_role(target.id, body.role);
      send_json(res, 200, to_public_user({ ...target, role: body.role }));
    },
    admin,
  );

  router.add(
    'DELETE',
    '/api/users/:id',
    async ({ res, params, user }) => {
      const target = find_user_by_id(params.id!);
      if (!target) throw new HttpError(404, 'user not found');
      if (target.id === user?.id) throw new HttpError(409, 'you cannot delete your own account');
      delete_user(target.id);
      await delete_upload(target.avatar_url);
      send_empty(res);
    },
    admin,
  );
}
