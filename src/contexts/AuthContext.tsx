import * as React from "react";
import type { AdminProfile, AdminRole } from "@/types";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  user: AdminProfile | null;
  role: AdminRole | null;
  isAuthenticated: boolean;
  authStatus: AuthStatus;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  switchDemoRole: (nextRole: AdminRole) => void;
  setMockAuthStatus: (status: AuthStatus) => void;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);
const AUTH_STORAGE_KEY = "infinite-instinct-admin-session";

export const DEMO_PROFILES: Record<AdminRole, AdminProfile> = {
  ADMIN: {
    id: "adm-01",
    name: "Minh Anh",
    email: "admin@infiniteinstinct.ai",
    role: "Super Admin",
    roleKey: "ADMIN",
    avatarInitials: "MA",
  },
  EDITOR: {
    id: "editor-01", name: "Minh Thư (Editor)", email: "editor@example.test", role: "Editor", roleKey: "EDITOR", avatarInitials: "MT",
  },
  MODERATOR: {
    id: "mod-01",
    name: "Quốc Bảo (Mod)",
    email: "moderator@infiniteinstinct.ai",
    role: "Moderator",
    roleKey: "MODERATOR",
    avatarInitials: "QB",
  },
};

function readInitialSession(): AdminProfile | null {
  if (typeof window === "undefined") return DEMO_PROFILES.ADMIN;
  const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
  if (raw === "signed_out") return null;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<AdminProfile>;
      const roleKey: AdminRole =
        parsed.roleKey === "EDITOR" ? "EDITOR" : parsed.roleKey === "MODERATOR" ? "MODERATOR" : "ADMIN";
      return {
        ...DEMO_PROFILES[roleKey],
        ...parsed,
        roleKey,
      };
    } catch {
      return DEMO_PROFILES.ADMIN;
    }
  }
  return DEMO_PROFILES.ADMIN;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AdminProfile | null>(readInitialSession);
  const [forcedStatus, setForcedStatus] = React.useState<AuthStatus | null>(null);

  const authStatus: AuthStatus =
    forcedStatus ?? (user !== null ? "authenticated" : "unauthenticated");

  const login = React.useCallback(async (email: string, _password: string) => {
    await new Promise((resolve) => setTimeout(resolve, 350));
    const trimmedEmail = email.trim().toLowerCase();
    const roleKey: AdminRole = trimmedEmail.includes("editor") ? "EDITOR" : trimmedEmail.includes("mod")
      ? "MODERATOR"
      : "ADMIN";
    const session: AdminProfile = {
      ...DEMO_PROFILES[roleKey],
      email: email.trim() || DEMO_PROFILES[roleKey].email,
    };
    setForcedStatus(null);
    setUser(session);
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  }, []);

  const logout = React.useCallback(() => {
    setForcedStatus(null);
    setUser(null);
    window.localStorage.setItem(AUTH_STORAGE_KEY, "signed_out");
  }, []);

  const switchDemoRole = React.useCallback((nextRole: AdminRole) => {
    const nextProfile = { ...DEMO_PROFILES[nextRole] };
    setForcedStatus(null);
    setUser(nextProfile);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextProfile));
    }
  }, []);

  const setMockAuthStatus = React.useCallback((status: AuthStatus) => {
    setForcedStatus(status);
    if (status === "unauthenticated") {
      setUser(null);
    } else if (status === "authenticated") {
      setUser((prev) => prev ?? DEMO_PROFILES.ADMIN);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.roleKey ?? null,
        isAuthenticated: authStatus === "authenticated" && user !== null,
        authStatus,
        login,
        logout,
        switchDemoRole,
        setMockAuthStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
