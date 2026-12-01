import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getStoredToken, onUnauthorized, setStoredToken } from '../api/client';
import * as api from '../api/endpoints';
import { getErrorMessage, getErrorStatus } from '../api/errors';
import type { Role, User } from '../api/types';

interface AuthState {
  user: User | null;
  /** True while we validate a token restored from localStorage on first load. */
  initializing: boolean;
  /** Set when the stored token could not be checked (API unreachable); the token is kept. */
  restoreError: string | null;
  retryRestore: () => void;
  login: (username: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState<boolean>(() => Boolean(getStoredToken()));
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoreAttempt, setRestoreAttempt] = useState(0);

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setRestoreError(null);
    queryClient.clear();
  }, [queryClient]);

  // Restore the session from a stored token (again on each retry).
  useEffect(() => {
    if (!getStoredToken()) {
      setInitializing(false);
      return;
    }
    let cancelled = false;
    setInitializing(true);
    setRestoreError(null);
    api
      .fetchMe()
      .then((me) => !cancelled && setUser(me))
      .catch((error: unknown) => {
        // A 401 means the token is invalid; the client interceptor already cleared the session.
        // Anything else (offline, timeout, 5xx while a sleeping free-tier API wakes up) keeps the
        // token so the user can retry instead of being logged out.
        if (!cancelled && getErrorStatus(error) !== 401) setRestoreError(getErrorMessage(error));
      })
      .finally(() => !cancelled && setInitializing(false));
    return () => {
      cancelled = true;
    };
  }, [restoreAttempt]);

  const retryRestore = useCallback(() => setRestoreAttempt((attempt) => attempt + 1), []);

  // Any 401 from the API (token revoked, user deactivated) drops the session; RequireAuth then redirects.
  useEffect(() => onUnauthorized(clearSession), [clearSession]);

  const login = useCallback(
    async (username: string, password: string) => {
      const result = await api.login(username, password);
      queryClient.clear();
      setStoredToken(result.token);
      setRestoreError(null);
      setUser(result.user);
      return result.user;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Token may already be invalid; logging out locally is what matters.
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const hasRole = useCallback((...roles: Role[]) => Boolean(user && roles.includes(user.role)), [user]);

  const value = useMemo(
    () => ({ user, initializing, restoreError, retryRestore, login, logout, hasRole }),
    [user, initializing, restoreError, retryRestore, login, logout, hasRole],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>.');
  return ctx;
}

/** Role helpers so permission rules live in one place. */
export const OPERATOR_ROLES: Role[] = ['TECHNICIAN', 'ADMIN'];
export const DASHBOARD_ROLES: Role[] = ['AUDITOR', 'ADMIN'];
export const ADMIN_ROLES: Role[] = ['ADMIN'];
