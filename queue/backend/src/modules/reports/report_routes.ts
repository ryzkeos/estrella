import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { require_user } from "../../core/middleware/authentication.js";
import { db } from "../../infrastructure/database/database_client.js";
import { date_key, today_key } from "../../shared/utils/time_utils.js";
import { parse_input } from "../../shared/utils/validation.js";

const query_schema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() });

export async function report_routes(app: FastifyInstance): Promise<void> {
  app.get("/api/reports/summary", async (request) => {
    require_user(request, "admin");
    const date = parse_input(query_schema, request.query).date ?? today_key();
    const totals = db
      .prepare(
        `SELECT COUNT(*) AS issued, COALESCE(SUM(status = 'waiting'), 0) AS waiting, COALESCE(SUM(status = 'serving'), 0) AS serving,
                COALESCE(SUM(status = 'done'), 0) AS done, COALESCE(SUM(status = 'skipped'), 0) AS skipped, COALESCE(SUM(status = 'cancelled'), 0) AS cancelled,
                AVG(CASE WHEN called_at IS NOT NULL THEN (julianday(called_at) - julianday(issued_at)) * 1440 END) AS avg_wait,
                AVG(CASE WHEN status = 'done' THEN (julianday(completed_at) - julianday(called_at)) * 1440 END) AS avg_service
         FROM tickets WHERE business_date = ?`,
      )
      .get(date) as Record<string, number | null>;
    const by_service = db
      .prepare(
        `SELECT s.code, s.name, COUNT(t.id) AS issued, COALESCE(SUM(t.status = 'done'), 0) AS done
         FROM services s LEFT JOIN tickets t ON t.service_id = s.id AND t.business_date = ? GROUP BY s.id ORDER BY s.code`,
      )
      .all(date);
    const by_counter = db
      .prepare(
        `SELECT c.number, c.name, COUNT(t.id) AS handled, COALESCE(SUM(t.status = 'done'), 0) AS done,
                AVG(CASE WHEN t.status = 'done' THEN (julianday(t.completed_at) - julianday(t.called_at)) * 1440 END) AS avg_service
         FROM counters c LEFT JOIN tickets t ON t.counter_id = c.id AND t.business_date = ? GROUP BY c.id ORDER BY c.number`,
      )
      .all(date);
    const hours = new Array<number>(24).fill(0);
    for (const row of db.prepare("SELECT issued_at FROM tickets WHERE business_date = ?").all(date) as { issued_at: string }[]) {
      hours[new Date(row.issued_at).getHours()] = (hours[new Date(row.issued_at).getHours()] ?? 0) + 1;
    }
    const daily: { date: string; issued: number; done: number }[] = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const day = date_key(new Date(Date.now() - offset * 86_400_000));
      const row = db.prepare("SELECT COUNT(*) AS issued, COALESCE(SUM(status = 'done'), 0) AS done FROM tickets WHERE business_date = ?").get(day) as { issued: number; done: number };
      daily.push({ date: day, issued: row.issued, done: row.done });
    }
    const round = (value: number | null) => (value === null ? null : Math.round(value * 10) / 10);
    return {
      date,
      totals: { ...totals, avg_wait: round(totals.avg_wait ?? null), avg_service: round(totals.avg_service ?? null) },
      by_service,
      by_counter: (by_counter as { avg_service: number | null }[]).map((row) => ({ ...row, avg_service: round(row.avg_service) })),
      by_hour: hours.map((count, hour) => ({ hour, count })),
      daily,
    };
  });
}
