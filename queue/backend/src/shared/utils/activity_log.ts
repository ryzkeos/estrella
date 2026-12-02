import { db } from "../../infrastructure/database/database_client.js";
import { now_iso } from "./time_utils.js";

export function log_activity(input: { ticket_id?: number | null; counter_id?: number | null; actor_user_id?: number | null; action: string; detail?: string | null }): void {
  db.prepare("INSERT INTO activity_log (ticket_id, counter_id, actor_user_id, action, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(
    input.ticket_id ?? null,
    input.counter_id ?? null,
    input.actor_user_id ?? null,
    input.action,
    input.detail ?? null,
    now_iso(),
  );
}
