import { db } from "../database_connection";
import { LEGACY_TABLES, TABLES, create_schema } from "../schema";

export function seed_reset(): void {
  db.exec("PRAGMA foreign_keys = OFF");
  for (const table of [...TABLES, ...LEGACY_TABLES]) db.exec(`DROP TABLE IF EXISTS ${table}`);
  db.exec("PRAGMA foreign_keys = ON");
  create_schema();
}
