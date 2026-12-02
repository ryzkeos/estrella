import type { FastifyInstance } from "fastify";
import { db } from "../../infrastructure/database/database_client.js";
import { today_key } from "../../shared/utils/time_utils.js";
import { list_counters } from "../counters/counter_service.js";
import { require_user } from "../../core/middleware/authentication.js";

export async function display_routes(app: FastifyInstance): Promise<void> {
  app.get("/api/display", async () => {
    const date = today_key();
    const counters = list_counters(false).map((counter) => ({
      id: counter.id,
      number: counter.number,
      name: counter.name,
      status: counter.status,
      services: counter.services,
      now_serving: counter.now_serving,
      next: counter.next,
      waiting_count: counter.waiting_count,
      done_count: counter.done_count,
      line: counter.line.slice(0, 8),
    }));
    const recent = db
      .prepare(
        `SELECT t.number, t.called_at, t.recall_count, c.number AS counter_number, c.name AS counter_name, sv.name AS service_name
         FROM tickets t JOIN counters c ON c.id = t.counter_id JOIN services sv ON sv.id = t.service_id
         WHERE t.business_date = ? AND t.called_at IS NOT NULL ORDER BY t.called_at DESC LIMIT 6`,
      )
      .all(date);
    const totals = db
      .prepare(
        `SELECT COUNT(*) AS issued, COALESCE(SUM(status = 'waiting'), 0) AS waiting, COALESCE(SUM(status = 'serving'), 0) AS serving,
                COALESCE(SUM(status = 'done'), 0) AS done, COALESCE(SUM(status = 'skipped'), 0) AS skipped, COALESCE(SUM(status = 'cancelled'), 0) AS cancelled
         FROM tickets WHERE business_date = ?`,
      )
      .get(date);
    return { date, counters, recent, totals };
  });

  app.get("/api/lines", async (request) => {
    require_user(request, "admin", "teller");
    return { counters: list_counters(true) };
  });
}
