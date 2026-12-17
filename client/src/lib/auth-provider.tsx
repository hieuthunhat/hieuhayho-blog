import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api } from '@/lib/api';

type AuthCtx = {
  isAdmin: boolean;
  loading: boolean;
  /** Exchange a Google ID token (from Sign in with Google) for the admin session cookie. */
  login: (googleCredential: string) => Promise<void>;
  /** Local dev only: sign in without Google (API allows it only on the emulator). */
  devLogin: () => Promise<void>;
  logout: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await api.auth.me();
        if (!cancelled) setIsAdmin(r.admin);
      } catch {
        if (!cancelled) setIsAdmin(false);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = async (googleCredential: string) => {
    await api.auth.google(googleCredential);
    setIsAdmin(true);
  };

  const devLogin = async () => {
    await api.auth.dev();
    setIsAdmin(true);
  };

  const logout = async () => {
    await api.auth.logout();
    setIsAdmin(false);
  };

  return <Ctx.Provider value={{ isAdmin, loading, login, devLogin, logout }}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be inside <AuthProvider>');
  return v;
}
