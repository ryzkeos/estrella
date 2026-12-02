import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { require_user } from "../../core/middleware/authentication.js";
import { COUNTER_STATUSES } from "../../shared/constants/domain.js";
import { get_counter } from "../../shared/utils/lookups.js";
import { id_param, parse_input, text_field } from "../../shared/utils/validation.js";
import { assert_counter_access, complete_serving, issue_ticket, recall, serve_next, set_counter_status, skip_serving, walk_in_input_check } from "../tickets/ticket_service.js";
import { counter_state, create_counter, delete_counter, list_counters, update_counter } from "./counter_service.js";

const params_schema = z.object({ id: id_param });
const counter_schema = z.object({
  number: z.coerce.number({ error: "Counter number is required." }).int("Use a whole number.").min(1, "Use 1 or more.").max(99, "Use 99 or less."),
  name: text_field("Name", 1, 40),
  service_ids: z.array(z.number().int().positive(), { error: "Pick at least one service." }),
  teller_user_id: z.number().int().positive().nullable().optional().transform((value) => value ?? null),
});
const status_schema = z.object({ status: z.enum(COUNTER_STATUSES, { error: "Pick a valid status." }) });
const walk_in_schema = z.object({ service_id: id_param, customer_name: text_field("Customer name", 2, 60) });

export async function counter_routes(app: FastifyInstance): Promise<void> {
  app.get("/api/counters", async (request) => {
    require_user(request, "admin", "teller");
    return { counters: list_counters(true) };
  });

  app.get("/api/counters/mine", async (request) => {
    const user = require_user(request, "teller");
    const counters = list_counters(true).filter((counter) => counter.teller?.id === user.id);
    return { counter: counters[0] ?? null };
  });

  app.get("/api/counters/:id", async (request) => {
    const user = require_user(request, "admin", "teller");
    const { id } = parse_input(params_schema, request.params);
    const counter = get_counter(id);
    assert_counter_access(user, counter);
    return { counter: counter_state(counter, true) };
  });

  app.post("/api/counters", async (request, reply) => {
    const user = require_user(request, "admin");
    reply.code(201);
    return { counter: create_counter(parse_input(counter_schema, request.body), user.id) };
  });

  app.patch("/api/counters/:id", async (request) => {
    const user = require_user(request, "admin");
    const { id } = parse_input(params_schema, request.params);
    return { counter: update_counter(id, parse_input(counter_schema, request.body), user.id) };
  });

  app.delete("/api/counters/:id", async (request) => {
    const user = require_user(request, "admin");
    const { id } = parse_input(params_schema, request.params);
    return delete_counter(id, user.id);
  });

  app.post("/api/counters/:id/status", async (request) => {
    const user = require_user(request, "admin", "teller");
    const { id } = parse_input(params_schema, request.params);
    const { status } = parse_input(status_schema, request.body);
    set_counter_status(id, status, user);
    return { counter: counter_state(get_counter(id), true) };
  });

  app.post("/api/counters/:id/serve_next", async (request) => {
    const user = require_user(request, "admin", "teller");
    const { id } = parse_input(params_schema, request.params);
    return { ticket: serve_next(id, user) };
  });

  app.post("/api/counters/:id/recall", async (request) => {
    const user = require_user(request, "admin", "teller");
    const { id } = parse_input(params_schema, request.params);
    return { ticket: recall(id, user) };
  });

  app.post("/api/counters/:id/complete", async (request) => {
    const user = require_user(request, "admin", "teller");
    const { id } = parse_input(params_schema, request.params);
    return { ticket: complete_serving(id, user) };
  });

  app.post("/api/counters/:id/skip", async (request) => {
    const user = require_user(request, "admin", "teller");
    const { id } = parse_input(params_schema, request.params);
    return { ticket: skip_serving(id, user) };
  });

  app.post("/api/counters/:id/issue", async (request, reply) => {
    const user = require_user(request, "admin", "teller");
    const { id } = parse_input(params_schema, request.params);
    assert_counter_access(user, get_counter(id));
    const input = parse_input(walk_in_schema, request.body);
    reply.code(201);
    return { ticket: issue_ticket({ service_id: input.service_id, customer_name: walk_in_input_check(input.customer_name), source: "staff", issued_by: user }) };
  });
}
