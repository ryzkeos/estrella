import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import Fastify from "fastify";
import { ZodError } from "zod";
import { AppError } from "./core/errors/application_error.js";
import { load_user } from "./core/middleware/authentication.js";
import { auth_routes } from "./modules/auth/auth_routes.js";
import { counter_routes } from "./modules/counters/counter_routes.js";
import { display_routes } from "./modules/display/display_routes.js";
import { report_routes } from "./modules/reports/report_routes.js";
import { service_routes } from "./modules/services/service_routes.js";
import { public_routes } from "./modules/tickets/public_routes.js";
import { ticket_routes } from "./modules/tickets/ticket_routes.js";
import { user_routes } from "./modules/users/user_routes.js";

export async function build_app() {
  const app = Fastify({ logger: { level: "info", redact: ["req.headers.cookie", "req.headers.authorization"] }, trustProxy: true });

  await app.register(cors, { origin: true, credentials: true, methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"] });
  await app.register(cookie);

  app.addContentTypeParser("application/json", { parseAs: "string" }, (_request, body, done) => {
    if (!body) return done(null, {});
    try {
      done(null, JSON.parse(body as string));
    } catch {
      done(new AppError(400, "bad_request", "The request could not be read."), undefined);
    }
  });

  app.decorateRequest("user", null);
  app.addHook("onRequest", load_user);

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) return reply.code(error.status).send({ error: { code: error.code, message: error.message, fields: error.fields } });
    if (error instanceof ZodError) return reply.code(422).send({ error: { code: "validation_failed", message: "Some fields need attention." } });
    const status = (error as { statusCode?: number }).statusCode;
    if (status && status >= 400 && status < 500) return reply.code(status).send({ error: { code: "bad_request", message: "The request could not be read." } });
    request.log.error(error);
    return reply.code(500).send({ error: { code: "server_error", message: "Something went wrong. Try again." } });
  });

  app.setNotFoundHandler((_request, reply) => reply.code(404).send({ error: { code: "not_found", message: "Route not found." } }));

  app.get("/api/health", async () => ({ ok: true }));

  await app.register(auth_routes);
  await app.register(public_routes);
  await app.register(display_routes);
  await app.register(counter_routes);
  await app.register(service_routes);
  await app.register(ticket_routes);
  await app.register(user_routes);
  await app.register(report_routes);
  return app;
}
