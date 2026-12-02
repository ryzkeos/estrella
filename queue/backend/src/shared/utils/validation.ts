import { z } from "zod";
import { invalid } from "../../core/errors/application_error.js";

export function parse_input<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
  const result = schema.safeParse(data ?? {});
  if (result.success) return result.data;
  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join(".") || "form";
    if (!(key in fields)) fields[key] = issue.message;
  }
  throw invalid("Some fields need attention.", fields);
}

export const text_field = (label: string, min = 1, max = 120) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(min, `${label} is required.`)
    .max(max, `${label} must be ${max} characters or less.`);

export const optional_text = (label: string, max = 500) =>
  z
    .string({ error: `${label} must be text.` })
    .trim()
    .max(max, `${label} must be ${max} characters or less.`)
    .nullish()
    .transform((value) => (value ? value : null));

export const email_field = z
  .string({ error: "Email is required." })
  .trim()
  .toLowerCase()
  .email("Enter a valid email.")
  .max(160, "Email is too long.");

export const password_field = z
  .string({ error: "Password is required." })
  .min(8, "Password needs at least 8 characters.")
  .max(100, "Password is too long.")
  .refine((value) => /[A-Za-z]/.test(value) && /\d/.test(value), "Password needs a letter and a number.");

export const id_param = z.coerce.number({ error: "Id is not valid." }).int().positive("Id is not valid.");

export const phone_field = z
  .string({ error: "Phone must be text." })
  .trim()
  .regex(/^[+0-9()\-\s]{7,20}$/, "Enter a valid phone number.")
  .nullish()
  .transform((value) => (value ? value : null));
