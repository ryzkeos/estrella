import { Router } from "express";
import { z } from "zod";
import { query_all, query_one, run } from "../../infrastructure/database/database_connection";
import { conflict, not_found } from "../../core/errors/application_error";
import { require_auth } from "../../core/middleware/authentication_middleware";
import { require_role } from "../../core/middleware/authorization_middleware";
import { client_ip } from "../../shared/utils/route_utils";
import { write_audit } from "../audit/audit_service";

const code_schema = z.object({ code: z.string().trim().toUpperCase().min(6, "Enter The Ticket Code").max(20, "Enter The Ticket Code") });

const TICKET_SELECT = `
  SELECT t.id, t.ticket_code, t.slot_index, t.label, t.section_name, t.price_cents, t.status, t.checked_in_at, t.created_at,
         c.id AS concert_id, c.title AS concert_title, c.artist, c.venue, c.city, c.starts_at, c.status AS concert_status, c.poster_updated_at AS poster_version,
         o.id AS order_id, o.order_no, o.status AS order_status, u.full_name AS buyer_name
  FROM tickets t JOIN concerts c ON c.id = t.concert_id JOIN orders o ON o.id = t.order_id JOIN users u ON u.id = o.user_id`;

export const tickets_router = Router();
tickets_router.use(require_auth);

tickets_router.get("/", (req, res) => {
  res.json({ data: query_all(`${TICKET_SELECT} WHERE o.user_id = ? ORDER BY c.starts_at DESC, t.id`, req.user!.id) });
});

tickets_router.get("/lookup", require_role("admin", "staff"), (req, res) => {
  const { code } = code_schema.parse({ code: req.query.code });
  const ticket = query_one(`${TICKET_SELECT} WHERE t.ticket_code = ?`, code);
  if (!ticket) throw not_found("Ticket");
  res.json({ data: ticket });
});

tickets_router.post("/check_in", require_role("admin", "staff"), (req, res) => {
  const { code } = code_schema.parse(req.body);
  const ticket = query_one<{ id: number; status: string; concert_status: string; checked_in_at: string | null }>(`${TICKET_SELECT} WHERE t.ticket_code = ?`, code);
  if (!ticket) throw not_found("Ticket");
  if (ticket.status === "cancelled" || ticket.concert_status === "cancelled") throw conflict("This ticket is cancelled", "ticket_cancelled");
  if (ticket.status === "used") throw conflict(`This ticket was already used at ${ticket.checked_in_at}`, "ticket_used");
  run("UPDATE tickets SET status = 'used', checked_in_at = ?, checked_in_by = ? WHERE id = ?", new Date().toISOString(), req.user!.id, ticket.id);
  write_audit(req.user!.id, "ticket_checked_in", "ticket", ticket.id, { code }, client_ip(req));
  res.json({ data: query_one(`${TICKET_SELECT} WHERE t.id = ?`, ticket.id) });
});
