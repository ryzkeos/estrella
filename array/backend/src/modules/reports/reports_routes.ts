import { Router } from "express";
import { z } from "zod";
import { query_all, query_one } from "../../infrastructure/database/database_connection";
import { require_auth } from "../../core/middleware/authentication_middleware";
import { require_role } from "../../core/middleware/authorization_middleware";

const range_schema = z.object({
  from: z.string().datetime({ message: "Use A Valid Start Date" }).optional(),
  to: z.string().datetime({ message: "Use A Valid End Date" }).optional(),
});

export const reports_router = Router();
reports_router.use(require_auth, require_role("admin"));

reports_router.get("/sales", (req, res) => {
  const range = range_schema.parse(req.query);
  const where = ["o.status = 'paid'"];
  const params: string[] = [];
  if (range.from) { where.push("o.paid_at >= ?"); params.push(range.from); }
  if (range.to) { where.push("o.paid_at < ?"); params.push(range.to); }
  const clause = where.join(" AND ");
  const totals = query_one<{ revenue_cents: number; orders: number; tickets: number }>(
    `SELECT COALESCE(SUM(o.total_cents), 0) AS revenue_cents, COUNT(*) AS orders, COALESCE(SUM((SELECT COUNT(*) FROM tickets t WHERE t.order_id = o.id)), 0) AS tickets FROM orders o WHERE ${clause}`,
    ...params,
  );
  const refunds = query_one<{ refunded_orders: number; refunded_cents: number }>("SELECT COUNT(*) AS refunded_orders, COALESCE(SUM(total_cents), 0) AS refunded_cents FROM orders WHERE status = 'refunded'");
  const by_concert = query_all(
    `SELECT c.id AS concert_id, c.title AS concert_title, COALESCE(SUM(o.total_cents), 0) AS revenue_cents, COUNT(o.id) AS orders,
       (SELECT COUNT(*) FROM tickets t WHERE t.concert_id = c.id AND t.status <> 'cancelled') AS tickets,
       (SELECT COUNT(*) FROM slots sl JOIN sections se ON se.id = sl.section_id WHERE se.concert_id = c.id) AS capacity
     FROM concerts c LEFT JOIN orders o ON o.concert_id = c.id AND ${clause} GROUP BY c.id ORDER BY revenue_cents DESC, c.starts_at`,
    ...params,
  );
  const by_section = query_all(
    `SELECT se.id AS section_id, c.title AS concert_title, se.name AS section_name, se.rows * se.cols AS capacity,
       COALESCE(SUM(t.status <> 'cancelled'), 0) AS tickets, COALESCE(SUM(CASE WHEN t.status <> 'cancelled' THEN t.price_cents ELSE 0 END), 0) AS revenue_cents
     FROM sections se JOIN concerts c ON c.id = se.concert_id LEFT JOIN tickets t ON t.section_id = se.id
     GROUP BY se.id ORDER BY revenue_cents DESC, c.starts_at, se.sort_order`,
  );
  const by_method = query_all(`SELECT o.payment_method AS method, COUNT(*) AS orders, SUM(o.total_cents) AS revenue_cents FROM orders o WHERE ${clause} GROUP BY o.payment_method ORDER BY o.payment_method`, ...params);
  res.json({ data: { ...totals, ...refunds, by_concert, by_section, by_method } });
});
