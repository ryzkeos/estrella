export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAY_NAMES = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

const pad = (value: number) => String(value).padStart(2, "0");

export function to_iso_date(parts: DateParts): string {
  return `${parts.year}-${pad(parts.month + 1)}-${pad(parts.day)}`;
}

export function parse_iso_date(value: string | null | undefined): DateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const check = new Date(year, month, day);
  if (check.getFullYear() !== year || check.getMonth() !== month || check.getDate() !== day) return null;
  return { year, month, day };
}

export function today_parts(): DateParts {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
}

export function shift_days(parts: DateParts, amount: number): DateParts {
  const next = new Date(parts.year, parts.month, parts.day + amount);
  return { year: next.getFullYear(), month: next.getMonth(), day: next.getDate() };
}

export function shift_months(parts: DateParts, amount: number): DateParts {
  const first = new Date(parts.year, parts.month + amount, 1);
  const last_day = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return { year: first.getFullYear(), month: first.getMonth(), day: Math.min(parts.day, last_day) };
}

export function month_grid(year: number, month: number): (number | null)[] {
  const lead = new Date(year, month, 1).getDay();
  const total = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= total; day += 1) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function display_date(value: string | null | undefined): string {
  const parts = parse_iso_date(value);
  if (!parts) return "";
  return `${MONTH_NAMES[parts.month]?.slice(0, 3)} ${parts.day}, ${parts.year}`;
}

export interface TimeParts {
  hour12: number;
  minute: number;
  pm: boolean;
}

export function parse_time(value: string | null | undefined): TimeParts | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value ?? "");
  if (!match) return null;
  const hour = Number(match[1]);
  return { hour12: hour % 12 === 0 ? 12 : hour % 12, minute: Number(match[2]), pm: hour >= 12 };
}

export function build_time(parts: TimeParts): string {
  const hour = (parts.hour12 % 12) + (parts.pm ? 12 : 0);
  return `${pad(hour)}:${pad(parts.minute)}`;
}

export function display_time(value: string | null | undefined): string {
  const parts = parse_time(value);
  if (!parts) return "";
  return `${parts.hour12}:${pad(parts.minute)} ${parts.pm ? "PM" : "AM"}`;
}

export function long_date_label(parts: DateParts): string {
  return new Date(parts.year, parts.month, parts.day).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}
