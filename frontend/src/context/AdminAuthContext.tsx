// Who is signed in to the admin portal, and what they may do.
// The backend enforces every permission; `can()` only hides buttons a user could not use.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { adminAuthApi } from "../api/adminApi";
import { tokenStore } from "../auth/tokenStore";
import type { AdminMe, LoginResponse, Permission } from "../types/admin";

interface AdminAuthValue {
  user: AdminMe | null;
  loading: boolean; // true while checking a saved token on first load
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  /** After a password change the backend returns a new token. */
  startSession: (session: LoginResponse) => void;
  can: (permission: Permission) => boolean;
}

const AdminAuthContext = createContext<AdminAuthValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminMe | null>(null);
  const [loading, setLoading] = useState(() => tokenStore.get() !== null);

  // Restore the session from a saved token
  useEffect(() => {
    if (!tokenStore.get()) return;
    let cancelled = false;
    adminAuthApi
      .me()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => {
        tokenStore.clear();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Any 401 from the API clears the token: sign out here too.
  useEffect(() => {
    return tokenStore.subscribe((token) => {
      if (token === null) setUser(null);
    });
  }, []);

  const startSession = useCallback((session: LoginResponse) => {
    tokenStore.set(session.access_token);
    setUser(session.user);
  }, []);

  const login = useCallback(
    async (username: string, password: string) => {
      startSession(await adminAuthApi.login(username, password));
    },
    [startSession],
  );

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const value = useMemo<AdminAuthValue>(
    () => ({
      user,
      loading,
      login,
      logout,
      startSession,
      can: (permission) => user?.permissions.includes(permission) ?? false,
    }),
    [user, loading, login, logout, startSession],
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth(): AdminAuthValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used inside <AdminAuthProvider>");
  return ctx;
}
