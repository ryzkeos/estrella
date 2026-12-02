const API_BASE = process.env.NEXT_PUBLIC_API_URL || "/api";
const TIMEOUT_MS = 15000;

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public fields: Record<string, string> = {}) {
    super(message);
  }
}

interface Options {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
}

async function send(path: string, options: Options): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  options.signal?.addEventListener("abort", () => controller.abort());
  try {
    return await fetch(`${API_BASE}${path}`, {
      method: options.method ?? "GET",
      credentials: "include",
      headers: options.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    const offline = typeof navigator !== "undefined" && !navigator.onLine;
    throw new ApiError(0, "network", offline ? "You Are Offline. Connect To The Network And Retry" : "Cannot Reach The Server. Check The Connection And Retry");
  } finally {
    clearTimeout(timer);
  }
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const response = await send(path, options);
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const info = payload?.error;
    if (response.status === 401 && !path.startsWith("/auth/")) window.dispatchEvent(new Event("auth_expired"));
    throw new ApiError(response.status, info?.code ?? "unknown", info?.message ?? "Something Went Wrong. Try Again Later", info?.fields ?? {});
  }
  return payload as T;
}

export async function api_data<T>(path: string, options: Options = {}): Promise<T> {
  return (await api<{ data: T }>(path, options)).data;
}

export function query_string(params: Record<string, string | number | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  const text = search.toString();
  return text ? `?${text}` : "";
}

export function avatar_src(version: string): string {
  return `${API_BASE}/profile/avatar?v=${encodeURIComponent(version)}`;
}

export function poster_src(concert_id: number, version: string): string {
  return `${API_BASE}/concerts/${concert_id}/poster?v=${encodeURIComponent(version)}`;
}
