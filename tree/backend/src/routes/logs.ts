import { Router } from "express";
import { get_all, get_one } from "../db/connection.js";
import { require_role } from "../middleware/auth.js";
import { like, page_params, text_query } from "../utils/helpers.js";

export const logs_router = Router();
logs_router.use(require_role("admin"));

logs_router.get("/", (req, res) => {
  const { page, size, offset } = page_params(req, 20);
  const action = text_query(req, "action");
  const search = text_query(req, "q");
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (action) {
    clauses.push("l.action = ?");
    params.push(action);
  }
  if (search) {
    clauses.push("(l.details LIKE ? ESCAPE '\\' OR u.first_name LIKE ? ESCAPE '\\' OR u.last_name LIKE ? ESCAPE '\\')");
    params.push(like(search), like(search), like(search));
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const from = "FROM activity_logs l LEFT JOIN users u ON u.id = l.user_id";
  const total = get_one<{ c: number }>(`SELECT COUNT(*) AS c ${from} ${where}`, ...params)?.c ?? 0;
  const items = get_all(
    `SELECT l.id, l.action, l.entity_type, l.entity_id, l.details, l.created_at, u.first_name, u.last_name, u.role
     ${from} ${where} ORDER BY l.id DESC LIMIT ? OFFSET ?`,
    ...params,
    size,
    offset,
  );
  const actions = get_all<{ action: string }>("SELECT DISTINCT action FROM activity_logs ORDER BY action").map((row) => row.action);
  res.json({ items, total, page, size, actions });
});
