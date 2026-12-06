export type Layout = 'cover' | 'product' | 'tips' | 'note';
export type Accent = 'ice' | 'berry' | 'mint' | 'citrus' | 'flame' | 'slate';

export type Role = 'admin' | 'viewer';

export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
  created_at: string;
}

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

export interface Slide {
  id: number;
  deck_id: number;
  next_id: number | null;
  position: number;
  layout: Layout;
  accent: Accent;
  title: string;
  subtitle: string;
  body: string;
  temperature_c: number | null;
  shelf_life_days: number | null;
  price_php: number | null;
  created_at: string;
  updated_at: string;
}

export interface Integrity {
  ok: boolean;
  problems: string[];
}

export interface DeckPayload {
  deck: Deck;
  slides: Slide[];
  integrity: Integrity;
}

export interface MutationPayload extends DeckPayload {
  trace: string[];
  focus_id: number | null;
}

export type Placement =
  | { kind: 'head' }
  | { kind: 'tail' }
  | { kind: 'after'; slide_id: number }
  | { kind: 'index'; index: number };

export interface SlideBody {
  layout: Layout;
  accent: Accent;
  title: string;
  subtitle: string;
  body: string;
  temperature_c: number | null;
  shelf_life_days: number | null;
  price_php: number | null;
}
