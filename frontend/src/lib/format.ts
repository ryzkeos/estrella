export const EMPTY_VALUE = '—';

export function show(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return EMPTY_VALUE;
  return String(value);
}

export function plural(count: number, noun: string): string {
  return `${count} ${count === 1 ? noun : `${noun}s`}`;
}

export function parse_whole_number(text: string, label: string): number | null {
  const value = text.trim();
  if (!value) return null;
  if (!/^\d{1,7}$/.test(value)) throw new Error(`${label} must be a whole number`);
  return Number(value);
}

export function format_date(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return EMPTY_VALUE;
  return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
}

function parse_day(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function format_day(value: string): string {
  const date = parse_day(value);
  if (!date) return EMPTY_VALUE;
  return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
}


export function parse_temperature(text: string, label: string): number | null {
  const value = text.trim();
  if (!value) return null;
  if (!/^-?\d{1,2}$/.test(value)) throw new Error(`${label} must be a whole number such as -18`);
  return Number(value);
}

export function format_money(value: number | null): string {
  if (value === null || value === undefined) return EMPTY_VALUE;
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 }).format(value);
}

export function format_grams(value: number | null): string {
  if (value === null || value === undefined) return EMPTY_VALUE;
  return value >= 1000 ? `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 2)} kg` : `${value} g`;
}

export function format_days_left(days: number): string {
  if (days < 0) return `${plural(-days, 'day')} ago`;
  if (days === 0) return 'Today';
  return `${plural(days, 'day')} left`;
}

export function format_shelf_life(days: number | null): string {
  if (days === null || days === undefined) return EMPTY_VALUE;
  if (days >= 365 && days % 30 === 0) return `${days / 30} months`;
  return plural(days, 'day');
}
