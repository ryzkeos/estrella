import { query_all, query_one, run, with_transaction } from "../../infrastructure/database/database_connection";
import { bad_request, conflict, not_found } from "../../core/errors/application_error";
import { HOLD_MINUTES, MAX_SECTION_SLOTS, type ConcertStatus, type SlotStatus } from "../../shared/constants/user_roles";
import { dated_number, slot_index, slot_label } from "../../shared/utils/slot_utils";

export interface Viewer { id: number; role: string }

export interface ConcertInput {
  title: string; artist: string; genre: string; venue: string; city: string;
  description: string | null; starts_at: string; status?: ConcertStatus; max_per_order?: number;
}

export interface SectionInput { name: string; rows: number; cols: number; price_cents: number }

export interface HoldPicks { slot_ids?: number[]; section_id?: number; indexes?: number[]; first_free?: number }

const CONCERT_COLUMNS = `c.id, c.title, c.artist, c.genre, c.venue, c.city, c.description, c.starts_at, c.status, c.max_per_order,
  c.poster_updated_at AS poster_version,
  (SELECT COALESCE(MIN(price_cents), 0) FROM sections WHERE concert_id = c.id) AS min_price_cents,
  (SELECT COALESCE(MAX(price_cents), 0) FROM sections WHERE concert_id = c.id) AS max_price_cents,
  (SELECT COUNT(*) FROM slots sl JOIN sections se ON se.id = sl.section_id WHERE se.concert_id = c.id) AS capacity,
  (SELECT COUNT(*) FROM slots sl JOIN sections se ON se.id = sl.section_id WHERE se.concert_id = c.id AND sl.status = 'available') AS available,
  (SELECT COUNT(*) FROM slots sl JOIN sections se ON se.id = sl.section_id WHERE se.concert_id = c.id AND sl.status = 'taken') AS taken,
  (SELECT COUNT(*) FROM slots sl JOIN sections se ON se.id = sl.section_id WHERE se.concert_id = c.id AND sl.status = 'held') AS held,
  (SELECT COUNT(*) FROM slots sl JOIN sections se ON se.id = sl.section_id WHERE se.concert_id = c.id AND sl.status = 'blocked') AS blocked`;

export function release_expired(): void {
  const now = new Date().toISOString();
  run("UPDATE orders SET status = 'expired' WHERE status = 'pending' AND expires_at < ?", now);
  run("UPDATE slots SET status = 'available', order_id = NULL, held_until = NULL WHERE status = 'held' AND held_until < ?", now);
}

export function list_concerts(filters: { q: string | null; genre: string | null; when: string; scope_all: boolean; limit: number; offset: number }) {
  release_expired();
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (!filters.scope_all) where.push("c.status IN ('published','cancelled')");
  const now = new Date().toISOString();
  if (filters.when === "upcoming") { where.push("c.starts_at >= ?"); params.push(now); }
  if (filters.when === "past") { where.push("c.starts_at < ?"); params.push(now); }
  if (filters.genre) { where.push("c.genre = ?"); params.push(filters.genre); }
  if (filters.q) {
    where.push("(c.title LIKE ? OR c.artist LIKE ? OR c.venue LIKE ? OR c.city LIKE ?)");
    params.push(...Array(4).fill(`%${filters.q}%`));
  }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = query_one<{ n: number }>(`SELECT COUNT(*) n FROM concerts c ${clause}`, ...params)?.n ?? 0;
  const items = query_all(`SELECT ${CONCERT_COLUMNS} FROM concerts c ${clause} ORDER BY ${filters.when === "past" ? "c.starts_at DESC" : "c.starts_at ASC"} LIMIT ? OFFSET ?`, ...params, filters.limit, filters.offset);
  return { items, total };
}

export function list_genres(scope_all: boolean): string[] {
  return query_all<{ genre: string }>(`SELECT DISTINCT genre FROM concerts ${scope_all ? "" : "WHERE status IN ('published','cancelled')"} ORDER BY genre`).map((row) => row.genre);
}

