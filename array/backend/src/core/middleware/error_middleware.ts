import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { ApplicationError } from "../errors/application_error";

export function not_found_middleware(_req: Request, res: Response) {
  res.status(404).json({ error: { code: "not_found", message: "Route Not Found" } });
}

export function error_middleware(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fields[key]) fields[key] = issue.message;
    }
    res.status(400).json({ error: { code: "validation_error", message: "Check The Highlighted Fields", fields } });
    return;
  }
  if (error instanceof ApplicationError) {
    res.status(error.status).json({ error: { code: error.code, message: error.message, fields: error.fields } });
    return;
  }
  const message = error instanceof Error ? error.message : "";
  if (message.includes("UNIQUE constraint failed")) {
    res.status(409).json({ error: { code: "duplicate", message: "A Record With This Value Already Exists" } });
    return;
  }
  console.error(error);
  res.status(500).json({ error: { code: "server_error", message: "Something Went Wrong. Try Again Later" } });
}
