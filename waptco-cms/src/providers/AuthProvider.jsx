"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/app/api/api";
import { clearCsrfToken, setCsrfToken } from "@/lib/csrf";

const AuthContext = createContext(null);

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
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const applyMe = useCallback((me) => {
    const ui = toUiUser(me);
    setUser(ui);
    if (me?.csrfToken) setCsrfToken(me.csrfToken);
    return ui;
  }, []);

  const refreshMe = useCallback(async () => {
    const res = await api.get("/auth/me");
    return applyMe(res.data?.data);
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

  const login = useCallback(
    async (email, password) => {
      try {
        const res = await api.post("/auth/login", { email, password });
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
