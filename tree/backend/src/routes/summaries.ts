import { Router } from "express";
import { z } from "zod";
import { get_all, get_one, run } from "../db/connection.js";
import { require_auth } from "../middleware/auth.js";
import { build_summary, type SummaryResult } from "../services/summary_service.js";
import type { AuthUser } from "../types.js";
import { log_activity } from "../utils/activity.js";
import { AppError } from "../utils/errors.js";
import { assert_found, int_param, now_iso } from "../utils/helpers.js";
import { optional_text, parse, text } from "../utils/validate.js";

export const summaries_router = Router();

const ids_rule = z
  .array(z.number().int().min(1), "Choose at least 1 product.")
  .min(1, "Choose at least 1 product.")
  .max(50, "Choose 50 products or fewer.");

summaries_router.post("/summary/preview", (req, res) => {
  const body = parse(z.object({ product_ids: ids_rule }), req.body);
  res.json({ summary: build_summary(body.product_ids) });
});

interface SummaryRow {
  id: number;
  user_id: number;
  title: string;
  note: string | null;
  item_ids: string;
  snapshot: string;
  item_count: number;
  total_price: number;
  created_at: string;
}

summaries_router.get("/summaries", require_auth, (req, res) => {
  const user = req.user as AuthUser;
  const rows = get_all<SummaryRow>("SELECT * FROM summaries WHERE user_id = ? ORDER BY id DESC LIMIT 200", user.id);
  res.json({
    items: rows.map((row) => ({
      id: row.id,
      title: row.title,
      note: row.note,
      item_count: row.item_count,
      total_price: row.total_price,
      created_at: row.created_at,
      categories: (JSON.parse(row.snapshot) as SummaryResult).categories.map((item) => item.name),
    })),
  });
});

summaries_router.get("/summaries/:id", require_auth, (req, res) => {
  const user = req.user as AuthUser;
  const row = assert_found(get_one<SummaryRow>("SELECT * FROM summaries WHERE id = ? AND user_id = ?", int_param(req, "id"), user.id), "Summary");
  res.json({
    summary: {
      id: row.id,
      title: row.title,
      note: row.note,
      created_at: row.created_at,
      product_ids: JSON.parse(row.item_ids) as number[],
      result: JSON.parse(row.snapshot) as SummaryResult,
    },
  });
});

const save_schema = z.object({
  title: text("Title", 80),
  note: optional_text("Note", 500),
  product_ids: ids_rule,
});

summaries_router.post("/summaries", require_auth, (req, res) => {
  const user = req.user as AuthUser;
  const body = parse(save_schema, req.body);
  const result = build_summary(body.product_ids);
  if (result.totals.count === 0)
    throw new AppError(422, "validation_failed", "Check The Highlighted Fields And Try Again.", { product_ids: "Those products no longer exist." });
  const saved = run(
    "INSERT INTO summaries (user_id, title, note, item_ids, snapshot, item_count, total_price, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    user.id,
    body.title,
    body.note,
    JSON.stringify(result.items.map((item) => item.id)),
    JSON.stringify(result),
    result.totals.count,
    result.totals.total_price,
    now_iso(),
  );
  const id = Number(saved.lastInsertRowid);
  log_activity(user.id, "summary_save", "summary", id, body.title);
  res.status(201).json({ id });
});

summaries_router.delete("/summaries/:id", require_auth, (req, res) => {
  const user = req.user as AuthUser;
  const id = int_param(req, "id");
  const row = assert_found(get_one<SummaryRow>("SELECT * FROM summaries WHERE id = ? AND user_id = ?", id, user.id), "Summary");
  run("DELETE FROM summaries WHERE id = ?", id);
  log_activity(user.id, "summary_delete", "summary", id, row.title);
  res.json({ ok: true });
});
