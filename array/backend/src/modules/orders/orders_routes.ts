import { Router } from "express";
import { z } from "zod";
import { require_auth } from "../../core/middleware/authentication_middleware";
import { PAYMENT_METHODS } from "../../shared/constants/user_roles";
import { client_ip, parse_id, parse_page } from "../../shared/utils/route_utils";
import { write_audit } from "../audit/audit_service";
import { cancel_pending, get_order, list_orders, pay_order, refund_order } from "./orders_service";

const pay_schema = z.object({ method: z.enum(PAYMENT_METHODS, { message: "Choose A Payment Method" }) });

export const orders_router = Router();
orders_router.use(require_auth);

orders_router.get("/", (req, res) => {
  const { page, page_size, offset } = parse_page(req);
  const viewer = req.user!;
  const status = typeof req.query.status === "string" && req.query.status ? req.query.status : null;
  const q = typeof req.query.q === "string" && req.query.q.trim() ? req.query.q.trim() : null;
  const concert_id = Number(req.query.concert_id) || null;
  const { items, total } = list_orders(viewer, { scope_all: req.query.scope === "all", status, q, concert_id, limit: page_size, offset });
  res.json({ data: items, meta: { page, page_size, total } });
});

orders_router.get("/:id", (req, res) => {
  res.json({ data: get_order(parse_id(req.params.id), req.user!) });
});

orders_router.post("/:id/pay", (req, res) => {
  const id = parse_id(req.params.id);
  const { method } = pay_schema.parse(req.body);
  pay_order(id, req.user!.id, method);
  write_audit(req.user!.id, "order_paid", "order", id, { method }, client_ip(req));
  res.json({ data: get_order(id, req.user!) });
});

orders_router.post("/:id/cancel", (req, res) => {
  const id = parse_id(req.params.id);
  cancel_pending(id, req.user!.id);
  write_audit(req.user!.id, "hold_cancelled", "order", id, null, client_ip(req));
  res.json({ data: get_order(id, req.user!) });
});

orders_router.post("/:id/refund", (req, res) => {
  const id = parse_id(req.params.id);
  refund_order(id, req.user!);
  write_audit(req.user!.id, "order_refunded", "order", id, null, client_ip(req));
  res.json({ data: get_order(id, req.user!) });
});
