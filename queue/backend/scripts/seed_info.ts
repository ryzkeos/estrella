import { ensure_admin, ensure_services, print_admin_login } from "./ensure_admin.js";
import { SAMPLE_PASSWORD, load_samples, wipe_operational } from "./sample_data.js";
import { db } from "../src/infrastructure/database/database_client.js";

ensure_admin();
ensure_services();
wipe_operational();
const sample = load_samples();
const counts = db
  .prepare("SELECT COUNT(*) AS total, COALESCE(SUM(status = 'waiting'), 0) AS waiting, COALESCE(SUM(status = 'serving'), 0) AS serving FROM tickets WHERE business_date = ?")
  .get(new Date().toISOString().slice(0, 10)) as { total: number; waiting: number; serving: number };

console.log("mockup data loaded: 4 counters, 4 tellers, a live queue for today, and 6 days of history");
console.log("");
console.log("logins:");
print_admin_login();
console.log(`  teller  ${sample.tellers[0]}  ${SAMPLE_PASSWORD}  (counter 1)`);
console.log(`  teller  ${sample.tellers[2]}  ${SAMPLE_PASSWORD}  (counter 3)`);
console.log("");
console.log("note: seed:info replaces all counters and tickets with mockup data");
console.log("wipe everything with: npm run seed:reset");
void counts;
