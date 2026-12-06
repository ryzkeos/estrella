import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import type { User } from '../lib/types';

interface AuthValue {
  user: User | null;
  is_admin: boolean;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, set_user] = useState<User | null>(null);
  const [ready, set_ready] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .me()
      .then((result) => {
        if (active) set_user(result.user);
      })
      .catch(() => {
        if (active) set_user(null);
      })
      .finally(() => {
        if (active) set_ready(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api.login(email, password);
    set_user(result.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      set_user(null);
    }
  }, []);

  const is_admin = user?.role === 'admin';
  const value = useMemo(() => ({ user, is_admin, ready, login, logout }), [user, is_admin, ready, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function use_auth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('use_auth needs an AuthProvider');
  return value;
}
