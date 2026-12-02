import { Router } from "express";
import { z } from "zod";
import { query_one, run } from "../../infrastructure/database/database_connection";
import { bad_request, not_found } from "../../core/errors/application_error";
import { require_auth } from "../../core/middleware/authentication_middleware";
import { client_ip } from "../../shared/utils/route_utils";
import { write_audit } from "../audit/audit_service";

const MAX_AVATAR_BYTES = 400 * 1024;
const AVATAR_PATTERN = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;

const profile_schema = z.object({
  full_name: z.string().trim().min(2, "Enter Your Full Name").max(120, "Use At Most 120 Characters"),
  email: z.string().trim().email("Enter A Valid Email").max(120).optional().nullable().or(z.literal("")).transform((v) => v || null),
  phone: z.string().trim().max(20, "Use At Most 20 Characters").regex(/^[0-9+\- ]*$/, "Use Digits Only").optional().nullable().transform((v) => v || null),
});

const avatar_schema = z.object({ image: z.string().min(1, "Choose An Image") });

function matches_type(type: string, bytes: Buffer): boolean {
  if (type === "image/png") return bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  if (type === "image/jpeg") return bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  return bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
}

export const profile_router = Router();
profile_router.use(require_auth);

profile_router.patch("/", (req, res) => {
  const body = profile_schema.parse(req.body);
  const user_id = req.user!.id;
  if (body.email) {
    const taken = query_one<{ id: number }>("SELECT id FROM users WHERE email = ? AND id <> ?", body.email, user_id);
    if (taken) throw bad_request("Email Is Already Used", { email: "This Email Is Already Used" });
  }
  run("UPDATE users SET full_name = ?, email = ?, phone = ?, updated_at = ? WHERE id = ?", body.full_name, body.email, body.phone, new Date().toISOString(), user_id);
  write_audit(user_id, "profile_updated", "user", user_id, null, client_ip(req));
  res.json({ data: { ok: true } });
});

profile_router.put("/avatar", (req, res) => {
  const { image } = avatar_schema.parse(req.body);
  const match = AVATAR_PATTERN.exec(image);
  if (!match) throw bad_request("Use A PNG, JPEG Or WebP Image", { image: "Use A PNG, JPEG Or WebP Image" });
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length === 0 || bytes.length > MAX_AVATAR_BYTES) throw bad_request("Image Is Too Large", { image: "Use An Image Under 400 KB" });
  if (!matches_type(match[1], bytes)) throw bad_request("Image Is Not Valid", { image: "The File Is Not A Valid Image" });
  const user_id = req.user!.id;
  const stamp = new Date().toISOString();
  run("UPDATE users SET avatar = ?, avatar_type = ?, avatar_updated_at = ?, updated_at = ? WHERE id = ?", new Uint8Array(bytes), match[1], stamp, stamp, user_id);
  write_audit(user_id, "avatar_updated", "user", user_id, null, client_ip(req));
  res.json({ data: { avatar_version: stamp } });
});

profile_router.delete("/avatar", (req, res) => {
  const user_id = req.user!.id;
  run("UPDATE users SET avatar = NULL, avatar_type = NULL, avatar_updated_at = NULL, updated_at = ? WHERE id = ?", new Date().toISOString(), user_id);
  write_audit(user_id, "avatar_removed", "user", user_id, null, client_ip(req));
  res.json({ data: { ok: true } });
});

profile_router.get("/avatar", (req, res) => {
  const row = query_one<{ avatar: Uint8Array | null; avatar_type: string | null }>("SELECT avatar, avatar_type FROM users WHERE id = ?", req.user!.id);
  if (!row?.avatar || !row.avatar_type) throw not_found("Avatar");
  res.setHeader("Content-Type", row.avatar_type);
  res.setHeader("Cache-Control", "private, max-age=86400");
  res.setHeader("Content-Security-Policy", "default-src 'none'");
  res.send(Buffer.from(row.avatar));
});
