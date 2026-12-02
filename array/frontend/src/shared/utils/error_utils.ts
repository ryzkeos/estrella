import { ApiError } from "@/services/api_service";

export function apply_api_error(error: unknown, set_errors: (fields: Record<string, string>) => void, notify: (message: string) => void) {
  if (error instanceof ApiError) {
    if (Object.keys(error.fields).length) set_errors(error.fields);
    else notify(error.message);
    return;
  }
  notify("Something Went Wrong. Try Again Later");
}
