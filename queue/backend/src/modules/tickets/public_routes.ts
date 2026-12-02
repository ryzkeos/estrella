import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { AppError } from "../../core/errors/application_error.js";
import { db } from "../../infrastructure/database/database_client.js";
import type { ServiceRow } from "../../shared/types/rows.js";
import { id_param, parse_input, text_field } from "../../shared/utils/validation.js";
import { average_service_minutes, cancel_waiting, counter_load, eligible_counters, issue_ticket, ticket_by_token, ticket_view } from "./ticket_service.js";

const issue_schema = z.object({ service_id: id_param, customer_name: text_field("Your name", 2, 60) });
const token_schema = z.object({ token: z.string().min(4).max(20) });
const issued = new Map<string, { count: number; reset_at: number }>();

function limit_issue(key: string): void {
  const now = Date.now();
  const entry = issued.get(key);
  if (!entry || entry.reset_at <= now) {
    issued.set(key, { count: 1, reset_at: now + 10 * 60 * 1000 });
    return;
  }
  if (entry.count >= 12) throw new AppError(429, "too_many_tickets", "Too many numbers were requested from this device. Please ask a staff member.");
  entry.count += 1;
}

export async function public_routes(app: FastifyInstance): Promise<void> {
  app.get("/api/public/services", async () => {
    const rows = db.prepare("SELECT * FROM services WHERE active = 1 ORDER BY code").all() as ServiceRow[];
    return {
      services: rows.map((service) => {
        const counters = eligible_counters(service.id);
        const best = counters.map((counter) => ({ counter, load: counter_load(counter.id) })).sort((a, b) => a.load - b.load)[0];
        return {
          id: service.id,
          code: service.code,
          name: service.name,
          description: service.description,
          available: counters.length > 0,
          counters_open: counters.length,
          waiting: counters.reduce((sum, counter) => sum + counter_load(counter.id), 0),
          wait_minutes: best ? Math.max(Math.ceil(best.load * average_service_minutes(service, best.counter.id)), 1) : null,
        };
      }),
    };
  });

  app.post("/api/public/tickets", async (request, reply) => {
    limit_issue(request.ip);
    const input = parse_input(issue_schema, request.body);
    reply.code(201);
    return { ticket: issue_ticket({ service_id: input.service_id, customer_name: input.customer_name.trim(), source: "kiosk", issued_by: null }) };
  });

  app.get("/api/public/tickets/:token", async (request) => {
    const { token } = parse_input(token_schema, request.params);
    return { ticket: ticket_view(ticket_by_token(token)) };
  });

  app.post("/api/public/tickets/:token/cancel", async (request) => {
    const { token } = parse_input(token_schema, request.params);
    return { ticket: cancel_waiting(ticket_by_token(token), null) };
  });
}
