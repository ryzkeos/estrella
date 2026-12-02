import { db } from "../src/infrastructure/database/database_client.js";

const tables = ["activity_log", "tickets", "counter_services", "counters", "services", "sessions", "users"];

db.transaction(() => {
  for (const table of tables) db.exec(`DELETE FROM ${table}`);
  db.exec(`DELETE FROM sqlite_sequence WHERE name IN (${tables.map((name) => `'${name}'`).join(",")})`);
})();

console.log("database wiped: every user, service, counter, and ticket is gone");
console.log("create the admin and services again with: npm run seed");
