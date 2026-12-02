import { API_BASE } from "@/config/app_config";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

const NETWORK_MESSAGE = "Cannot reach the server. Check your connection and try again.";

export async function api_request<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: "include",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "network", NETWORK_MESSAGE);
  }
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const error = (payload as { error?: { code?: string; message?: string; fields?: Record<string, string> } } | null)?.error;
    const message = response.status >= 500 ? "Something went wrong. Try again." : error?.message ?? "The request failed. Try again.";
    throw new ApiError(response.status, error?.code ?? "unknown", message, error?.fields ?? {});
  }
  return payload as T;
}

export const api_get = <T,>(path: string, signal?: AbortSignal) => api_request<T>("GET", path, undefined, signal);
export const api_post = <T,>(path: string, body?: unknown) => api_request<T>("POST", path, body ?? {});
export const api_put = <T,>(path: string, body?: unknown) => api_request<T>("PUT", path, body ?? {});
export const api_patch = <T,>(path: string, body?: unknown) => api_request<T>("PATCH", path, body ?? {});

export function query_string(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}
