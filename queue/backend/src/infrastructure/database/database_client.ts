import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { env } from "../../config/environment.js";
import { SCHEMA_SQL } from "./schema.js";

mkdirSync(dirname(env.database_path), { recursive: true });

export const db = new Database(env.database_path);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.exec(SCHEMA_SQL);
