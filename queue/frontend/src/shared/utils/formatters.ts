const DATE_FORMAT = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric" });
const DATE_TIME_FORMAT = new Intl.DateTimeFormat("en-US", {
  year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
});
const TIME_FORMAT = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const NUMBER_FORMAT = new Intl.NumberFormat("en-US");

function parse_date(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function format_date(value: string | null | undefined): string {
  const date = parse_date(value);
  return date ? DATE_FORMAT.format(date) : "Not Set";
}

export function format_date_time(value: string | null | undefined): string {
  const date = parse_date(value);
  return date ? DATE_TIME_FORMAT.format(date) : "Not Set";
}

export function format_clock(value: string | null | undefined): string {
  const date = parse_date(value);
  return date ? TIME_FORMAT.format(date) : "Not Set";
}

export function format_time_of_day(value: string | null | undefined): string {
  if (!value) return "Not Set";
  const [hours, minutes] = value.split(":").map(Number);
  if (hours === undefined || minutes === undefined || Number.isNaN(hours) || Number.isNaN(minutes)) return "Not Set";
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return TIME_FORMAT.format(date);
}

export function format_number(value: number | null | undefined): string {
  return typeof value === "number" && Number.isFinite(value) ? NUMBER_FORMAT.format(value) : "0";
}

export function format_percent(value: number, total: number): string {
  if (!total) return "0%";
  return `${Math.round((value / total) * 100)}%`;
}

export function to_local_input(value: string | null | undefined): string {
  const date = parse_date(value);
  if (!date) return "";
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function from_local_input(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function full_name(first: string | null | undefined, last: string | null | undefined): string {
  return [first, last].filter(Boolean).join(" ") || "Not Set";
}

export function initials(first: string | null | undefined, last: string | null | undefined): string {
  return `${(first ?? "").charAt(0)}${(last ?? "").charAt(0)}`.toUpperCase() || "?";
}

export function format_queue_number(value: number | null | undefined): string {
  return typeof value === "number" ? `Q-${String(value).padStart(3, "0")}` : "None";
}

export function today_iso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function format_minutes(value: number | null | undefined): string {
  return typeof value === "number" ? `${value} min` : "–";
}
