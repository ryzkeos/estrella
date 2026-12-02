export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const unauthorized = (message = "Log in to continue.") => new AppError(401, "unauthorized", message);
export const forbidden = (message = "You do not have access to this action.") => new AppError(403, "forbidden", message);
export const not_found = (message = "Item not found.") => new AppError(404, "not_found", message);
export const conflict = (message: string) => new AppError(409, "conflict", message);
export const invalid = (message: string, fields?: Record<string, string>) =>
  new AppError(422, "validation_failed", message, fields);
