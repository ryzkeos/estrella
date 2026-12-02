import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { ENV } from "../../config/environment";

type Param = string | number | null | Uint8Array;

fs.mkdirSync(path.dirname(path.resolve(ENV.database_path)), { recursive: true });
export const db = new DatabaseSync(ENV.database_path);
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");

export function query_all<T>(sql: string, ...params: Param[]): T[] {
  return db.prepare(sql).all(...params) as unknown as T[];
}

export function query_one<T>(sql: string, ...params: Param[]): T | undefined {
  return db.prepare(sql).get(...params) as unknown as T | undefined;
}

export function run(sql: string, ...params: Param[]) {
  const result = db.prepare(sql).run(...params);
  return { changes: Number(result.changes), id: Number(result.lastInsertRowid) };
}

let transaction_depth = 0;

export function with_transaction<T>(work: () => T): T {
  if (transaction_depth > 0) return work();
  db.exec("BEGIN IMMEDIATE");
  transaction_depth = 1;
  try {
    const value = work();
    db.exec("COMMIT");
    return value;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  } finally {
    transaction_depth = 0;
  }
}
