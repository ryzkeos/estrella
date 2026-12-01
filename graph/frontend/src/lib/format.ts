export function format_distance(meters: number | null | undefined): string {
  if (meters === null || meters === undefined) return 'Distance unavailable';
  if (meters < 950) return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  return `${(meters / 1000).toFixed(meters < 10000 ? 1 : 0)} km`;
}

export function format_duration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return '';
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export function format_price(value: number | null | undefined, currency = 'PHP'): string {
  if (value === null || value === undefined) return 'Price unavailable';
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency, maximumFractionDigits: value % 1 === 0 ? 0 : 2 }).format(value);
}

export function format_date(value: string | null | undefined): string {
  if (!value) return 'Not available';
  const date = new Date(value.includes('T') ? value : `${value.replace(' ', 'T')}Z`);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
}

export function format_number(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function format_rating(value: number, count: number): string {
  return count === 0 ? 'No ratings yet' : value.toFixed(1);
}

export const STORE_TYPE_LABELS: Record<string, string> = {
  specialty: 'Frozen food shop',
  supermarket: 'Supermarket',
  convenience: 'Convenience store',
  butcher_seafood: 'Meat and seafood',
  wholesale: 'Wholesale',
  ice_cream: 'Ice cream shop',
};

export const TAG_LABELS: Record<string, string> = {
  halal: 'Halal',
  vegan: 'Vegan',
  vegetarian: 'Vegetarian',
  gluten_free: 'Gluten free',
  dairy_free: 'Dairy free',
};

export const PRICE_LABELS: Record<number, string> = { 1: 'Budget', 2: 'Fair', 3: 'Premium' };

export const DAY_LABELS: Record<string, string> = {
  mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday',
};

export const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

export function today_key(): (typeof DAY_KEYS)[number] {
  return DAY_KEYS[(new Date().getDay() + 6) % 7];
}

export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]?.toUpperCase()).join('') || '?';
}

export function format_address(address: { street: string | null; city: string | null; state: string | null; country: string | null }): string {
  const text = [address.street, address.city, address.state].filter(Boolean).join(', ');
  return text || 'Address not listed';
}
