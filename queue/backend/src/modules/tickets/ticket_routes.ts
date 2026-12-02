import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { require_user } from "../../core/middleware/authentication.js";
import { db } from "../../infrastructure/database/database_client.js";
import { TICKET_STATUSES } from "../../shared/constants/domain.js";
import { get_ticket } from "../../shared/utils/lookups.js";
import { id_param, parse_input } from "../../shared/utils/validation.js";
import { cancel_waiting, ticket_view } from "./ticket_service.js";
import type { TicketRow } from "../../shared/types/rows.js";

const params_schema = z.object({ id: id_param });
const search_schema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  status: z.enum(TICKET_STATUSES).optional(),
  service_id: id_param.optional(),
  counter_id: id_param.optional(),
  q: z.string().trim().max(60).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export async function ticket_routes(app: FastifyInstance): Promise<void> {
  app.get("/api/tickets", async (request) => {
    require_user(request, "admin");
    const filters = parse_input(search_schema, request.query);
    const where: string[] = [];
    const params: (string | number)[] = [];
    if (filters.date) {
      where.push("t.business_date = ?");
      params.push(filters.date);
    }
    if (filters.status) {
      where.push("t.status = ?");
      params.push(filters.status);
    }
    if (filters.service_id) {
      where.push("t.service_id = ?");
      params.push(filters.service_id);
    }
    if (filters.counter_id) {
      where.push("t.counter_id = ?");
      params.push(filters.counter_id);
    }
    if (filters.q) {
      where.push("(t.number LIKE ? OR t.customer_name LIKE ?)");
      params.push(`%${filters.q}%`, `%${filters.q}%`);
    }
    const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const total = (db.prepare(`SELECT COUNT(*) AS c FROM tickets t ${clause}`).get(...params) as { c: number }).c;
    const rows = db.prepare(`SELECT t.* FROM tickets t ${clause} ORDER BY t.id DESC LIMIT ? OFFSET ?`).all(...params, filters.limit, filters.offset) as TicketRow[];
    return { total, tickets: rows.map(ticket_view) };
  });

  app.post("/api/tickets/:id/cancel", async (request) => {
    const user = require_user(request, "admin", "teller");
    const { id } = parse_input(params_schema, request.params);
    return { ticket: cancel_waiting(get_ticket(id), user) };
  });
}
