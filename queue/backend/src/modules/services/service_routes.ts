import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { conflict, invalid } from "../../core/errors/application_error.js";
import { require_user } from "../../core/middleware/authentication.js";
import { db } from "../../infrastructure/database/database_client.js";
import type { ServiceRow } from "../../shared/types/rows.js";
import { log_activity } from "../../shared/utils/activity_log.js";
import { get_service } from "../../shared/utils/lookups.js";
import { id_param, optional_text, parse_input, text_field } from "../../shared/utils/validation.js";

const params_schema = z.object({ id: id_param });
const service_schema = z.object({
  code: z.string({ error: "Code is required." }).trim().toUpperCase().regex(/^[A-Z]{1,2}$/, "Use 1 or 2 letters."),
  name: text_field("Name", 2, 40),
  description: optional_text("Description", 200),
  avg_minutes: z.coerce.number({ error: "Average minutes is required." }).int("Use a whole number.").min(1, "Use 1 or more.").max(120, "Use 120 or less."),
  active: z.boolean().default(true),
});

export async function service_routes(app: FastifyInstance): Promise<void> {
  app.get("/api/services", async (request) => {
    require_user(request, "admin", "teller");
    const rows = db.prepare("SELECT * FROM services ORDER BY code").all() as ServiceRow[];
    return { services: rows.map((row) => ({ ...row, active: Boolean(row.active) })) };
  });

  app.post("/api/services", async (request, reply) => {
    const user = require_user(request, "admin");
    const input = parse_input(service_schema, request.body);
    if (db.prepare("SELECT id FROM services WHERE code = ?").get(input.code)) throw invalid("Some fields need attention.", { code: "This code is already used." });
    const result = db
      .prepare("INSERT INTO services (code, name, description, avg_minutes, active, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .run(input.code, input.name, input.description, input.avg_minutes, input.active ? 1 : 0, new Date().toISOString());
    log_activity({ actor_user_id: user.id, action: "service_created", detail: input.name });
    reply.code(201);
    return { service: get_service(Number(result.lastInsertRowid)) };
  });

  app.patch("/api/services/:id", async (request) => {
    const user = require_user(request, "admin");
    const { id } = parse_input(params_schema, request.params);
    const current = get_service(id);
    const input = parse_input(service_schema, { ...current, active: Boolean(current.active), ...(typeof request.body === "object" && request.body ? request.body : {}) });
    if (input.code !== current.code) {
      if (db.prepare("SELECT id FROM tickets WHERE service_id = ? LIMIT 1").get(id)) throw invalid("Some fields need attention.", { code: "The code cannot change after tickets exist." });
      if (db.prepare("SELECT id FROM services WHERE code = ? AND id != ?").get(input.code, id)) throw invalid("Some fields need attention.", { code: "This code is already used." });
    }
    if (!input.active && current.active) {
      const busy = db.prepare("SELECT number FROM tickets WHERE service_id = ? AND status IN ('waiting','serving') LIMIT 1").get(id) as { number: string } | undefined;
      if (busy) throw conflict(`${busy.number} is still in line for this service. Serve it before turning the service off.`);
    }
    db.prepare("UPDATE services SET code = ?, name = ?, description = ?, avg_minutes = ?, active = ? WHERE id = ?").run(input.code, input.name, input.description, input.avg_minutes, input.active ? 1 : 0, id);
    log_activity({ actor_user_id: user.id, action: "service_updated", detail: input.name });
    return { service: get_service(id) };
  });
}
