import type { Request } from "express";
import { AppError, not_found } from "./errors.js";

export const now_iso = () => new Date().toISOString();

export function int_param(req: Request, name: string): number {
  const value = Number(req.params[name]);
  if (!Number.isInteger(value) || value < 1) throw not_found();
  return value;
}

export function page_params(req: Request, default_size = 20) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const size = Math.min(100, Math.max(1, Number(req.query.size) || default_size));
  return { page, size, offset: (page - 1) * size };
}

export function text_query(req: Request, name: string): string {
  const value = req.query[name];
  return typeof value === "string" ? value.trim().slice(0, 100) : "";
}

export function like(value: string): string {
  return `%${value.replace(/[%_\\]/g, (char) => `\\${char}`)}%`;
}

export function assert_found<T>(value: T | undefined | null, label?: string): T {
  if (value === undefined || value === null) throw not_found(label);
  return value;
}

export function bad_request(message: string): never {
  throw new AppError(400, "bad_request", message);
}
