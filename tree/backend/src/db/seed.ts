import { env } from "../config/env.js";
import { db } from "./connection.js";
import { ensure_admin, ensure_root, guard_production, wipe_database } from "./seed_core.js";

guard_production("seed");

wipe_database();
db.transaction(() => {
  ensure_admin();
  ensure_root();
})();

console.log("seed complete: the database is clean and holds only the admin account and the root of the tree.");
console.log("");
console.log(`  name      ${env.admin_first_name} ${env.admin_last_name}`);
console.log(`  email     ${env.admin_email}`);
console.log(`  password  ${env.admin_password}`);
console.log("");
console.log("run npm run seed:info to add the frozen food catalog, or npm run seed:reset to wipe everything.");
