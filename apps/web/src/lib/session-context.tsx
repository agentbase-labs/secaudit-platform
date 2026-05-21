'use client';

/**
 * SessionProvider — explicit, app-boot session bootstrap.
 *
 * Why this exists:
 *   The access token lives in JS memory (`api-client.ts`). On a hard refresh
 *   it is gone, but the `cs_session` marker cookie keeps the edge middleware
 *   convinced the user is logged-in, so protected pages start rendering and
 *   fire requests with no Authorization header. The client *does* recover
 *   on 401 via silent-refresh, but components have already painted in a
 *   logged-out state — UX is messy and admins land on the wrong route.
 *
 *   This provider runs *once* on app boot, calls `/auth/refresh` to prime
 *   the in-memory access token, then `/auth/me` to fetch the user. While
 *   bootstrapping, protected layouts render a small `Loading…` instead of
 *   their (logged-out) skeletons, and stop thrashing through 401→refresh→
 *   retry on every component.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { PublicUser } from '@cs-platform/shared';
import { apiBaseUrl, apiFetch, setAccessToken } from './api-client';
import { setSessionMarker, clearSessionMarker } from './auth';

export type SessionUser = PublicUser;

interface SessionContextValue {
  user: SessionUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setUser: (user: SessionUser | null) => void;
  refresh: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

function hasSessionMarker(): boolean {
  if (typeof document === 'undefined') return false;
  return document.cookie.split(';').some((c) => c.trim().startsWith('cs_session='));
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const bootstrap = useCallback(async () => {
    if (!hasSessionMarker()) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const refreshRes = await fetch(`${apiBaseUrl()}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!refreshRes.ok) throw new Error('refresh failed');
      const body = (await refreshRes.json()) as { accessToken?: string };
      if (!body.accessToken) throw new Error('refresh returned no accessToken');
      setAccessToken(body.accessToken);
      // Refresh succeeded → keep the marker fresh so the edge middleware
      // continues treating this browser as logged-in.
      setSessionMarker();
      const me = await apiFetch<SessionUser>('/auth/me');
      setUser(me);
    } catch {
      setAccessToken(null);
      clearSessionMarker();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  return (
    <SessionContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        setUser,
        refresh: bootstrap,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within SessionProvider');
  return ctx;
}
