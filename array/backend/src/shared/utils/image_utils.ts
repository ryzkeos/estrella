import { bad_request } from "../../core/errors/application_error";

const IMAGE_PATTERN = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;

function matches_type(type: string, bytes: Buffer): boolean {
  if (type === "image/png") return bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  if (type === "image/jpeg") return bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  return bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
}

export function parse_image_data_url(value: string, max_bytes: number): { type: string; bytes: Uint8Array } {
  const match = IMAGE_PATTERN.exec(value);
  if (!match) throw bad_request("Use A PNG, JPEG Or WebP Image", { image: "Use A PNG, JPEG Or WebP Image" });
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length === 0 || bytes.length > max_bytes) {
    throw bad_request("Image Is Too Large", { image: `Use An Image Under ${Math.round(max_bytes / 1024)} KB` });
  }
  if (!matches_type(match[1], bytes)) throw bad_request("Image Is Not Valid", { image: "The File Is Not A Valid Image" });
  return { type: match[1], bytes: new Uint8Array(bytes) };
}
