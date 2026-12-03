import { z } from "zod";
import { AppError } from "./errors.js";

export function parse<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join(".") || "form";
    if (!(key in fields)) fields[key] = issue.message;
  }
  throw new AppError(422, "validation_failed", "Check The Highlighted Fields And Try Again.", fields);
}

export const text = (label: string, max = 200) =>
  z
    .string(`${label} is required.`)
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} must be ${max} characters or less.`);

export const optional_text = (label: string, max = 1000) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or less.`)
    .nullish()
    .transform((value) => (value ? value : null));

export const password_rule = z
  .string("Password is required.")
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be 72 characters or less.")
  .regex(/[A-Za-z]/, "Password must include a letter.")
  .regex(/[0-9]/, "Password must include a number.");

export const email_rule = z
  .string("Email is required.")
  .trim()
  .toLowerCase()
  .max(120, "Email must be 120 characters or less.")
  .pipe(z.email("Enter a valid email address."));

export const iso_date = z.iso.datetime({ offset: true, error: "Enter a valid date and time." });
