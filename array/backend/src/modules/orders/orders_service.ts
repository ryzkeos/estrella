import { query_all, query_one, run, with_transaction } from "../../infrastructure/database/database_connection";
import { bad_request, conflict, not_found } from "../../core/errors/application_error";
import { REFUND_HOURS, type PaymentMethod } from "../../shared/constants/user_roles";
import { ticket_code } from "../../shared/utils/slot_utils";
import { release_expired, type Viewer } from "../concerts/concerts_service";

const ORDER_SELECT = `
  SELECT o.id, o.order_no, o.status, o.total_cents, o.payment_method, o.expires_at, o.paid_at, o.refunded_at, o.created_at, o.user_id,
         c.id AS concert_id, c.title AS concert_title, c.artist, c.venue, c.city, c.starts_at, c.status AS concert_status, c.poster_updated_at AS poster_version,
         u.full_name AS buyer_name, u.email AS buyer_email,
         (SELECT COUNT(*) FROM tickets t WHERE t.order_id = o.id) AS ticket_count,
         (SELECT COUNT(*) FROM slots s WHERE s.order_id = o.id) AS slot_count
  FROM orders o JOIN concerts c ON c.id = o.concert_id JOIN users u ON u.id = o.user_id`;

function can_see(order: { user_id: number }, viewer: Viewer) {
  if (order.user_id !== viewer.id && viewer.role !== "admin") throw not_found("Order");
}

export function get_order(id: number, viewer: Viewer) {
  release_expired();
  const order = query_one<{ id: number; status: string; user_id: number }>(`${ORDER_SELECT} WHERE o.id = ?`, id);
  if (!order) throw not_found("Order");
  can_see(order, viewer);
  const items = order.status === "pending"
    ? query_all(`SELECT s.id AS slot_id, s.slot_index, s.label, se.name AS section_name, se.price_cents FROM slots s JOIN sections se ON se.id = s.section_id WHERE s.order_id = ? ORDER BY se.sort_order, s.slot_index`, id)
    : query_all(`SELECT t.id AS ticket_id, t.ticket_code, t.slot_id, t.slot_index, t.label, t.section_name, t.price_cents, t.status AS ticket_status, t.checked_in_at FROM tickets t WHERE t.order_id = ? ORDER BY t.id`, id);
  return { ...order, items };
}

export function list_orders(viewer: Viewer, filters: { scope_all: boolean; status: string | null; q: string | null; concert_id: number | null; limit: number; offset: number }) {
  release_expired();
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (!filters.scope_all || viewer.role !== "admin") { where.push("o.user_id = ?"); params.push(viewer.id); }
  if (filters.status) { where.push("o.status = ?"); params.push(filters.status); }
  if (filters.concert_id) { where.push("o.concert_id = ?"); params.push(filters.concert_id); }
  if (filters.q) { where.push("(o.order_no LIKE ? OR c.title LIKE ? OR u.full_name LIKE ? OR u.email LIKE ?)"); params.push(...Array(4).fill(`%${filters.q}%`)); }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = query_one<{ n: number }>(`SELECT COUNT(*) n FROM orders o JOIN concerts c ON c.id = o.concert_id JOIN users u ON u.id = o.user_id ${clause}`, ...params)?.n ?? 0;
  const items = query_all(`${ORDER_SELECT} ${clause} ORDER BY o.id DESC LIMIT ? OFFSET ?`, ...params, filters.limit, filters.offset);
  return { items, total };
}

export function pay_order(id: number, user_id: number, method: PaymentMethod) {
  release_expired();
  with_transaction(() => {
    const order = query_one<{ user_id: number; status: string; concert_id: number; expires_at: string }>("SELECT user_id, status, concert_id, expires_at FROM orders WHERE id = ?", id);
    if (!order || order.user_id !== user_id) throw not_found("Order");
    if (order.status === "expired") throw conflict("The reservation has expired. Choose your seats again", "hold_expired");
    if (order.status !== "pending") throw conflict("This order cannot be paid", "not_payable");
    const concert = query_one<{ status: string }>("SELECT status FROM concerts WHERE id = ?", order.concert_id);
    if (concert?.status !== "published") throw conflict("This concert is not on sale", "not_on_sale");
    const slots = query_all<{ id: number; section_id: number; slot_index: number; label: string; section_name: string; price_cents: number }>(
      "SELECT s.id, s.section_id, s.slot_index, s.label, se.name AS section_name, se.price_cents FROM slots s JOIN sections se ON se.id = s.section_id WHERE s.order_id = ? AND s.status = 'held'",
      id,
    );
    if (slots.length === 0) throw conflict("The reservation has expired. Choose your seats again", "hold_expired");
    const now = new Date().toISOString();
    for (const slot of slots) {
      let code = ticket_code();
      while (query_one("SELECT id FROM tickets WHERE ticket_code = ?", code)) code = ticket_code();
      run(
        "INSERT INTO tickets (ticket_code, order_id, concert_id, section_id, slot_id, slot_index, label, section_name, price_cents, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
        code, id, order.concert_id, slot.section_id, slot.id, slot.slot_index, slot.label, slot.section_name, slot.price_cents, now,
      );
      run("UPDATE slots SET status = 'taken', held_until = NULL WHERE id = ?", slot.id);
    }
    run("UPDATE orders SET status = 'paid', payment_method = ?, paid_at = ?, expires_at = NULL WHERE id = ?", method, now, id);
  });
}

