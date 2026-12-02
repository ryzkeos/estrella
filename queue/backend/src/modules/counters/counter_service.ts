import { conflict, invalid } from "../../core/errors/application_error.js";
import { db } from "../../infrastructure/database/database_client.js";
import type { CounterRow, ServiceRow, TicketRow } from "../../shared/types/rows.js";
import { log_activity } from "../../shared/utils/activity_log.js";
import { get_counter, get_ticket } from "../../shared/utils/lookups.js";
import { today_key } from "../../shared/utils/time_utils.js";
import { get_line, refresh_if_changed } from "../tickets/queue_registry.js";
import { serving_ticket, ticket_view } from "../tickets/ticket_service.js";

export function counter_services(counter_id: number) {
  return db
    .prepare("SELECT s.id, s.code, s.name FROM services s JOIN counter_services cs ON cs.service_id = s.id WHERE cs.counter_id = ? ORDER BY s.code")
    .all(counter_id) as { id: number; code: string; name: string }[];
}

export function counter_state(counter: CounterRow, include_names: boolean) {
  refresh_if_changed();
  const date = today_key();
  const teller = counter.teller_user_id
    ? (db.prepare("SELECT id, name FROM users WHERE id = ?").get(counter.teller_user_id) as { id: number; name: string } | undefined) ?? null
    : null;
  const serving = serving_ticket(counter.id);
  const waiting: TicketRow[] = get_line(counter.id).to_array().map((id) => get_ticket(id));
  const stats = db
    .prepare(
      `SELECT SUM(status = 'done') AS done_count, SUM(status = 'skipped') AS skipped_count,
              AVG(CASE WHEN status = 'done' THEN (julianday(completed_at) - julianday(called_at)) * 1440 END) AS avg_minutes
       FROM tickets WHERE counter_id = ? AND business_date = ?`,
    )
    .get(counter.id, date) as { done_count: number | null; skipped_count: number | null; avg_minutes: number | null };
  return {
    id: counter.id,
    number: counter.number,
    name: counter.name,
    status: counter.status,
    teller,
    services: counter_services(counter.id),
    now_serving: serving ? (include_names ? ticket_view(serving) : { number: serving.number, recall_count: serving.recall_count, called_at: serving.called_at }) : null,
    waiting_count: waiting.length,
    next: waiting[0]?.number ?? null,
    line: waiting.map((ticket) => (include_names ? ticket_view(ticket) : { number: ticket.number })),
    done_count: stats.done_count ?? 0,
    skipped_count: stats.skipped_count ?? 0,
    avg_service_minutes: stats.avg_minutes === null ? null : Math.round(stats.avg_minutes * 10) / 10,
  };
}

export function list_counters(include_names: boolean) {
  const rows = db.prepare("SELECT * FROM counters ORDER BY number").all() as CounterRow[];
  return rows.map((row) => counter_state(row, include_names));
}

export interface CounterInput {
  number: number;
  name: string;
  service_ids: number[];
  teller_user_id: number | null;
}

function validate_counter(input: CounterInput, counter_id: number): void {
  const taken = db.prepare("SELECT id FROM counters WHERE number = ? AND id != ?").get(input.number, counter_id);
  if (taken) throw invalid("Some fields need attention.", { number: "This counter number is already used." });
  if (input.teller_user_id !== null) {
    const teller = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'teller' AND active = 1").get(input.teller_user_id);
    if (!teller) throw invalid("Some fields need attention.", { teller_user_id: "Pick an active teller." });
    const busy = db.prepare("SELECT id FROM counters WHERE teller_user_id = ? AND id != ?").get(input.teller_user_id, counter_id);
    if (busy) throw invalid("Some fields need attention.", { teller_user_id: "This teller already has a counter." });
  }
  const marks = input.service_ids.map(() => "?").join(",");
  const found = input.service_ids.length ? (db.prepare(`SELECT COUNT(*) AS c FROM services WHERE id IN (${marks})`).get(...input.service_ids) as { c: number }).c : 0;
  if (found !== new Set(input.service_ids).size) throw invalid("Some fields need attention.", { service_ids: "Pick valid services." });
  if (input.service_ids.length === 0) throw invalid("Some fields need attention.", { service_ids: "Pick at least one service." });
}

export function create_counter(input: CounterInput, actor_id: number) {
  validate_counter(input, 0);
  const id = db.transaction(() => {
    const result = db
      .prepare("INSERT INTO counters (number, name, status, teller_user_id, created_at) VALUES (?, ?, 'closed', ?, ?)")
      .run(input.number, input.name, input.teller_user_id, new Date().toISOString());
    const counter_id = Number(result.lastInsertRowid);
    for (const service_id of new Set(input.service_ids)) db.prepare("INSERT INTO counter_services (counter_id, service_id) VALUES (?, ?)").run(counter_id, service_id);
    log_activity({ counter_id, actor_user_id: actor_id, action: "counter_created", detail: input.name });
    return counter_id;
  })();
  return counter_state(get_counter(id), true);
}

export function update_counter(counter_id: number, input: CounterInput, actor_id: number) {
  const counter = get_counter(counter_id);
  validate_counter(input, counter_id);
  const current = new Set(counter_services(counter_id).map((service) => service.id));
  const next = new Set(input.service_ids);
  const removed = [...current].filter((id) => !next.has(id));
  if (removed.length) {
    const marks = removed.map(() => "?").join(",");
    const stuck = db.prepare(`SELECT number FROM tickets WHERE counter_id = ? AND status IN ('waiting','serving') AND service_id IN (${marks}) LIMIT 1`).get(counter_id, ...removed) as { number: string } | undefined;
    if (stuck) throw conflict(`${stuck.number} is still in line for a service you removed. Serve or cancel it first.`);
  }
  db.transaction(() => {
    db.prepare("UPDATE counters SET number = ?, name = ?, teller_user_id = ? WHERE id = ?").run(input.number, input.name, input.teller_user_id, counter.id);
    db.prepare("DELETE FROM counter_services WHERE counter_id = ?").run(counter.id);
    for (const service_id of next) db.prepare("INSERT INTO counter_services (counter_id, service_id) VALUES (?, ?)").run(counter.id, service_id);
    log_activity({ counter_id: counter.id, actor_user_id: actor_id, action: "counter_updated" });
  })();
  return counter_state(get_counter(counter_id), true);
}

export function delete_counter(counter_id: number, actor_id: number) {
  const counter = get_counter(counter_id);
  const used = db.prepare("SELECT id FROM tickets WHERE counter_id = ? LIMIT 1").get(counter_id);
  if (used) throw conflict("This counter has ticket history. Close it instead of deleting it.");
  db.transaction(() => {
    db.prepare("DELETE FROM counter_services WHERE counter_id = ?").run(counter_id);
    db.prepare("DELETE FROM activity_log WHERE counter_id = ?").run(counter_id);
    db.prepare("DELETE FROM counters WHERE id = ?").run(counter_id);
    log_activity({ actor_user_id: actor_id, action: "counter_deleted", detail: counter.name });
  })();
  return { ok: true };
}

export function service_row(id: number) {
  return db.prepare("SELECT * FROM services WHERE id = ?").get(id) as ServiceRow | undefined;
}
