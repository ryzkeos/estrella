import { randomBytes } from "node:crypto";
import { conflict, forbidden, invalid, not_found } from "../../core/errors/application_error.js";
import { db } from "../../infrastructure/database/database_client.js";
import { DEFAULT_SERVICE_MINUTES, TICKET_TOKEN_ALPHABET } from "../../shared/constants/domain.js";
import type { CounterRow, ServiceRow, SessionUser, TicketRow } from "../../shared/types/rows.js";
import { log_activity } from "../../shared/utils/activity_log.js";
import { get_counter, get_service, get_ticket } from "../../shared/utils/lookups.js";
import { now_iso, pad_number, today_key } from "../../shared/utils/time_utils.js";
import { get_line, refresh_if_changed } from "./queue_registry.js";

function make_token(): string {
  const bytes = randomBytes(8);
  return Array.from(bytes, (byte) => TICKET_TOKEN_ALPHABET[byte % TICKET_TOKEN_ALPHABET.length]).join("");
}

export function serving_ticket(counter_id: number): TicketRow | undefined {
  return db.prepare("SELECT * FROM tickets WHERE counter_id = ? AND status = 'serving'").get(counter_id) as TicketRow | undefined;
}

export function counter_load(counter_id: number): number {
  return get_line(counter_id).size() + (serving_ticket(counter_id) ? 1 : 0);
}

export function eligible_counters(service_id: number, exclude_counter_id = 0): CounterRow[] {
  return db
    .prepare(
      `SELECT c.* FROM counters c JOIN counter_services cs ON cs.counter_id = c.id
       WHERE cs.service_id = ? AND c.status = 'open' AND c.id != ? ORDER BY c.number`,
    )
    .all(service_id, exclude_counter_id) as CounterRow[];
}

export function least_busy(counters: CounterRow[], extra_load: Map<number, number> = new Map()): CounterRow | null {
  let best: CounterRow | null = null;
  let best_load = Number.POSITIVE_INFINITY;
  for (const counter of counters) {
    const load = counter_load(counter.id) + (extra_load.get(counter.id) ?? 0);
    if (load < best_load) {
      best = counter;
      best_load = load;
    }
  }
  return best;
}

export function average_service_minutes(service: ServiceRow, counter_id: number | null): number {
  const params: (number | null)[] = [service.id];
  let extra = "";
  if (counter_id) {
    extra = " AND counter_id = ?";
    params.push(counter_id);
  }
  const row = db
    .prepare(
      `SELECT AVG((julianday(completed_at) - julianday(called_at)) * 1440) AS minutes FROM (
         SELECT completed_at, called_at FROM tickets
         WHERE service_id = ? AND status = 'done' AND called_at IS NOT NULL AND completed_at IS NOT NULL${extra}
         ORDER BY id DESC LIMIT 20)`,
    )
    .get(...params) as { minutes: number | null };
  if (row.minutes === null || row.minutes < 0.3) return service.avg_minutes || DEFAULT_SERVICE_MINUTES;
  return Math.min(row.minutes, 60);
}

export function ticket_view(ticket: TicketRow) {
  const service = get_service(ticket.service_id);
  const counter = ticket.counter_id ? (db.prepare("SELECT * FROM counters WHERE id = ?").get(ticket.counter_id) as CounterRow | undefined) : undefined;
  let ahead = 0;
  let wait_minutes: number | null = null;
  if (ticket.status === "waiting" && counter) {
    ahead = Math.max(get_line(counter.id).index_of((id) => id === ticket.id), 0);
    const busy = serving_ticket(counter.id) ? 1 : 0;
    wait_minutes = Math.max(Math.ceil((ahead + busy) * average_service_minutes(service, counter.id)), 1);
  }
  return {
    id: ticket.id,
    number: ticket.number,
    token: ticket.token,
    customer_name: ticket.customer_name,
    status: ticket.status,
    source: ticket.source,
    business_date: ticket.business_date,
    issued_at: ticket.issued_at,
    called_at: ticket.called_at,
    completed_at: ticket.completed_at,
    recall_count: ticket.recall_count,
    service: { id: service.id, code: service.code, name: service.name },
    counter: counter ? { id: counter.id, number: counter.number, name: counter.name, status: counter.status } : null,
    ahead,
    is_next: ticket.status === "waiting" && ahead === 0,
    wait_minutes,
  };
}

export function issue_ticket(input: { service_id: number; customer_name: string; source: "kiosk" | "staff"; issued_by: SessionUser | null }) {
  refresh_if_changed();
  const service = get_service(input.service_id);
  if (!service.active) throw conflict(`${service.name} is not available.`);
  const counter = least_busy(eligible_counters(service.id));
  if (!counter) throw conflict(`No counter is open for ${service.name} right now. Please ask a staff member.`);
  const business_date = today_key();
  const run = db.transaction(() => {
    const next = db.prepare("SELECT COALESCE(MAX(seq), 0) + 1 AS value FROM tickets WHERE business_date = ? AND service_id = ?").get(business_date, service.id) as { value: number };
    const number = `${service.code}-${pad_number(next.value, 3)}`;
    const result = db
      .prepare(
        `INSERT INTO tickets (business_date, service_id, seq, number, token, customer_name, status, counter_id, source, issued_by_user_id, issued_at)
         VALUES (?, ?, ?, ?, ?, ?, 'waiting', ?, ?, ?, ?)`,
      )
      .run(business_date, service.id, next.value, number, make_token(), input.customer_name, counter.id, input.source, input.issued_by?.id ?? null, now_iso());
    const id = Number(result.lastInsertRowid);
    log_activity({ ticket_id: id, counter_id: counter.id, actor_user_id: input.issued_by?.id ?? null, action: "ticket_issued", detail: `${number} for ${service.name}` });
    return id;
  });
  const id = run();
  get_line(counter.id).enqueue(id);
  return ticket_view(get_ticket(id));
}

