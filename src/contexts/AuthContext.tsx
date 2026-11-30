import * as React from "react";
import type { AdminProfile } from "@/types";

interface AuthContextValue {
  user: AdminProfile | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);
const AUTH_STORAGE_KEY = "infinite-instinct-admin-session";

const DEMO_ADMIN: AdminProfile = {
  id: "adm-01",
  name: "Minh Anh",
  email: "admin@infiniteinstinct.ai",
  role: "Super Admin",
  avatarInitials: "MA",
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AdminProfile | null>(() => {
    if (typeof window === "undefined") return DEMO_ADMIN;
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw === "signed_out") return null;
    if (raw) {
      try {
        return JSON.parse(raw) as AdminProfile;
      } catch {
        return DEMO_ADMIN;
      }
    }
    return DEMO_ADMIN;
  });

  const login = React.useCallback(async (email: string, _password: string) => {
    await new Promise((resolve) => setTimeout(resolve, 350));
    const session: AdminProfile = {
      ...DEMO_ADMIN,
      email: email.trim() || DEMO_ADMIN.email,
    };
    setUser(session);
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  }, []);

  const logout = React.useCallback(() => {
    setUser(null);
    window.localStorage.setItem(AUTH_STORAGE_KEY, "signed_out");
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        login,
        logout,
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
