import { ENV } from "../../../config/environment";
import { seed_admin } from "./seed_admin";
import { seed_info } from "./seed_info";
import { seed_reset } from "./seed_reset";

const command = process.argv[2];

if (command === "admin") {
  const result = seed_admin();
  console.log(result.created ? "admin account created" : "admin account already exists");
  console.log(`name: ${result.name}`);
  console.log(`email: ${result.email}`);
  console.log(`password: ${result.password}`);
} else if (command === "info") {
  const result = seed_info();
  console.log("mock information loaded");
  const c = result.counts;
  console.log(`concerts: ${c.concerts}, sections: ${c.sections}, slots: ${c.slots}, orders: ${c.orders}, tickets: ${c.tickets}`);
  console.log(`admin: ${result.admin.email} / ${result.admin.password}`);
  for (const user of result.users) console.log(`${user.role}: ${user.email} / ${user.password}`);
} else if (command === "reset") {
  seed_reset();
  console.log(`database wiped: ${ENV.database_path}`);
  console.log("run npm run seed to create the admin account again");
} else {
  console.log("use: seed, seed:info or seed:reset");
  process.exit(1);
}
