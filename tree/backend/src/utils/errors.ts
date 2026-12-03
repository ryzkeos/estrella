export class AppError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const not_found = (label = "Item") => new AppError(404, "not_found", `${label} Was Not Found.`);
export const forbidden = (message = "You Do Not Have Permission To Do This.") =>
  new AppError(403, "forbidden", message);
