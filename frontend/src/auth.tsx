import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, loadSession, saveSession, setSessionExpiredHandler, type Session, type User } from './api';

interface Auth {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(loadSession);

  const logout = useCallback(() => {
    saveSession(null);
    setSession(null);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const next = await api.auth.login(email, password);
    saveSession(next);
    setSession(next);
  }, []);

  useEffect(() => setSessionExpiredHandler(logout), [logout]);

  const value = useMemo(() => ({ user: session?.user ?? null, login, logout }), [session, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return auth;
}

// For pages that only render behind RequireAuth, where a signed-in user is guaranteed.
export function useUser(): User {
  const { user } = useAuth();
  if (!user) {
    throw new Error('useUser must be used behind RequireAuth.');
  }
  return user;
}
