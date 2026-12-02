import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError, api_get, api_post } from "@/services/api_service";
import type { SessionUser } from "@/types/models";

interface AuthValue {
  user: SessionUser | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<SessionUser>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, set_user] = useState<SessionUser | null>(null);
  const [ready, set_ready] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const result = await api_get<{ user: SessionUser }>("/auth/me");
      set_user(result.user);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 0) set_user(null);
    } finally {
      set_ready(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<AuthValue>(
    () => ({
      user,
      ready,
      refresh,
      login: async (email, password) => {
        const result = await api_post<{ user: SessionUser }>("/auth/login", { email, password });
        set_user(result.user);
        return result.user;
      },
      logout: async () => {
        try {
          await api_post("/auth/logout");
        } finally {
          set_user(null);
        }
      },
    }),
    [user, ready, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function use_auth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("use_auth needs AuthProvider");
  return value;
}
