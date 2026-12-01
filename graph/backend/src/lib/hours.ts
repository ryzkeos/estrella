export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type Day = (typeof DAYS)[number];
export type DayHours = { open: string; close: string } | null;
export type Hours = Record<Day, DayHours>;

const OSM_DAYS: Record<string, number> = { mo: 0, tu: 1, we: 2, th: 3, fr: 4, sa: 5, su: 6 };
const TIME_PATTERN = /^([01]?\d|2[0-4]):([0-5]\d)$/;

export function empty_hours(): Hours {
  return { mon: null, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null };
}

export function uniform_hours(open: string, close: string): Hours {
  return { mon: { open, close }, tue: { open, close }, wed: { open, close }, thu: { open, close }, fri: { open, close }, sat: { open, close }, sun: { open, close } };
}

function pad_time(value: string): string {
  const [h, m] = value.split(':');
  return `${h.padStart(2, '0')}:${m}`;
}

function expand_days(spec: string): number[] {
  const days = new Set<number>();
  for (const part of spec.split(',')) {
    const range = part.trim().toLowerCase().split('-');
    const from = OSM_DAYS[range[0]?.slice(0, 2)];
    const to = range.length > 1 ? OSM_DAYS[range[1]?.slice(0, 2)] : from;
    if (from === undefined || to === undefined) continue;
    for (let d = from; ; d = (d + 1) % 7) {
      days.add(d);
      if (d === to) break;
    }
  }
  return [...days];
}

export function parse_osm_hours(value: string | null | undefined): Hours | null {
  if (!value) return null;
  const text = value.trim();
  if (text === '24/7') return uniform_hours('00:00', '24:00');
  const hours = empty_hours();
  let found = false;
  for (const rule of text.split(';')) {
    const match = /^\s*([A-Za-z,\- ]*?)\s*(off|\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}(?:\s*,\s*\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2})*)\s*$/i.exec(rule);
    if (!match) return null;
    const days = match[1] ? expand_days(match[1]) : [0, 1, 2, 3, 4, 5, 6];
    if (days.length === 0) return null;
    if (/^off$/i.test(match[2])) {
      for (const d of days) hours[DAYS[d]] = null;
      found = true;
      continue;
    }
    const spans = match[2].split(',').map(span => span.split('-').map(part => part.trim()));
    const first = spans[0];
    const last = spans[spans.length - 1];
    if (!TIME_PATTERN.test(first[0]) || !TIME_PATTERN.test(last[1])) return null;
    for (const d of days) hours[DAYS[d]] = { open: pad_time(first[0]), close: pad_time(last[1]) };
    found = true;
  }
  return found ? hours : null;
}

const to_minutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

export interface OpenState {
  open: boolean;
  label: string;
}

function local_clock(timezone: string, now: Date): { day: number; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(now);
  const weekday = parts.find(p => p.type === 'weekday')?.value ?? 'Mon';
  const hour = Number(parts.find(p => p.type === 'hour')?.value ?? 0) % 24;
  const minute = Number(parts.find(p => p.type === 'minute')?.value ?? 0);
  const day = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(weekday);
  return { day: day < 0 ? 0 : day, minutes: hour * 60 + minute };
}

export function open_state(hours: Hours, timezone: string, now = new Date()): OpenState {
  const clock = local_clock(timezone, now);
  const today = hours[DAYS[clock.day]];
  const yesterday = hours[DAYS[(clock.day + 6) % 7]];
  if (yesterday && to_minutes(yesterday.close) < to_minutes(yesterday.open) && clock.minutes < to_minutes(yesterday.close)) {
    return { open: true, label: `Open until ${yesterday.close}` };
  }
  if (today) {
    const open = to_minutes(today.open);
    const close = to_minutes(today.close);
    const overnight = close <= open && close !== 0;
    if (clock.minutes >= open && (overnight || clock.minutes < close || close === 1440 || (close === 0 && open === 0))) {
      return { open: true, label: today.close === '24:00' && today.open === '00:00' ? 'Open 24 hours' : `Open until ${today.close === '24:00' ? '00:00' : today.close}` };
    }
    if (clock.minutes < open) return { open: false, label: `Opens at ${today.open}` };
  }
  for (let step = 1; step <= 7; step += 1) {
    const next = hours[DAYS[(clock.day + step) % 7]];
    if (next) {
      const name = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][(clock.day + step) % 7];
      return { open: false, label: step === 1 ? `Opens tomorrow at ${next.open}` : `Opens ${name} at ${next.open}` };
    }
  }
  return { open: false, label: 'Closed' };
}

export function normalize_hours(input: unknown): Hours {
  const result = empty_hours();
  if (!input || typeof input !== 'object') return result;
  for (const day of DAYS) {
    const entry = (input as Record<string, unknown>)[day] as { open?: string; close?: string } | null | undefined;
    if (entry && typeof entry.open === 'string' && typeof entry.close === 'string' && TIME_PATTERN.test(entry.open) && TIME_PATTERN.test(entry.close)) {
      result[day] = { open: pad_time(entry.open), close: pad_time(entry.close) };
    }
  }
  return result;
}
