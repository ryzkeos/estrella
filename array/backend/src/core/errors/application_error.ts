export class ApplicationError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const not_found = (what: string) => new ApplicationError(404, "not_found", `${what} Not Found`);
export const conflict = (message: string, code = "conflict") => new ApplicationError(409, code, message);
export const bad_request = (message: string, fields?: Record<string, string>) =>
  new ApplicationError(400, "validation_error", message, fields);
