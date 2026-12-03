import { env } from "./config/env.js";
import { purge_expired_sessions } from "./middleware/auth.js";
import { app } from "./app.js";

purge_expired_sessions();
setInterval(purge_expired_sessions, 60 * 60 * 1000).unref();

app.listen(env.port, env.host, () => {
  console.log(`backend listening on http://${env.host}:${env.port}`);
});
