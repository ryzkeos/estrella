import { env } from "./config/environment.js";
import { build_app } from "./app.js";
import { db } from "./infrastructure/database/database_client.js";
import { MAINTENANCE_INTERVAL_MS } from "./shared/constants/domain.js";
import { rebuild_lines } from "./modules/tickets/queue_registry.js";
import { today_key } from "./shared/utils/time_utils.js";

function close_old_days(): void {
  db.prepare("UPDATE tickets SET status = 'cancelled', completed_at = COALESCE(completed_at, ?) WHERE business_date < ? AND status IN ('waiting','serving')").run(new Date().toISOString(), today_key());
}

close_old_days();
rebuild_lines();

const app = await build_app();
const timer = setInterval(() => {
  try {
    close_old_days();
  } catch (error) {
    app.log.error(error);
  }
}, MAINTENANCE_INTERVAL_MS);
app.addHook("onClose", async () => clearInterval(timer));

try {
  await app.listen({ port: env.port, host: env.host });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
