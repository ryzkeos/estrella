import { Router } from "express";
import { require_auth } from "../../core/middleware/authentication_middleware";
import { require_role } from "../../core/middleware/authorization_middleware";
import { parse_page } from "../../shared/utils/route_utils";
import { list_audit } from "./audit_service";

export const audit_router = Router();
audit_router.use(require_auth, require_role("admin"));

audit_router.get("/", (req, res) => {
  const { page, page_size, offset } = parse_page(req);
  const action = typeof req.query.action === "string" && req.query.action ? req.query.action : null;
  const { items, total } = list_audit(page_size, offset, action);
  res.json({ data: items, meta: { page, page_size, total } });
});