function visible_or_throw(concert: { status: string } | undefined, viewer: Viewer | undefined) {
  if (!concert) throw not_found("Concert");
  if (concert.status === "draft" && viewer?.role !== "admin") throw not_found("Concert");
  return concert;
}

export function concert_detail(id: number, viewer: Viewer | undefined) {
  release_expired();
  const concert = visible_or_throw(query_one<{ status: string }>(`SELECT ${CONCERT_COLUMNS} FROM concerts c WHERE c.id = ?`, id), viewer);
  const sections = query_all(
    `SELECT se.id, se.name, se.rows, se.cols, se.price_cents, se.sort_order, se.rows * se.cols AS capacity,
       COALESCE(SUM(sl.status = 'available'), 0) AS available, COALESCE(SUM(sl.status = 'taken'), 0) AS taken,
       COALESCE(SUM(sl.status = 'held'), 0) AS held, COALESCE(SUM(sl.status = 'blocked'), 0) AS blocked,
       (SELECT MIN(slot_index) FROM slots WHERE section_id = se.id AND status = 'available') AS first_free_index
     FROM sections se LEFT JOIN slots sl ON sl.section_id = se.id WHERE se.concert_id = ? GROUP BY se.id ORDER BY se.sort_order, se.id`,
    id,
  );
  return { ...concert, sections };
}

export function concert_board(id: number, viewer: Viewer | undefined) {
  release_expired();
  visible_or_throw(query_one<{ status: string }>("SELECT status FROM concerts WHERE id = ?", id), viewer);
  const mine = new Set(
    viewer ? query_all<{ id: number }>("SELECT id FROM orders WHERE user_id = ? AND concert_id = ? AND status IN ('pending','paid')", viewer.id, id).map((row) => row.id) : [],
  );
  const sections = query_all<{ id: number; name: string; rows: number; cols: number; price_cents: number }>("SELECT id, name, rows, cols, price_cents FROM sections WHERE concert_id = ? ORDER BY sort_order, id", id);
  const slots = query_all<{ id: number; section_id: number; slot_index: number; row_no: number; col_no: number; label: string; status: SlotStatus; order_id: number | null; blocked_reason: string | null }>(
    `SELECT sl.id, sl.section_id, sl.slot_index, sl.row_no, sl.col_no, sl.label, sl.status, sl.order_id, sl.blocked_reason
     FROM slots sl JOIN sections se ON se.id = sl.section_id WHERE se.concert_id = ? ORDER BY sl.section_id, sl.slot_index`,
    id,
  );
  const by_section = new Map<number, unknown[]>();
  for (const slot of slots) {
    const list = by_section.get(slot.section_id) ?? [];
    list.push({ id: slot.id, index: slot.slot_index, row: slot.row_no, col: slot.col_no, label: slot.label, status: slot.status, mine: slot.order_id !== null && mine.has(slot.order_id), reason: slot.blocked_reason });
    by_section.set(slot.section_id, list);
  }
  return { sections: sections.map((section) => ({ ...section, slots: by_section.get(section.id) ?? [] })) };
}

export function create_concert(input: ConcertInput, user_id: number): number {
  return run(
    "INSERT INTO concerts (title, artist, genre, venue, city, description, starts_at, status, max_per_order, created_by) VALUES (?,?,?,?,?,?,?,?,?,?)",
    input.title, input.artist, input.genre, input.venue, input.city, input.description, input.starts_at, input.status ?? "draft", input.max_per_order ?? 6, user_id,
  ).id;
}

export function update_concert(id: number, input: Partial<ConcertInput>) {
  if (!query_one("SELECT id FROM concerts WHERE id = ?", id)) throw not_found("Concert");
  const sets: string[] = [];
  const values: (string | number | null)[] = [];
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    sets.push(`${key} = ?`);
    values.push(value as string | number | null);
  }
  if (sets.length) run(`UPDATE concerts SET ${sets.join(", ")}, updated_at = ? WHERE id = ?`, ...values, new Date().toISOString(), id);
}

function insert_slots(section_id: number, rows: number, cols: number) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      run("INSERT INTO slots (section_id, slot_index, row_no, col_no, label) VALUES (?,?,?,?,?)", section_id, slot_index(r, cols, c), r, c, slot_label(r, c));
    }
  }
}

