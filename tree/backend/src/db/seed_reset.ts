import { get_one } from "./connection.js";
import { guard_production, wipe_database } from "./seed_core.js";

guard_production("seed:reset");

wipe_database();

const users = get_one<{ c: number }>("SELECT COUNT(*) AS c FROM users")?.c ?? 0;
const nodes = get_one<{ c: number }>("SELECT COUNT(*) AS c FROM nodes")?.c ?? 0;
console.log(`seed:reset complete: the database is wiped (${users} users, ${nodes} tree items).`);
console.log("run npm run seed to create the admin account again.");
