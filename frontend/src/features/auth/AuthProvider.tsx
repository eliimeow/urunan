"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ApiError } from "@/lib/errors";
import { getStoredToken, setStoredToken } from "@/lib/token-storage";
import type { User } from "@/types";
import * as authApi from "./api";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  /** Pengguna keluar sendiri, bukan karena sesinya habis. */
  loggedOut: boolean;
  /** Melempar error bila data penggunanya gagal dimuat. */
  loginWithToken: (token: string) => Promise<void>;
  /** Memuat ulang data pengguna; data lama tetap dipakai bila gagal. */
  refreshUser: () => Promise<void>;
  /** Mengganti data pengguna di sesi tanpa memuat ulang dari server. */
  updateUser: (user: User) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggedOut, setLoggedOut] = useState(false);

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setToken(null);
  }, []);

  const loadUser = useCallback(async () => {
    const storedToken = getStoredToken();
    try {
      setUser(storedToken ? await authApi.getCurrentUser() : null);
      setToken(storedToken);
      if (storedToken) setLoggedOut(false);
    } catch (error) {
      // Gangguan sesaat, misalnya server sedang dinyalakan ulang, tidak boleh mengeluarkan pengguna
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) clearSession();
      throw error;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  const refreshUser = useCallback(() => loadUser().catch(() => {}), [loadUser]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const loginWithToken = useCallback(
    async (newToken: string) => {
      setStoredToken(newToken);
      setLoading(true);
      await loadUser();
    },
    [loadUser]
  );

  const logout = useCallback(async () => {
    try {
      if (token) {
        await authApi.logout();
      }
    } catch {
      // ignore logout error
    } finally {
      setLoggedOut(true);
      clearSession();
    }
  }, [token, clearSession]);

  return (
    <AuthContext.Provider value={{ user, token, loading, loggedOut, loginWithToken, refreshUser, updateUser: setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus digunakan di dalam AuthProvider");
  return ctx;
}
