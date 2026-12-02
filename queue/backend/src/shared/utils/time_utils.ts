export const now_iso = () => new Date().toISOString();

export function add_minutes(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();
}

export function pad_number(value: number, size: number): string {
  return String(value).padStart(size, "0");
}

export function date_key(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const today_key = () => date_key();
