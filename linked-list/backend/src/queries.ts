import { db } from './database.js';
import type { Deck, DeckSummary, Role, Slide, SlideInput, User } from './types.js';

const now = () => new Date().toISOString();

export function find_user_by_id(id: number): User | undefined {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as User | undefined;
}

export function find_user_by_email(email: string): User | undefined {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email) as unknown as User | undefined;
}

export function insert_user(email: string, name: string, password_hash: string, role: Role = 'viewer'): User {
  const result = db
    .prepare('INSERT INTO users (email, name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(email, name, role, password_hash, now());
  return find_user_by_id(Number(result.lastInsertRowid))!;
}

export function set_user_role(id: number, role: Role): void {
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
}

export function count_users(): number {
  return (db.prepare('SELECT COUNT(*) AS total FROM users').get() as { total: number }).total;
}

export function list_deck_summaries(): DeckSummary[] {
  return db
    .prepare(
      `SELECT decks.*, COALESCE(head.title, '') AS head_title
       FROM decks LEFT JOIN slides AS head ON head.id = decks.head_id
       ORDER BY decks.updated_at DESC, decks.id DESC`,
    )
    .all() as unknown as DeckSummary[];
}

export function count_decks(): number {
  return (db.prepare('SELECT COUNT(*) AS total FROM decks').get() as { total: number }).total;
}

export function find_deck(id: number): Deck | undefined {
  return db.prepare('SELECT * FROM decks WHERE id = ?').get(id) as unknown as Deck | undefined;
}

export function insert_deck(title: string, subtitle: string, category: string): Deck {
  const stamp = now();
  const result = db
    .prepare('INSERT INTO decks (title, subtitle, category, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
    .run(title, subtitle, category, stamp, stamp);
  return find_deck(Number(result.lastInsertRowid))!;
}

export function update_deck_info(id: number, title: string, subtitle: string, category: string): void {
  db.prepare('UPDATE decks SET title = ?, subtitle = ?, category = ?, updated_at = ? WHERE id = ?').run(
    title,
    subtitle,
    category,
    now(),
    id,
  );
}

export function delete_deck(id: number): void {
  db.prepare('DELETE FROM decks WHERE id = ?').run(id);
}

export function set_head(deck_id: number, head_id: number | null): void {
  db.prepare('UPDATE decks SET head_id = ?, updated_at = ? WHERE id = ?').run(head_id, now(), deck_id);
}

export function set_length(deck_id: number, length: number): void {
  db.prepare('UPDATE decks SET length = ?, updated_at = ? WHERE id = ?').run(length, now(), deck_id);
}

export function find_slide(id: number): Slide | undefined {
  return db.prepare('SELECT * FROM slides WHERE id = ?').get(id) as unknown as Slide | undefined;
}

export function list_deck_slide_rows(deck_id: number): Slide[] {
  return db.prepare('SELECT * FROM slides WHERE deck_id = ? ORDER BY id').all(deck_id) as unknown as Slide[];
}

export function insert_slide_row(deck_id: number, input: SlideInput): Slide {
  const stamp = now();
  const result = db
    .prepare(
      `INSERT INTO slides (deck_id, next_id, layout, title, subtitle, body, temperature_c, shelf_life_days, price_php, accent, created_at, updated_at)
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      deck_id,
      input.layout,
      input.title,
      input.subtitle,
      input.body,
      input.temperature_c,
      input.shelf_life_days,
      input.price_php,
      input.accent,
      stamp,
      stamp,
    );
  return find_slide(Number(result.lastInsertRowid))!;
}

export function update_slide_row(id: number, input: SlideInput): void {
  db.prepare(
    `UPDATE slides SET layout = ?, title = ?, subtitle = ?, body = ?, temperature_c = ?, shelf_life_days = ?, price_php = ?, accent = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
    input.layout,
    input.title,
    input.subtitle,
    input.body,
    input.temperature_c,
    input.shelf_life_days,
    input.price_php,
    input.accent,
    now(),
    id,
  );
}

export function set_next(id: number, next_id: number | null): void {
  db.prepare('UPDATE slides SET next_id = ? WHERE id = ?').run(next_id, id);
}

export function delete_slide_row(id: number): void {
  db.prepare('DELETE FROM slides WHERE id = ?').run(id);
}
