import type { User } from "@/types";
import { api } from "./api_client";

export const auth_service = {
  me: (signal?: AbortSignal) => api<{ user: User }>("/auth/me", { signal }),
  login: (body: { email: string; password: string }) => api<{ user: User }>("/auth/login", { method: "POST", body }),
  signup: (body: { first_name: string; last_name: string; email: string; password: string }) =>
    api<{ user: User }>("/auth/signup", { method: "POST", body }),
  logout: () => api<{ ok: true }>("/auth/logout", { method: "POST" }),
  update_profile: (body: { first_name: string; last_name: string }) =>
    api<{ user: User }>("/auth/me", { method: "PATCH", body }),
  upload_avatar: (file: Blob) => api<{ user: User }>("/auth/avatar", { method: "PUT", file }),
  remove_avatar: () => api<{ user: User }>("/auth/avatar", { method: "DELETE" }),
  change_password: (body: { current_password: string; new_password: string }) =>
    api<{ ok: true }>("/auth/password", { method: "POST", body }),
};
