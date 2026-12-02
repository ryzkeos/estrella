const PLACEHOLDER = "-";
const CURRENCY = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });
const NUMBER = new Intl.NumberFormat("en-PH");
const DATE_TIME = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short" });

export function format_money(cents: number | null | undefined): string {
  return typeof cents === "number" && Number.isFinite(cents) ? CURRENCY.format(cents / 100) : PLACEHOLDER;
}

export function format_number(value: number | null | undefined): string {
  return typeof value === "number" && Number.isFinite(value) ? NUMBER.format(value) : PLACEHOLDER;
}

export function format_datetime(iso: string | null | undefined): string {
  if (!iso) return PLACEHOLDER;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? PLACEHOLDER : DATE_TIME.format(date);
}

export function format_duration(minutes: number | null | undefined): string {
  if (typeof minutes !== "number" || !Number.isFinite(minutes)) return PLACEHOLDER;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

export function format_value(value: string | null | undefined): string {
  return value && value.trim() ? value : PLACEHOLDER;
}

export function money_to_cents(value: string): number {
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.round(amount * 100) : NaN;
}

export function cents_to_input(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function start_of_day_iso(date: string): string {
  return new Date(`${date}T00:00:00`).toISOString();
}

export function next_day_iso(date: string): string {
  const day = new Date(`${date}T00:00:00`);
  day.setDate(day.getDate() + 1);
  return day.toISOString();
}

export function seat_name(label: string): string {
  const match = /^([A-Z]+)-0*(\d+)$/.exec(label);
  return match ? `${match[1]}${match[2]}` : label;
}
