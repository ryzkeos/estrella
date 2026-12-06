export const missing_label = 'Not Provided';

export function show(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return missing_label;
  const text = String(value).trim();
  return text === '' ? missing_label : text;
}

const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 });

export function format_money(value: number | null): string {
  return value === null ? missing_label : peso.format(value);
}

export function format_temperature(value: number | null): string {
  if (value === null) return missing_label;
  return `${value < 0 ? '\u2212' : ''}${Math.abs(value)} \u00b0C`;
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

export function format_shelf_life(days: number | null): string {
  if (days === null) return missing_label;
  if (days >= 365) {
    const years = Math.round((days / 365) * 10) / 10;
    return plural(years, 'Year');
  }
  if (days >= 60) return plural(Math.round(days / 30), 'Month');
  return plural(days, 'Day');
}

const day_format = new Intl.DateTimeFormat('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });

export function format_day(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? missing_label : day_format.format(date);
}

export function address(id: number | null): string {
  return id === null ? 'None' : `#${id}`;
}

export function capitalize(text: string): string {
  const trimmed = text.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1) : trimmed;
}

export function role_label(role: 'admin' | 'viewer'): string {
  return role === 'admin' ? 'Administrator' : 'Viewer';
}

export function initial_of(name: string): string {
  const letter = name.trim().charAt(0);
  return letter ? letter.toUpperCase() : '?';
}