export function cancel_pending(id: number, user_id: number) {
  with_transaction(() => {
    const order = query_one<{ user_id: number; status: string }>("SELECT user_id, status FROM orders WHERE id = ?", id);
    if (!order || order.user_id !== user_id) throw not_found("Order");
    if (order.status !== "pending") throw conflict("Only a reservation can be cancelled", "not_pending");
    run("UPDATE slots SET status = 'available', order_id = NULL, held_until = NULL WHERE order_id = ? AND status = 'held'", id);
    run("UPDATE orders SET status = 'cancelled', expires_at = NULL WHERE id = ?", id);
  });
}

function refund_in_transaction(id: number) {
  run("UPDATE tickets SET status = 'cancelled' WHERE order_id = ?", id);
  run("UPDATE slots SET status = 'available', order_id = NULL, held_until = NULL WHERE order_id = ?", id);
  run("UPDATE orders SET status = 'refunded', refunded_at = ? WHERE id = ?", new Date().toISOString(), id);
}

export function refund_order(id: number, viewer: Viewer) {
  with_transaction(() => {
    const order = query_one<{ user_id: number; status: string; starts_at: string }>("SELECT o.user_id, o.status, c.starts_at FROM orders o JOIN concerts c ON c.id = o.concert_id WHERE o.id = ?", id);
    if (!order) throw not_found("Order");
    can_see(order, viewer);
    if (order.status !== "paid") throw conflict("Only a paid order can be refunded", "not_paid");
    if (query_one("SELECT id FROM tickets WHERE order_id = ? AND status = 'used' LIMIT 1", id)) throw conflict("A ticket from this order was already used", "ticket_used");
    const hours = (new Date(order.starts_at).getTime() - Date.now()) / 3600000;
    if (viewer.role !== "admin" && hours < REFUND_HOURS) throw bad_request(`Refunds close ${REFUND_HOURS} hours before the concert`);
    refund_in_transaction(id);
  });
}

export function refund_concert_orders(concert_id: number): number {
  return with_transaction(() => {
    const ids = query_all<{ id: number }>("SELECT id FROM orders WHERE concert_id = ? AND status = 'paid'", concert_id);
    for (const { id } of ids) refund_in_transaction(id);
    run("UPDATE slots SET status = 'available', order_id = NULL, held_until = NULL WHERE status = 'held' AND section_id IN (SELECT id FROM sections WHERE concert_id = ?)", concert_id);
    run("UPDATE orders SET status = 'cancelled', expires_at = NULL WHERE concert_id = ? AND status = 'pending'", concert_id);
    return ids.length;
  });
}

export function insert_paid_order(user_id: number, concert_id: number, slot_ids: number[], method: PaymentMethod, paid_at: string): number {
  const slots = query_all<{ id: number; section_id: number; slot_index: number; label: string; section_name: string; price_cents: number }>(
    `SELECT s.id, s.section_id, s.slot_index, s.label, se.name AS section_name, se.price_cents FROM slots s JOIN sections se ON se.id = s.section_id WHERE s.id IN (${slot_ids.map(() => "?").join(",")})`,
    ...slot_ids,
  );
  const total = slots.reduce((sum, slot) => sum + slot.price_cents, 0);
  const id = run("INSERT INTO orders (user_id, concert_id, status, total_cents, payment_method, paid_at, created_at) VALUES (?,?,?,?,?,?,?)", user_id, concert_id, "paid", total, method, paid_at, paid_at).id;
  run("UPDATE orders SET order_no = ? WHERE id = ?", `ORD-${paid_at.slice(0, 10).replaceAll("-", "")}-${String(id).padStart(6, "0")}`, id);
  for (const slot of slots) {
    let code = ticket_code();
    while (query_one("SELECT id FROM tickets WHERE ticket_code = ?", code)) code = ticket_code();
    run("INSERT INTO tickets (ticket_code, order_id, concert_id, section_id, slot_id, slot_index, label, section_name, price_cents, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)", code, id, concert_id, slot.section_id, slot.id, slot.slot_index, slot.label, slot.section_name, slot.price_cents, paid_at);
    run("UPDATE slots SET status = 'taken', order_id = ? WHERE id = ?", id, slot.id);
  }
  return id;
}
