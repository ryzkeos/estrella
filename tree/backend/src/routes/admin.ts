import { Router } from "express";
import { get_all, get_one } from "../db/connection.js";
import { require_role } from "../middleware/auth.js";
import { LEVEL_LABELS } from "../types.js";

export const admin_router = Router();
admin_router.use(require_role("admin"));

admin_router.get("/stats", (_req, res) => {
  const count = (sql: string) => get_one<{ c: number }>(sql)?.c ?? 0;
  const levels = get_all<{ level: number; c: number }>("SELECT level, COUNT(*) AS c FROM nodes GROUP BY level ORDER BY level");
  const tallies = new Map<number, number>();
  for (const row of get_all<{ item_ids: string }>("SELECT item_ids FROM summaries")) {
    for (const id of JSON.parse(row.item_ids) as number[]) tallies.set(id, (tallies.get(id) ?? 0) + 1);
  }
  const names = new Map(get_all<{ node_id: number; product_name: string }>("SELECT node_id, product_name FROM products").map((row) => [row.node_id, row.product_name]));
  const top_products = [...tallies]
    .filter(([id]) => names.has(id))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, saves]) => ({ id, name: names.get(id) as string, saves }));
  res.json({
    stats: {
      products: count("SELECT COUNT(*) AS c FROM products"),
      categories: count("SELECT COUNT(*) AS c FROM nodes WHERE level = 2"),
      nodes: count("SELECT COUNT(*) AS c FROM nodes"),
      users: count("SELECT COUNT(*) AS c FROM users WHERE role = 'user'"),
      summaries: count("SELECT COUNT(*) AS c FROM summaries"),
    },
    levels: levels.map((row) => ({ level: row.level, label: LEVEL_LABELS[row.level] ?? "", count: row.c })),
    top_products,
  });
});
