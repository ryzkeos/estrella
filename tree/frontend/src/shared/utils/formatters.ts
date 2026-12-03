const MISSING = "N/A";

const date_time = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });
const date_only = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
const number_format = new Intl.NumberFormat("en-US");

function parse(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function format_date_time(value: string | null | undefined): string {
  const date = parse(value);
  return date ? date_time.format(date) : MISSING;
}

export function format_date(value: string | null | undefined): string {
  const date = parse(value);
  return date ? date_only.format(date) : MISSING;
}

export function format_number(value: number | null | undefined): string {
  return typeof value === "number" && Number.isFinite(value) ? number_format.format(value) : MISSING;
}

export function format_percent(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return MISSING;
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`;
}

export function format_duration(minutes: number | null | undefined): string {
  return typeof minutes === "number" && minutes > 0 ? `${minutes} min` : "No Limit";
}

export function format_clock(total_seconds: number): string {
  const safe = Math.max(0, Math.floor(total_seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

export function full_name(person: { first_name: string | null; last_name: string | null } | null | undefined): string {
  if (!person) return MISSING;
  const name = `${person.first_name ?? ""} ${person.last_name ?? ""}`.trim();
  return name || MISSING;
}

export function initials(person: { first_name: string; last_name: string }): string {
  return `${person.first_name.charAt(0)}${person.last_name.charAt(0)}`.toUpperCase();
}

export function to_local_input(value: string | null | undefined): string {
  const date = parse(value);
  if (!date) return "";
  const pad = (item: number) => String(item).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function from_local_input(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

const money_format = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

export function format_money(value: number | null | undefined): string {
  return typeof value === "number" && Number.isFinite(value) ? money_format.format(value) : MISSING;
}

export function format_weight(grams: number | null | undefined): string {
  if (typeof grams !== "number" || !Number.isFinite(grams)) return MISSING;
  if (grams < 1000) return `${grams} g`;
  return `${Number((grams / 1000).toFixed(2))} kg`;
}

export function format_temp(celsius: number | null | undefined): string {
  return typeof celsius === "number" && Number.isFinite(celsius) ? `${celsius} °C` : MISSING;
}

export function format_months(months: number | null | undefined): string {
  if (typeof months !== "number" || !Number.isFinite(months)) return MISSING;
  return `${months} ${months === 1 ? "month" : "months"}`;
}

export function format_minutes(minutes: number | null | undefined): string {
  if (typeof minutes !== "number" || !Number.isFinite(minutes) || minutes <= 0) return MISSING;
  return `${minutes} min`;
}

export function format_decimal(value: number | null | undefined, digits = 1): string {
  return typeof value === "number" && Number.isFinite(value) ? String(Number(value.toFixed(digits))) : MISSING;
}
