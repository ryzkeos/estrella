import { config } from './config.js';
import { HttpError } from './http_utils.js';
import { hash_password, verify_password } from './passwords.js';
import { find_user_by_email, insert_user, set_user_role } from './queries.js';
import type { PublicUser, User } from './types.js';

let dummy_hash: Promise<string> | null = null;

export function to_public_user(user: User): PublicUser {
  const { password_hash, ...rest } = user;
  return rest;
}

export function normalize_email(value: unknown): string {
  if (typeof value !== 'string' || value.trim() === '') throw new HttpError(400, 'email is required');
  return value.trim().toLowerCase();
}

export async function check_credentials(email: string, password: string): Promise<User | null> {
  const user = find_user_by_email(email);
  if (!user) {
    dummy_hash ??= hash_password('not_a_real_password');
    await verify_password(password, await dummy_hash);
    return null;
  }
  return (await verify_password(password, user.password_hash)) ? user : null;
}

export async function ensure_admin(): Promise<boolean> {
  const existing = find_user_by_email(config.admin_email);
  if (existing) {
    if (existing.role !== 'admin') set_user_role(existing.id, 'admin');
    return false;
  }
  insert_user(config.admin_email, config.admin_name, await hash_password(config.admin_password), 'admin');
  return true;
}
