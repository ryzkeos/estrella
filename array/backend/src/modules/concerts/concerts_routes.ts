import { Router } from "express";
import { z } from "zod";
import { query_one, run } from "../../infrastructure/database/database_connection";
import { not_found } from "../../core/errors/application_error";
import { optional_auth, require_auth } from "../../core/middleware/authentication_middleware";
import { require_role } from "../../core/middleware/authorization_middleware";
import { CONCERT_STATUSES } from "../../shared/constants/user_roles";
import { parse_image_data_url } from "../../shared/utils/image_utils";
import { client_ip, parse_id, parse_page } from "../../shared/utils/route_utils";
import { write_audit } from "../audit/audit_service";
import { get_order } from "../orders/orders_service";
import { refund_concert_orders } from "../orders/orders_service";
import { add_section, concert_board, concert_detail, create_concert, delete_section, hold_slots, list_concerts, list_genres, set_slot_status, update_concert, update_section } from "./concerts_service";

const MAX_POSTER_BYTES = 600 * 1024;
const text = (label: string, max: number) => z.string().trim().min(2, `Enter ${label}`).max(max, `Use At Most ${max} Characters`);

const concert_schema = z.object({
  title: text("The Title", 120),
  artist: text("The Artist", 120),
  genre: text("The Genre", 40),
  venue: text("The Venue", 120),
  city: text("The City", 80),
  description: z.string().trim().max(2000, "Use At Most 2000 Characters").optional().nullable().transform((v) => v || null),
  starts_at: z.string().datetime({ message: "Choose The Date And Time" }),
  status: z.enum(CONCERT_STATUSES).optional(),
  max_per_order: z.number().int().min(1, "Use 1 To 10").max(10, "Use 1 To 10").optional(),
});

const section_schema = z.object({
  name: text("The Section Name", 40),
  rows: z.number({ message: "Enter The Rows" }).int().min(1, "Use 1 To 40 Rows").max(40, "Use 1 To 40 Rows"),
  cols: z.number({ message: "Enter The Columns" }).int().min(1, "Use 1 To 40 Columns").max(40, "Use 1 To 40 Columns"),
  price_cents: z.number({ message: "Enter The Price" }).int().min(0, "The Price Cannot Be Negative"),
});

const picks_schema = z.object({
  slot_ids: z.array(z.number().int().positive()).max(20).optional(),
  section_id: z.number().int().positive().optional(),
  indexes: z.array(z.number()).max(20).optional(),
  first_free: z.number().int().min(1).max(10).optional(),
});

const slot_status_schema = z.object({
  status: z.enum(["available", "blocked"], { message: "Choose A Status" }),
  reason: z.string().trim().max(160).optional().nullable().transform((v) => v || null),
});

export const concerts_router = Router();
export const structure_router = Router();
const admin_only = [require_auth, require_role("admin")];

concerts_router.get("/", optional_auth, (req, res) => {
  const { page, page_size, offset } = parse_page(req);
  const scope_all = req.query.scope === "all" && req.user?.role === "admin";
  const when = typeof req.query.when === "string" && ["upcoming", "past", "all"].includes(req.query.when) ? req.query.when : "upcoming";
  const q = typeof req.query.q === "string" && req.query.q.trim() ? req.query.q.trim() : null;
  const genre = typeof req.query.genre === "string" && req.query.genre ? req.query.genre : null;
  const { items, total } = list_concerts({ q, genre, when: scope_all && !req.query.when ? "all" : when, scope_all, limit: page_size, offset });
  res.json({ data: items, meta: { page, page_size, total, genres: list_genres(scope_all) } });
});

concerts_router.get("/:id", optional_auth, (req, res) => {
  res.json({ data: concert_detail(parse_id(req.params.id), req.user) });
});

concerts_router.get("/:id/board", optional_auth, (req, res) => {
  res.json({ data: concert_board(parse_id(req.params.id), req.user) });
});

concerts_router.get("/:id/poster", optional_auth, (req, res) => {
  const row = query_one<{ poster: Uint8Array | null; poster_type: string | null; status: string }>("SELECT poster, poster_type, status FROM concerts WHERE id = ?", parse_id(req.params.id));
  if (!row?.poster || !row.poster_type || (row.status === "draft" && req.user?.role !== "admin")) throw not_found("Poster");
  res.setHeader("Content-Type", row.poster_type);
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.setHeader("Content-Security-Policy", "default-src 'none'");
  res.send(Buffer.from(row.poster));
});

