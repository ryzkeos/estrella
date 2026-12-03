import { run } from "../db/connection.js";
import { now_iso } from "./helpers.js";

export function log_activity(
  user_id: number | null,
  action: string,
  entity_type?: string,
  entity_id?: number,
  details?: string,
) {
  run(
    "INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    user_id,
    action,
    entity_type ?? null,
    entity_id ?? null,
    details ?? null,
    now_iso(),
  );
}
