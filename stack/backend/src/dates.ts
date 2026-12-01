import type { BatchState } from './types.js';

export const expiring_days = 30;

const day_ms = 24 * 60 * 60 * 1000;

export function today_iso(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function to_utc_day(iso: string): number {
  const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
  return Date.UTC(year, month - 1, day);
}

export function days_between(from_iso: string, to_iso: string): number {
  return Math.round((to_utc_day(to_iso) - to_utc_day(from_iso)) / day_ms);
}

export function add_days(iso: string, days: number): string {
  const date = new Date(to_utc_day(iso) + days * day_ms);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

export function batch_state(days_left: number): BatchState {
  if (days_left < 0) return 'expired';
  if (days_left <= expiring_days) return 'expiring';
  return 'fresh';
}