export function add_section(concert_id: number, input: SectionInput): number {
  if (!query_one("SELECT id FROM concerts WHERE id = ?", concert_id)) throw not_found("Concert");
  if (input.rows * input.cols > MAX_SECTION_SLOTS) throw bad_request(`A section can hold at most ${MAX_SECTION_SLOTS} seats`, { rows: `Rows times columns must be ${MAX_SECTION_SLOTS} or less` });
  return with_transaction(() => {
    const order = query_one<{ n: number }>("SELECT COUNT(*) n FROM sections WHERE concert_id = ?", concert_id)?.n ?? 0;
    const id = run("INSERT INTO sections (concert_id, name, rows, cols, price_cents, sort_order) VALUES (?,?,?,?,?,?)", concert_id, input.name, input.rows, input.cols, input.price_cents, order).id;
    insert_slots(id, input.rows, input.cols);
    return id;
  });
}

export function update_section(section_id: number, input: Partial<SectionInput>) {
  const current = query_one<{ concert_id: number; rows: number; cols: number }>("SELECT concert_id, rows, cols FROM sections WHERE id = ?", section_id);
  if (!current) throw not_found("Section");
  const rows = input.rows ?? current.rows;
  const cols = input.cols ?? current.cols;
  const resized = rows !== current.rows || cols !== current.cols;
  if (resized) {
    if (rows * cols > MAX_SECTION_SLOTS) throw bad_request(`A section can hold at most ${MAX_SECTION_SLOTS} seats`, { rows: `Rows times columns must be ${MAX_SECTION_SLOTS} or less` });
    if (query_one("SELECT id FROM tickets WHERE section_id = ? LIMIT 1", section_id) || query_one("SELECT id FROM slots WHERE section_id = ? AND status = 'held' LIMIT 1", section_id)) {
      throw conflict("This section has tickets or holds, so its size cannot change", "section_in_use");
    }
  }
  with_transaction(() => {
    if (input.name !== undefined) run("UPDATE sections SET name = ? WHERE id = ?", input.name, section_id);
    if (input.price_cents !== undefined) run("UPDATE sections SET price_cents = ? WHERE id = ?", input.price_cents, section_id);
    if (resized) {
      run("DELETE FROM slots WHERE section_id = ?", section_id);
      run("UPDATE sections SET rows = ?, cols = ? WHERE id = ?", rows, cols, section_id);
      insert_slots(section_id, rows, cols);
    }
  });
}

export function delete_section(section_id: number) {
  if (!query_one("SELECT id FROM sections WHERE id = ?", section_id)) throw not_found("Section");
  if (query_one("SELECT id FROM tickets WHERE section_id = ? LIMIT 1", section_id) || query_one("SELECT id FROM slots WHERE section_id = ? AND status IN ('held','taken') LIMIT 1", section_id)) {
    throw conflict("This section has tickets or holds and cannot be deleted", "section_in_use");
  }
  with_transaction(() => {
    run("DELETE FROM slots WHERE section_id = ?", section_id);
    run("DELETE FROM sections WHERE id = ?", section_id);
  });
}

export function set_slot_status(slot_id: number, status: "available" | "blocked", reason: string | null) {
  const slot = query_one<{ status: SlotStatus }>("SELECT status FROM slots WHERE id = ?", slot_id);
  if (!slot) throw not_found("Seat");
  if (slot.status === "taken" || slot.status === "held") throw conflict("A sold or reserved seat cannot be changed", "slot_in_use");
  run("UPDATE slots SET status = ?, blocked_reason = ? WHERE id = ?", status, status === "blocked" ? reason : null, slot_id);
}

interface SlotRow { id: number; section_id: number; slot_index: number; label: string; status: SlotStatus; price_cents: number; rows: number; cols: number }

