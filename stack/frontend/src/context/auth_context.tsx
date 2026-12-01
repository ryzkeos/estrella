import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, set_unauthorized_handler } from '../lib/api';
import type { AppUser } from '../lib/types';

interface AuthState {
  user: AppUser | null;
  is_admin: boolean;
  is_ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  upload_avatar: (file: File) => Promise<void>;
  remove_avatar: () => Promise<void>;
  update_profile: (payload: { name: string; email: string; current_password?: string; new_password?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, set_user] = useState<AppUser | null>(null);
  const [is_ready, set_is_ready] = useState(false);

  useEffect(() => {
    let is_current = true;
    api
      .get_session()
      .then((session) => {
        if (is_current) set_user(session.user);
      })
      .catch(() => {
        if (is_current) set_user(null);
      })
      .finally(() => {
        if (is_current) set_is_ready(true);
      });
    set_unauthorized_handler(() => set_user(null));
    return () => {
      is_current = false;
      set_unauthorized_handler(null);
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const session = await api.login(email, password);
    set_user(session.user);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const session = await api.register(name, email, password);
    set_user(session.user);
  }, []);

  const update_profile = useCallback(
    async (payload: { name: string; email: string; current_password?: string; new_password?: string }) => {
      const session = await api.update_profile(payload);
      set_user(session.user);
    },
    [],
  );

  const upload_avatar = useCallback(async (file: File) => {
    const session = await api.upload_avatar(file);
    set_user(session.user);
  }, []);

  const remove_avatar = useCallback(async () => {
    const session = await api.remove_avatar();
    set_user(session.user);
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    set_user(null);
  }, []);

  const value = useMemo(
    () => ({ user, is_admin: user?.role === 'admin', is_ready, login, register, logout, update_profile, upload_avatar, remove_avatar }),
    [user, is_ready, login, register, logout, update_profile, upload_avatar, remove_avatar],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function use_auth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('use_auth must be used inside AuthProvider');
  return context;
}
