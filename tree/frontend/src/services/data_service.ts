import type { AdminStats, LogRow, Page, Role, UserRow } from "@/types";
import { api } from "./api_client";

function query(params: Record<string, string | number | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  const text = search.toString();
  return text ? `?${text}` : "";
}

export const data_service = {
  stats: (signal?: AbortSignal) => api<AdminStats>("/admin/stats", { signal }),
  users: (params: { page: number; size: number; q?: string; role?: string; status?: string }, signal?: AbortSignal) =>
    api<Page<UserRow>>(`/users${query(params)}`, { signal }),
  create_user: (body: { first_name: string; last_name: string; email: string; role: Role; password: string }) =>
    api<{ user: UserRow }>("/users", { method: "POST", body }),
  update_user: (id: number, body: { first_name: string; last_name: string; role: Role; status: "active" | "inactive"; password?: string }) =>
    api<{ user: UserRow }>(`/users/${id}`, { method: "PATCH", body }),
  logs: (params: { page: number; size: number; q?: string; action?: string }, signal?: AbortSignal) =>
    api<Page<LogRow> & { actions: string[] }>(`/logs${query(params)}`, { signal }),
};