concerts_router.post("/", ...admin_only, (req, res) => {
  const input = concert_schema.parse(req.body);
  const id = create_concert(input, req.user!.id);
  write_audit(req.user!.id, "concert_created", "concert", id, { title: input.title }, client_ip(req));
  res.status(201).json({ data: concert_detail(id, req.user) });
});

concerts_router.patch("/:id", ...admin_only, (req, res) => {
  const id = parse_id(req.params.id);
  const input = concert_schema.partial().parse(req.body);
  const before = query_one<{ status: string }>("SELECT status FROM concerts WHERE id = ?", id);
  update_concert(id, input);
  let refunded = 0;
  if (input.status === "cancelled" && before?.status !== "cancelled") refunded = refund_concert_orders(id);
  write_audit(req.user!.id, "concert_updated", "concert", id, { fields: Object.keys(input), refunded }, client_ip(req));
  res.json({ data: concert_detail(id, req.user) });
});

concerts_router.put("/:id/poster", ...admin_only, (req, res) => {
  const id = parse_id(req.params.id);
  const { image } = z.object({ image: z.string().min(1, "Choose An Image") }).parse(req.body);
  const { type, bytes } = parse_image_data_url(image, MAX_POSTER_BYTES);
  if (!query_one("SELECT id FROM concerts WHERE id = ?", id)) throw not_found("Concert");
  const stamp = new Date().toISOString();
  run("UPDATE concerts SET poster = ?, poster_type = ?, poster_updated_at = ?, updated_at = ? WHERE id = ?", bytes, type, stamp, stamp, id);
  write_audit(req.user!.id, "poster_updated", "concert", id, null, client_ip(req));
  res.json({ data: { poster_version: stamp } });
});

concerts_router.delete("/:id/poster", ...admin_only, (req, res) => {
  const id = parse_id(req.params.id);
  run("UPDATE concerts SET poster = NULL, poster_type = NULL, poster_updated_at = NULL, updated_at = ? WHERE id = ?", new Date().toISOString(), id);
  write_audit(req.user!.id, "poster_removed", "concert", id, null, client_ip(req));
  res.json({ data: { ok: true } });
});

concerts_router.post("/:id/sections", ...admin_only, (req, res) => {
  const id = parse_id(req.params.id);
  const input = section_schema.parse(req.body);
  const section_id = add_section(id, input);
  write_audit(req.user!.id, "section_created", "section", section_id, { concert_id: id, ...input }, client_ip(req));
  res.status(201).json({ data: concert_detail(id, req.user) });
});

concerts_router.post("/:id/hold", require_auth, (req, res) => {
  const id = parse_id(req.params.id);
  const picks = picks_schema.parse(req.body);
  const order_id = hold_slots(req.user!.id, id, picks, (order, count) => write_audit(req.user!.id, "slots_held", "order", order, { concert_id: id, slots: count }, client_ip(req)));
  res.status(201).json({ data: get_order(order_id, req.user!) });
});

structure_router.patch("/sections/:id", ...admin_only, (req, res) => {
  const id = parse_id(req.params.id);
  const input = section_schema.partial().parse(req.body);
  update_section(id, input);
  write_audit(req.user!.id, "section_updated", "section", id, input, client_ip(req));
  res.json({ data: { ok: true } });
});

structure_router.delete("/sections/:id", ...admin_only, (req, res) => {
  const id = parse_id(req.params.id);
  delete_section(id);
  write_audit(req.user!.id, "section_deleted", "section", id, null, client_ip(req));
  res.json({ data: { ok: true } });
});

structure_router.patch("/slots/:id/status", ...admin_only, (req, res) => {
  const id = parse_id(req.params.id);
  const body = slot_status_schema.parse(req.body);
  set_slot_status(id, body.status, body.reason);
  write_audit(req.user!.id, "slot_status_changed", "slot", id, body, client_ip(req));
  res.json({ data: { ok: true } });
});
