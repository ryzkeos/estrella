const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "/api").replace(/\/$/, "");
const TIMEOUT_MS = 15000;

export class ApiError extends Error {
  status: number;
  code: string;
  fields: Record<string, string>;

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

let unauthorized_handler: (() => void) | null = null;

export function set_unauthorized_handler(handler: (() => void) | null) {
  unauthorized_handler = handler;
}

function generic_message(status: number): string {
  if (status === 401) return "Your Session Ended. Log In Again To Continue.";
  if (status === 403) return "You Do Not Have Permission To Do This.";
  if (status === 404) return "This Item Was Not Found.";
  if (status === 429) return "Too Many Requests. Wait A Moment And Try Again.";
  return "Something Went Wrong. Try Again Soon.";
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  file?: Blob;
  signal?: AbortSignal;
}

export function avatar_url(id: number, version: string): string {
  return `${API_BASE}/avatars/${id}?v=${encodeURIComponent(version)}`;
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  let timed_out = false;
  const timer = setTimeout(() => {
    timed_out = true;
    controller.abort();
  }, TIMEOUT_MS);
  const forward = () => controller.abort();
  options.signal?.addEventListener("abort", forward);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? "GET",
      credentials: "include",
      headers: options.file ? { "Content-Type": options.file.type } : options.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: options.file ?? (options.body !== undefined ? JSON.stringify(options.body) : undefined),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const error = data?.error;
      if (response.status === 401 && !path.startsWith("/auth/")) unauthorized_handler?.();
      const message = error?.code && response.status < 500 ? String(error.message) : generic_message(response.status);
      throw new ApiError(response.status, error?.code ?? "error", message, error?.fields ?? {});
    }
    return data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (options.signal?.aborted) throw error;
    if (timed_out) throw new ApiError(0, "timeout", "The Server Took Too Long To Answer. Try Again.");
    throw new ApiError(0, "network", "Cannot Reach The Server. Check Your Connection And Try Again.");
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", forward);
  }
}

export function to_api_error(error: unknown): ApiError {
  return error instanceof ApiError ? error : new ApiError(0, "unknown", "Something Went Wrong. Try Again Soon.");
}
