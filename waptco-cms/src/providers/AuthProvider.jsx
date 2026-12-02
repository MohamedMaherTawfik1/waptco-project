"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import api, {
  getApiErrorMessage,
  refreshAuthSession,
  resetSessionExpiredFlag,
} from "@/app/api/api";
import { clearCsrfToken, setCsrfToken } from "@/lib/csrf";

const AuthContext = createContext(null);
const FOCUS_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

function toUiUser(me) {
  if (!me) return null;
  const lastSignInAt = me.lastSignInAt || me.lastSignIn || null;
  return {
    id: me.id,
    name: me.fullName,
    fullName: me.fullName,
    email: me.email,
    status: me.status,
    active: me.active !== undefined ? me.active : true,
    isCurrentAdmin: Boolean(me.isCurrentAdmin),
    lastSignIn: lastSignInAt,
    lastSignInAt,
    roles: me.roles || [],
    permissions: me.permissions || ["*"],
    csrfToken: me.csrfToken,
  };
}

export function AuthProvider({ children }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const lastRefreshRef = useRef(0);

  const applyMe = useCallback((me) => {
    const ui = toUiUser(me);
    setUser(ui);
    if (me?.csrfToken) {
      setCsrfToken(me.csrfToken);
      resetSessionExpiredFlag();
    }
    lastRefreshRef.current = Date.now();
    return ui;
  }, []);

  const refreshMe = useCallback(async () => {
    const me = await refreshAuthSession();
    return applyMe(me);
  }, [applyMe]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await refreshMe();
      } catch {
        if (!cancelled) {
          clearCsrfToken();
          setUser(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshMe]);

  // Listen for clean session expiry from api.js
  useEffect(() => {
    const handleExpired = (event) => {
      event.preventDefault();
      clearCsrfToken();
      queryClient.clear();
      setUser(null);
      const next = event.detail?.next || "/dashboard/";
      const message = event.detail?.message;
      if (message) {
        setTimeout(() => {
          toast.remove();
          toast.error(message, { id: "session-expired" });
        }, 0);
      }
      router.replace(`/login/?next=${encodeURIComponent(next)}`);
    };

    window.addEventListener("cms-session-expired", handleExpired);
    return () => window.removeEventListener("cms-session-expired", handleExpired);
  }, [queryClient, router]);

  // Keep sliding session & CSRF fresh when returning to an active tab after idle periods
  useEffect(() => {
    if (!user) return;
    const maybeRefresh = () => {
      if (document.visibilityState === "hidden") return;
      if (Date.now() - lastRefreshRef.current < FOCUS_REFRESH_INTERVAL_MS) return;
      refreshMe().catch(() => {
        // Handled cleanly by session expiry / next request
      });
    };

    document.addEventListener("visibilitychange", maybeRefresh);
    window.addEventListener("focus", maybeRefresh);
    return () => {
      document.removeEventListener("visibilitychange", maybeRefresh);
      window.removeEventListener("focus", maybeRefresh);
    };
  }, [user, refreshMe]);

  const login = useCallback(
    async (email, password) => {
      try {
        const res = await api.post("/auth/login", { email, password });
        resetSessionExpiredFlag();
        queryClient.clear();
        return applyMe(res.data?.data);
      } catch (error) {
        throw new Error(getApiErrorMessage(error, "Login failed"));
      }
    },
    [applyMe, queryClient]
  );

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // ignore
    } finally {
      clearCsrfToken();
      resetSessionExpiredFlag();
      queryClient.clear();
      setUser(null);
    }
  }, [queryClient]);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      logout,
      refreshMe,
    }),
    [user, loading, login, logout, refreshMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