function resolve_slots(concert_id: number, picks: HoldPicks): SlotRow[] {
  const base = `SELECT sl.id, sl.section_id, sl.slot_index, sl.label, sl.status, se.price_cents, se.rows, se.cols
                FROM slots sl JOIN sections se ON se.id = sl.section_id WHERE se.concert_id = ?`;
  if (picks.slot_ids?.length) {
    const ids = [...new Set(picks.slot_ids)];
    const rows = query_all<SlotRow>(`${base} AND sl.id IN (${ids.map(() => "?").join(",")})`, concert_id, ...ids);
    if (rows.length !== ids.length) throw bad_request("One of the seats does not belong to this concert", { slot_ids: "Choose seats from this concert" });
    return rows;
  }
  if (picks.section_id === undefined) throw bad_request("Choose the seats to reserve", { slot_ids: "Choose at least one seat" });
  const section = query_one<{ rows: number; cols: number; name: string }>("SELECT rows, cols, name FROM sections WHERE id = ? AND concert_id = ?", picks.section_id, concert_id);
  if (!section) throw not_found("Section");
  if (picks.indexes?.length) {
    const capacity = section.rows * section.cols;
    for (const index of picks.indexes) {
      if (!Number.isInteger(index) || index < 0 || index >= capacity) {
        throw bad_request(`Index ${index} is out of bounds. ${section.name} uses indexes 0 to ${capacity - 1}`, { index: `Use an index from 0 to ${capacity - 1}` });
      }
    }
    const unique = [...new Set(picks.indexes)];
    return query_all<SlotRow>(`${base} AND sl.section_id = ? AND sl.slot_index IN (${unique.map(() => "?").join(",")}) ORDER BY sl.slot_index`, concert_id, picks.section_id, ...unique);
  }
  const count = picks.first_free ?? 1;
  const rows = query_all<SlotRow>(`${base} AND sl.section_id = ? AND sl.status = 'available' ORDER BY sl.slot_index LIMIT ?`, concert_id, picks.section_id, count);
  if (rows.length < count) throw conflict(rows.length ? `Only ${rows.length} free seats are left in ${section.name}` : `${section.name} is full`, "not_enough_slots");
  return rows;
}

export function hold_slots(user_id: number, concert_id: number, picks: HoldPicks, ip_write: (order_id: number, slots: number) => void): number {
  release_expired();
  const concert = query_one<{ status: string; starts_at: string; max_per_order: number }>("SELECT status, starts_at, max_per_order FROM concerts WHERE id = ?", concert_id);
  if (!concert || concert.status === "draft") throw not_found("Concert");
  if (concert.status !== "published") throw conflict("This concert is not on sale", "not_on_sale");
  if (new Date(concert.starts_at).getTime() <= Date.now()) throw conflict("This concert has already started", "concert_started");
  const order_id = with_transaction(() => {
    if (query_one("SELECT id FROM orders WHERE user_id = ? AND concert_id = ? AND status = 'pending'", user_id, concert_id)) {
      throw conflict("You already have a reservation for this concert. Pay for it or cancel it first", "pending_exists");
    }
    const slots = resolve_slots(concert_id, picks);
    if (slots.length === 0) throw bad_request("Choose at least one seat", { slot_ids: "Choose at least one seat" });
    if (slots.length > concert.max_per_order) throw bad_request(`You can take at most ${concert.max_per_order} seats per order`, { slot_ids: `Choose up to ${concert.max_per_order} seats` });
    const unavailable = slots.filter((slot) => slot.status !== "available");
    if (unavailable.length) throw conflict(`Seat ${unavailable.map((slot) => slot.label).join(", ")} is no longer available`, "slot_unavailable");
    const now = new Date();
    const expires = new Date(now.getTime() + HOLD_MINUTES * 60000).toISOString();
    const total = slots.reduce((sum, slot) => sum + slot.price_cents, 0);
    const id = run("INSERT INTO orders (user_id, concert_id, status, total_cents, expires_at, created_at) VALUES (?,?,?,?,?,?)", user_id, concert_id, "pending", total, expires, now.toISOString()).id;
    run("UPDATE orders SET order_no = ? WHERE id = ?", dated_number("ORD", now.toISOString(), id), id);
    for (const slot of slots) run("UPDATE slots SET status = 'held', order_id = ?, held_until = ? WHERE id = ?", id, expires, slot.id);
    ip_write(id, slots.length);
    return id;
  });
  return order_id;
}
