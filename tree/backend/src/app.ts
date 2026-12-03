import cookie_parser from "cookie-parser";
import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import { load_user } from "./middleware/auth.js";
import { admin_router } from "./routes/admin.js";
import { auth_router } from "./routes/auth.js";
import { avatars_router } from "./routes/avatars.js";
import { logs_router } from "./routes/logs.js";
import { summaries_router } from "./routes/summaries.js";
import { tree_router } from "./routes/tree.js";
import { users_router } from "./routes/users.js";
import { AppError } from "./utils/errors.js";

export const app = express();

app.disable("x-powered-by");
app.set("trust proxy", true);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookie_parser());
app.use(load_user);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", auth_router);
app.use("/api/avatars", avatars_router);
app.use("/api/users", users_router);
app.use("/api/logs", logs_router);
app.use("/api/admin", admin_router);
app.use("/api", tree_router);
app.use("/api", summaries_router);

app.use("/api", (_req, _res, next) => {
  next(new AppError(404, "not_found", "This Endpoint Was Not Found."));
});

const error_handler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.status).json({ error: { code: error.code, message: error.message, fields: error.fields } });
    return;
  }
  const status = (error as { status?: number })?.status;
  if (status === 400 || (error as { type?: string })?.type === "entity.parse.failed") {
    res.status(400).json({ error: { code: "bad_request", message: "The Request Could Not Be Read." } });
    return;
  }
  if (status === 413) {
    res.status(413).json({ error: { code: "too_large", message: "The File Is Too Large. Use An Image Under 2 MB." } });
    return;
  }
  console.error("unhandled error:", error instanceof Error ? error.message : "unknown");
  res.status(500).json({ error: { code: "server_error", message: "Something Went Wrong On The Server. Try Again Soon." } });
};
app.use(error_handler);
