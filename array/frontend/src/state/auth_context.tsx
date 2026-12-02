"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api_data } from "@/services/api_service";
import type { Profile } from "@/types/api";

interface AuthValue {
  user: Profile | null;
  status: "loading" | "guest" | "authenticated";
  login: (username: string, password: string) => Promise<void>;
  register: (full_name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, set_user] = useState<Profile | null>(null);
  const [status, set_status] = useState<AuthValue["status"]>("loading");

  const refresh = useCallback(async () => {
    try {
      const profile = await api_data<Profile>("/auth/me");
      set_user(profile);
      set_status("authenticated");
    } catch {
      set_user(null);
      set_status("guest");
    }
  }, []);

  useEffect(() => {
    refresh();
    const on_expired = () => { set_user(null); set_status("guest"); };
    window.addEventListener("auth_expired", on_expired);
    return () => window.removeEventListener("auth_expired", on_expired);
  }, [refresh]);

  const login = useCallback(async (username: string, password: string) => {
    const profile = await api_data<Profile>("/auth/login", { method: "POST", body: { username, password } });
    set_user(profile);
    set_status("authenticated");
  }, []);

  const register = useCallback(async (full_name: string, email: string, password: string) => {
    const profile = await api_data<Profile>("/auth/register", { method: "POST", body: { full_name, email, password } });
    set_user(profile);
    set_status("authenticated");
  }, []);

  const logout = useCallback(async () => {
    await api_data("/auth/logout", { method: "POST" }).catch(() => undefined);
    set_user(null);
    set_status("guest");
  }, []);

  const value = useMemo(() => ({ user, status, login, register, logout, refresh }), [user, status, login, register, logout, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function use_auth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("use_auth needs AuthProvider");
  return value;
}
