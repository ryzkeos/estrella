export const layouts = ['cover', 'product', 'tips', 'note'] as const;
export type Layout = (typeof layouts)[number];

export const accents = ['ice', 'berry', 'mint', 'citrus', 'flame', 'slate'] as const;
export type Accent = (typeof accents)[number];

export const roles = ['admin', 'viewer'] as const;
export type Role = (typeof roles)[number];

export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
  password_hash: string;
  created_at: string;
}

export type PublicUser = Omit<User, 'password_hash'>;

export interface Deck {
  id: number;
  title: string;
  subtitle: string;
  category: string;
  head_id: number | null;
  length: number;
  created_at: string;
  updated_at: string;
}

export interface DeckSummary extends Deck {
  head_title: string;
}

export interface SlideInput {
  layout: Layout;
  title: string;
  subtitle: string;
  body: string;
  temperature_c: number | null;
  shelf_life_days: number | null;
  price_php: number | null;
  accent: Accent;
}

export interface Slide extends SlideInput {
  id: number;
  deck_id: number;
  next_id: number | null;
  created_at: string;
  updated_at: string;
}

export type Placement =
  | { kind: 'head' }
  | { kind: 'tail' }
  | { kind: 'after'; slide_id: number }
  | { kind: 'index'; index: number };

export interface Integrity {
  ok: boolean;
  problems: string[];
}
