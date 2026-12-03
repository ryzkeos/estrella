"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { set_unauthorized_handler } from "@/services/api_client";
import { auth_service } from "@/services/auth_service";
import type { User } from "@/types";

interface AuthValue {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (body: { first_name: string; last_name: string; email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  set_user: (user: User) => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, set_user_state] = useState<User | null>(null);
  const [ready, set_ready] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    auth_service
      .me(controller.signal)
      .then((result) => set_user_state(result.user))
      .catch(() => set_user_state(null))
      .finally(() => {
        if (!controller.signal.aborted) set_ready(true);
      });
    set_unauthorized_handler(() => set_user_state(null));
    return () => {
      controller.abort();
      set_unauthorized_handler(null);
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await auth_service.login({ email, password });
    set_user_state(result.user);
  }, []);

  const signup = useCallback(async (body: { first_name: string; last_name: string; email: string; password: string }) => {
    const result = await auth_service.signup(body);
    set_user_state(result.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await auth_service.logout();
    } finally {
      set_user_state(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, ready, login, signup, logout, set_user: set_user_state }),
    [user, ready, login, signup, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function use_auth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("use_auth needs AuthProvider");
  return value;
}
