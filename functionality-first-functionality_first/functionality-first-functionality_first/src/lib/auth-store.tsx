import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type AuthUser = { email: string; name?: string };

type AuthModalState = { open: boolean; mode: "signin" | "signup" };

type AuthContextValue = {
  user: AuthUser | null;
  authenticated: boolean;
  setUser: (u: AuthUser | null) => void;
  logout: () => void;
  modal: AuthModalState;
  openAuth: (mode?: "signin" | "signup") => void;
  closeAuth: () => void;
  setMode: (mode: "signin" | "signup") => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const STORAGE_KEY = "voyaria.auth";

function readStored(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.authenticated && parsed?.user?.email) {
      return { email: parsed.user.email, name: parsed.user.name };
    }
  } catch {}
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<AuthUser | null>(null);
  const [modal, setModal] = useState<AuthModalState>({ open: false, mode: "signin" });

  // Hydrate from localStorage on mount (client only)
  useEffect(() => {
    const stored = readStored();
    if (stored) setUserState(stored);
  }, []);

  const setUser = (u: AuthUser | null) => {
    setUserState(u);
    if (typeof window === "undefined") return;
    if (u) {
      const name = u.name?.trim() || u.email.split("@")[0];
      const initials = name
        .split(/\s+/)
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ authenticated: true, user: { name, email: u.email, initials } }),
      );
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authenticated: !!user,
      setUser,
      logout: () => setUser(null),
      modal,
      openAuth: (mode = "signin") => setModal({ open: true, mode }),
      closeAuth: () => setModal((m) => ({ ...m, open: false })),
      setMode: (mode) => setModal((m) => ({ ...m, mode })),
    }),
    [user, modal],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function getStoredUserInitials(user: AuthUser | null): string {
  if (!user) return "";
  const name = user.name?.trim() || user.email.split("@")[0];
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
