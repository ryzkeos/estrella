import { ApiError } from "@/services/api_service";

export function apply_api_error(error: unknown, set_fields: (fields: Record<string, string>) => void, notify: (message: string, kind: "error") => void): void {
  if (error instanceof ApiError) {
    const has_fields = Object.keys(error.fields).length > 0;
    set_fields(error.fields);
    if (!has_fields || error.fields.form || error.fields.profile) notify(error.fields.profile ?? error.message, "error");
    return;
  }
  notify("Something went wrong. Try again.", "error");
}

export function error_message(error: unknown): string {
  return error instanceof ApiError ? error.message : "Something went wrong. Try again.";
}

export const STATUS_LABELS: Record<string, string> = {
  not_open_yet: "Opens Soon",
  open: "Open",
  closed: "Closed",
  full: "Sold Out",
  unavailable: "Not Available",
};
