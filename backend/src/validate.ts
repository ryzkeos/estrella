import { HttpError, type Body } from './http_utils.js';

export function req_text(body: Body, key: string, max: number): string {
  const value = body[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, `${key} is required`);
  }
  const trimmed = value.trim();
  if (trimmed.length > max) throw new HttpError(400, `${key} must be at most ${max} characters`);
  return trimmed;
}

export function opt_text(body: Body, key: string, max: number): string {
  const value = body[key];
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new HttpError(400, `${key} must be text`);
  const trimmed = value.trim();
  if (trimmed.length > max) throw new HttpError(400, `${key} must be at most ${max} characters`);
  return trimmed;
}

export function opt_int(body: Body, key: string, min: number, max: number): number | null {
  const value = body[key];
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new HttpError(400, `${key} must be a whole number between ${min} and ${max}`);
  }
  return value;
}

export function req_int(body: Body, key: string, min: number, max: number): number {
  const value = opt_int(body, key, min, max);
  if (value === null) throw new HttpError(400, `${key} is required`);
  return value;
}

export const upload_path_pattern = /^\/uploads\/[a-f0-9-]{36}\.(png|jpg|webp)$/;

export function opt_image(body: Body, key: string): string {
  const value = opt_text(body, key, 2048);
  if (value === '') return '';
  if (!upload_path_pattern.test(value)) throw new HttpError(400, `${key} must be an uploaded image`);
  return value;
}

export function opt_date(body: Body, key: string): string {
  const value = opt_text(body, key, 10);
  if (value === '') return '';
  return check_date(value, key);
}

export function req_date(body: Body, key: string): string {
  return check_date(req_text(body, key, 10), key);
}

function check_date(value: string, key: string): string {
  const parsed = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = parsed ? new Date(Date.UTC(Number(parsed[1]), Number(parsed[2]) - 1, Number(parsed[3]))) : null;
  if (!parsed || !date || date.getUTCMonth() !== Number(parsed[2]) - 1 || date.getUTCDate() !== Number(parsed[3])) {
    throw new HttpError(400, `${key} must be a date like 2025-01-31`);
  }
  return value;
}
