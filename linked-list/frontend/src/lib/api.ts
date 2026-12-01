import type { DeckPayload, DeckSummary, MutationPayload, Placement, SlideBody, User } from './types';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Could Not Reach The Server. Check Your Connection And Try Again.');
  }
  if (response.status === 204) return undefined as T;
  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message = (data as { error?: unknown } | null)?.error;
    if (response.status >= 500) throw new ApiError(response.status, 'Something Went Wrong On The Server. Please Try Again.');
    throw new ApiError(response.status, typeof message === 'string' ? sentence(message) : 'The Request Failed. Please Try Again.');
  }
  return data as T;
}

function sentence(message: string): string {
  const trimmed = message.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1) : 'The Request Failed. Please Try Again.';
}

export const api = {
  me: () => request<{ user: User | null }>('GET', '/api/auth/me'),
  login: (email: string, password: string) => request<{ user: User }>('POST', '/api/auth/login', { email, password }),
  logout: () => request<void>('POST', '/api/auth/logout'),
  decks: () => request<{ decks: DeckSummary[] }>('GET', '/api/decks'),
  deck: (id: number) => request<DeckPayload>('GET', `/api/decks/${id}`),
  create_deck: (input: { title: string; subtitle: string; category: string }) => request<DeckPayload>('POST', '/api/decks', input),
  update_deck: (id: number, input: { title: string; subtitle: string; category: string }) =>
    request<DeckPayload>('PATCH', `/api/decks/${id}`, input),
  delete_deck: (id: number) => request<void>('DELETE', `/api/decks/${id}`),
  add_slide: (deck_id: number, input: SlideBody, placement: Placement) =>
    request<MutationPayload>('POST', `/api/decks/${deck_id}/slides`, { ...input, placement }),
  update_slide: (id: number, input: SlideBody) => request<MutationPayload>('PATCH', `/api/slides/${id}`, input),
  move_slide: (id: number, after_id: number | null) => request<MutationPayload>('POST', `/api/slides/${id}/move`, { after_id }),
  delete_slide: (id: number) => request<MutationPayload>('DELETE', `/api/slides/${id}`),
  reverse: (deck_id: number) => request<MutationPayload>('POST', `/api/decks/${deck_id}/reverse`, {}),
};

export function error_message(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something Went Wrong. Please Try Again.';
}
