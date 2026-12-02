import express from "express";
import cors from "cors";
import cookie_parser from "cookie-parser";
import { error_middleware, not_found_middleware } from "./core/middleware/error_middleware";
import { authentication_router } from "./modules/authentication/authentication_routes";
import { users_router } from "./modules/users/users_routes";
import { profile_router } from "./modules/profile/profile_routes";
import { concerts_router, structure_router } from "./modules/concerts/concerts_routes";
import { orders_router } from "./modules/orders/orders_routes";
import { tickets_router } from "./modules/tickets/tickets_routes";
import { reports_router } from "./modules/reports/reports_routes";
import { audit_router } from "./modules/audit/audit_routes";

export const app = express();
app.set("trust proxy", true);
app.disable("x-powered-by");
app.use(cors({ origin: true, credentials: true }));
app.use("/api/profile/avatar", express.json({ limit: "600kb" }));
app.use(/^\/api\/concerts\/\d+\/poster$/, express.json({ limit: "900kb" }));
app.use(express.json({ limit: "100kb" }));
app.use(cookie_parser());
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (!res.getHeader("Cache-Control")) res.setHeader("Cache-Control", "no-store");
  next();
});

app.get("/api/health", (_req, res) => res.json({ data: { status: "ok" } }));
app.use("/api/auth", authentication_router);
app.use("/api/profile", profile_router);
app.use("/api/users", users_router);
app.use("/api/concerts", concerts_router);
app.use("/api", structure_router);
app.use("/api/orders", orders_router);
app.use("/api/tickets", tickets_router);
app.use("/api/reports", reports_router);
app.use("/api/audit_logs", audit_router);
app.use(not_found_middleware);
app.use(error_middleware);
