import { not_found } from "../../core/errors/application_error.js";
import { db } from "../../infrastructure/database/database_client.js";
import type { CounterRow, ServiceRow, TicketRow } from "../types/rows.js";

export function get_service(id: number): ServiceRow {
  const row = db.prepare("SELECT * FROM services WHERE id = ?").get(id) as ServiceRow | undefined;
  if (!row) throw not_found("Service not found.");
  return row;
}

export function get_counter(id: number): CounterRow {
  const row = db.prepare("SELECT * FROM counters WHERE id = ?").get(id) as CounterRow | undefined;
  if (!row) throw not_found("Counter not found.");
  return row;
}

export function get_ticket(id: number): TicketRow {
  const row = db.prepare("SELECT * FROM tickets WHERE id = ?").get(id) as TicketRow | undefined;
  if (!row) throw not_found("Ticket not found.");
  return row;
}
