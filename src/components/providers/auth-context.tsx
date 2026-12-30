"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { UserRole } from "@/lib/constants";
import type { IUserPreferences } from "@/models/User";
import { toast } from "sonner";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  subscription?: {
    plan: "free" | "plus" | "pro" | "owner_pro";
    status: "inactive" | "active" | "cancelled" | "expired";
    billingCycle?: "monthly" | "yearly";
    expiresAt?: string | null;
    lastPaymentRef?: string;
  };
  hasActiveSubscription?: boolean;
  preferences?: IUserPreferences;
}

interface AppContextValue {
  user: AuthUser | null;
  loadingUser: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  savedIds: Set<string>;
  toggleSave: (propertyId: string) => Promise<void>;
  compareIds: string[];
  toggleCompare: (propertyId: string) => void;
  clearCompare: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("truestay_compare_ids");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) setCompareIds(parsed.slice(0, 4).map(String));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem("truestay_compare_ids", JSON.stringify(compareIds));
    } catch {
      // ignore
    }
  }, [compareIds]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
        if (data.user) {
          const savedRes = await fetch("/api/user/saved", { cache: "no-store" });
          if (savedRes.ok) {
            const sd = await savedRes.json();
            setSavedIds(new Set(sd.savedIds ?? []));
          }
        } else {
          setSavedIds(new Set());
        }
      }
    } catch {
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setSavedIds(new Set());
    toast.success("Signed out");
  }, []);

  const toggleSave = useCallback(
    async (propertyId: string) => {
      if (!user) {
        toast.info("Sign in to save homes to your dashboard.");
        return;
      }
      const res = await fetch("/api/user/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not update saved list.");
        return;
      }
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (data.saved) {
          next.add(propertyId);
          toast.success("Saved to your dashboard");
        } else {
          next.delete(propertyId);
          toast.info("Removed from saved homes");
        }
        return next;
      });
    },
    [user]
  );

  const toggleCompare = useCallback((propertyId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(propertyId)) {
        toast.info("Removed from comparison");
        return prev.filter((id) => id !== propertyId);
      }
      if (prev.length >= 4) {
        toast.warning("You can compare up to 4 homes side by side.");
        return prev;
      }
      toast.success(`Added to comparison (${prev.length + 1}/4)`);
      return [...prev, propertyId];
    });
  }, []);

  const clearCompare = useCallback(() => setCompareIds([]), []);

  return (
    <AppContext.Provider
      value={{
        user,
        loadingUser,
        refreshUser,
        logout,
        savedIds,
        toggleSave,
        compareIds,
        toggleCompare,
        clearCompare,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used inside AppProvider");
  return ctx;
}