export function ticket_by_token(token: string): TicketRow {
  const row = db.prepare("SELECT * FROM tickets WHERE token = ?").get(token) as TicketRow | undefined;
  if (!row) throw not_found("This ticket was not found.");
  return row;
}

export function assert_counter_access(user: SessionUser, counter: CounterRow): void {
  if (user.role === "admin") return;
  if (user.role === "teller" && counter.teller_user_id === user.id) return;
  throw forbidden("This counter is not assigned to you.");
}

export function serve_next(counter_id: number, user: SessionUser) {
  refresh_if_changed();
  const counter = get_counter(counter_id);
  assert_counter_access(user, counter);
  if (counter.status !== "open") throw conflict("Open the counter before serving customers.");
  if (serving_ticket(counter_id)) throw conflict("Finish the current customer first.");
  const line = get_line(counter_id);
  const next_id = line.dequeue();
  if (next_id === undefined) throw conflict("Nobody is waiting at this counter.");
  db.transaction(() => {
    db.prepare("UPDATE tickets SET status = 'serving', called_at = ?, served_by_user_id = ? WHERE id = ?").run(now_iso(), user.id, next_id);
    log_activity({ ticket_id: next_id, counter_id, actor_user_id: user.id, action: "ticket_called" });
  })();
  return ticket_view(get_ticket(next_id));
}

export function recall(counter_id: number, user: SessionUser) {
  const counter = get_counter(counter_id);
  assert_counter_access(user, counter);
  const ticket = serving_ticket(counter_id);
  if (!ticket) throw conflict("Nobody is being served at this counter.");
  db.prepare("UPDATE tickets SET recall_count = recall_count + 1 WHERE id = ?").run(ticket.id);
  log_activity({ ticket_id: ticket.id, counter_id, actor_user_id: user.id, action: "ticket_recalled" });
  return ticket_view(get_ticket(ticket.id));
}

function close_serving(counter_id: number, user: SessionUser, status: "done" | "skipped") {
  const counter = get_counter(counter_id);
  assert_counter_access(user, counter);
  const ticket = serving_ticket(counter_id);
  if (!ticket) throw conflict("Nobody is being served at this counter.");
  db.transaction(() => {
    db.prepare("UPDATE tickets SET status = ?, completed_at = ? WHERE id = ?").run(status, now_iso(), ticket.id);
    log_activity({ ticket_id: ticket.id, counter_id, actor_user_id: user.id, action: status === "done" ? "ticket_done" : "ticket_skipped" });
  })();
  return ticket_view(get_ticket(ticket.id));
}

export const complete_serving = (counter_id: number, user: SessionUser) => close_serving(counter_id, user, "done");
export const skip_serving = (counter_id: number, user: SessionUser) => close_serving(counter_id, user, "skipped");

export function cancel_waiting(ticket: TicketRow, actor: SessionUser | null) {
  refresh_if_changed();
  if (ticket.status !== "waiting") throw conflict("Only a waiting ticket can be cancelled.");
  if (ticket.counter_id) get_line(ticket.counter_id).remove((id) => id === ticket.id);
  db.transaction(() => {
    db.prepare("UPDATE tickets SET status = 'cancelled', completed_at = ? WHERE id = ?").run(now_iso(), ticket.id);
    log_activity({ ticket_id: ticket.id, counter_id: ticket.counter_id, actor_user_id: actor?.id ?? null, action: "ticket_cancelled" });
  })();
  return ticket_view(get_ticket(ticket.id));
}

export function set_counter_status(counter_id: number, status: "open" | "break" | "closed", user: SessionUser) {
  refresh_if_changed();
  const counter = get_counter(counter_id);
  assert_counter_access(user, counter);
  if (counter.status === status) return counter;
  if (status !== "open") {
    if (serving_ticket(counter_id)) throw conflict("Finish the current customer first.");
    const line = get_line(counter_id);
    const waiting = line.to_array().map((id) => get_ticket(id));
    const extra = new Map<number, number>();
    const plan: { ticket: TicketRow; target: CounterRow }[] = [];
    for (const ticket of waiting) {
      const target = least_busy(eligible_counters(ticket.service_id, counter_id), extra);
      if (!target) {
        const service = get_service(ticket.service_id);
        throw conflict(`${ticket.number} waits for ${service.name} and no other counter is open for it. Serve the line or keep this counter open.`);
      }
      extra.set(target.id, (extra.get(target.id) ?? 0) + 1);
      plan.push({ ticket, target });
    }
    db.transaction(() => {
      for (const item of plan) {
        db.prepare("UPDATE tickets SET counter_id = ? WHERE id = ?").run(item.target.id, item.ticket.id);
        log_activity({ ticket_id: item.ticket.id, counter_id: item.target.id, actor_user_id: user.id, action: "ticket_moved", detail: `from counter ${counter.number}` });
      }
      db.prepare("UPDATE counters SET status = ? WHERE id = ?").run(status, counter_id);
      log_activity({ counter_id, actor_user_id: user.id, action: `counter_${status}` });
    })();
    for (const item of plan) {
      line.remove((id) => id === item.ticket.id);
      get_line(item.target.id).enqueue(item.ticket.id);
    }
  } else {
    db.prepare("UPDATE counters SET status = 'open' WHERE id = ?").run(counter_id);
    log_activity({ counter_id, actor_user_id: user.id, action: "counter_open" });
  }
  return get_counter(counter_id);
}

export function walk_in_input_check(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length < 2) throw invalid("Some fields need attention.", { customer_name: "Enter the customer name." });
  return trimmed;
}
