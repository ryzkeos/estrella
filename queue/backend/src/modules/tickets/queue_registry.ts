import { Queue } from "../../core/data_structures/queue.js";
import { db } from "../../infrastructure/database/database_client.js";
import { today_key } from "../../shared/utils/time_utils.js";

const lines = new Map<number, Queue<number>>();
let loaded_version = -1;
let loaded_date = "";

function current_version(): number {
  return db.pragma("data_version", { simple: true }) as number;
}

export function rebuild_lines(): void {
  lines.clear();
  loaded_date = today_key();
  const rows = db
    .prepare("SELECT id, counter_id FROM tickets WHERE business_date = ? AND status = 'waiting' AND counter_id IS NOT NULL ORDER BY id")
    .all(loaded_date) as { id: number; counter_id: number }[];
  for (const row of rows) line_of(row.counter_id).enqueue(row.id);
  loaded_version = current_version();
}

function line_of(counter_id: number): Queue<number> {
  let line = lines.get(counter_id);
  if (!line) {
    line = new Queue<number>();
    lines.set(counter_id, line);
  }
  return line;
}

export function get_line(counter_id: number): Queue<number> {
  if (loaded_version !== current_version() || loaded_date !== today_key()) rebuild_lines();
  return line_of(counter_id);
}

export function refresh_if_changed(): void {
  if (loaded_version !== current_version() || loaded_date !== today_key()) rebuild_lines();
}
