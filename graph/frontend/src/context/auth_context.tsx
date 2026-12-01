import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { http } from '../lib/api';
import type { User } from '../lib/types';

interface AuthApi {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  set_user: (user: User | null) => void;
}

const AuthContext = createContext<AuthApi | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, set_user] = useState<User | null>(null);
  const [loading, set_loading] = useState(true);

  useEffect(() => {
    let active = true;
    http
      .get<{ user: User }>('/auth/me')
      .then(result => active && set_user(result.user))
      .catch(() => active && set_user(null))
      .finally(() => active && set_loading(false));
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await http.post<{ user: User }>('/auth/login', { email, password });
    set_user(result.user);
    return result.user;
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const result = await http.post<{ user: User }>('/auth/register', { name, email, password });
    set_user(result.user);
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await http.post('/auth/logout');
    } finally {
      set_user(null);
    }
  }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout, set_user }), [user, loading, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function use_auth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('use_auth must be used inside AuthProvider');
  return context;
}
