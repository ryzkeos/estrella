import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function hash_password(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export function verify_password(password: string, stored: string): boolean {
  const [salt_hex, hash_hex] = stored.split(":");
  if (!salt_hex || !hash_hex) return false;
  const expected = Buffer.from(hash_hex, "hex");
  const actual = scryptSync(password, Buffer.from(salt_hex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}
