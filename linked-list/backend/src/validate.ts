import { HttpError, type Body } from './http_utils.js';
import { accents, layouts, type Accent, type Layout, type Placement, type SlideInput } from './types.js';

export function req_text(body: Body, key: string, max: number): string {
  const value = body[key];
  if (typeof value !== 'string' || value.trim() === '') throw new HttpError(400, `${key} is required`);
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

export function parse_id(value: string | undefined, label: string): number {
  const id = Number(value);
  if (!value || !Number.isSafeInteger(id) || id < 1) throw new HttpError(400, `invalid ${label} id`);
  return id;
}

function pick<T extends string>(value: unknown, options: readonly T[], key: string): T {
  if (typeof value !== 'string' || !options.includes(value as T)) {
    throw new HttpError(400, `${key} must be one of: ${options.join(', ')}`);
  }
  return value as T;
}

export function check_deck_input(body: Body): { title: string; subtitle: string; category: string } {
  return {
    title: req_text(body, 'title', 60),
    subtitle: opt_text(body, 'subtitle', 120),
    category: opt_text(body, 'category', 40),
  };
}

export function check_slide_input(body: Body): SlideInput {
  const layout: Layout = pick(body.layout, layouts, 'layout');
  const accent: Accent = pick(body.accent, accents, 'accent');
  return {
    layout,
    accent,
    title: req_text(body, 'title', 80),
    subtitle: opt_text(body, 'subtitle', 120),
    body: opt_text(body, 'body', 600),
    temperature_c: opt_int(body, 'temperature_c', -60, 30),
    shelf_life_days: opt_int(body, 'shelf_life_days', 1, 3650),
    price_php: opt_int(body, 'price_php', 0, 1_000_000),
  };
}

export function check_placement(value: unknown): Placement {
  if (value === undefined || value === null) return { kind: 'tail' };
  if (typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'placement must be an object');
  const placement = value as Body;
  const kind = pick(placement.kind, ['head', 'tail', 'after', 'index'] as const, 'placement.kind');
  if (kind === 'after') return { kind, slide_id: req_int(placement, 'slide_id', 1, Number.MAX_SAFE_INTEGER) };
  if (kind === 'index') return { kind, index: req_int(placement, 'index', 0, 100_000) };
  return { kind };
}
