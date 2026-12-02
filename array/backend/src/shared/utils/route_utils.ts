import type { Request } from "express";
import { bad_request } from "../../core/errors/application_error";

export function parse_id(value: unknown, label = "Id"): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw bad_request(`${label} Is Invalid`);
  return id;
}

export function parse_page(req: Request) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const page_size = Math.min(100, Math.max(1, Number(req.query.page_size) || 20));
  return { page, page_size, offset: (page - 1) * page_size };
}

export function client_ip(req: Request): string {
  return req.ip ?? "unknown";
}

export function normalize_plate(value: string): string {
  return value.replace(/\s+/g, "").toUpperCase();
}
