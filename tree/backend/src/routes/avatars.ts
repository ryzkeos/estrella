import { Router } from "express";
import { get_one } from "../db/connection.js";
import { require_auth } from "../middleware/auth.js";
import type { AuthUser } from "../types.js";
import { forbidden, not_found } from "../utils/errors.js";
import { int_param } from "../utils/helpers.js";

export const avatars_router = Router();

avatars_router.get("/:id", require_auth, (req, res) => {
  const viewer = req.user as AuthUser;
  const id = int_param(req, "id");
  if (viewer.id !== id && viewer.role !== "admin") throw forbidden();
  const row = get_one<{ avatar: Buffer | null; avatar_type: string | null }>("SELECT avatar, avatar_type FROM users WHERE id = ?", id);
  if (!row || !row.avatar || !row.avatar_type) throw not_found("Photo");
  res.set({
    "Content-Type": row.avatar_type,
    "Content-Length": String(row.avatar.length),
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, max-age=3600",
  });
  res.send(row.avatar);
});
