export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
    public details?: Record<string, string>,
  ) {
    super(message);
  }
}

const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';

async function parse(response: Response) {
  const text = await response.text();
  let body: any = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }
  if (!response.ok) {
    const message = response.status >= 500 ? FALLBACK_MESSAGE : body?.message || FALLBACK_MESSAGE;
    throw new ApiError(body?.code || 'REQUEST_FAILED', message, response.status, body?.details);
  }
  return body;
}

async function send<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, { credentials: 'include', ...init });
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error;
    throw new ApiError('NETWORK_ERROR', 'Cannot reach the server. Check your connection and try again.', 0);
  }
  return parse(response);
}

const json_init = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body),
});

export const http = {
  get: <T>(path: string, signal?: AbortSignal) => send<T>(path, { signal }),
  post: <T>(path: string, body?: unknown) => send<T>(path, json_init('POST', body)),
  put: <T>(path: string, body?: unknown) => send<T>(path, json_init('PUT', body)),
  patch: <T>(path: string, body?: unknown) => send<T>(path, json_init('PATCH', body)),
  delete: <T>(path: string) => send<T>(path, { method: 'DELETE' }),
  upload: <T>(path: string, field: string, file: File) => {
    const form = new FormData();
    form.append(field, file);
    return send<T>(path, { method: 'POST', body: form });
  },
};

export function query_string(params: Record<string, string | number | boolean | string[] | undefined | null>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '' || value === false) continue;
    if (Array.isArray(value)) {
      if (value.length > 0) search.set(key, value.join(','));
    } else {
      search.set(key, String(value));
    }
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

export function error_message(error: unknown): string {
  return error instanceof ApiError ? error.message : FALLBACK_MESSAGE;
}
