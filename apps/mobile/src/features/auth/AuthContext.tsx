import { createContext, type ReactNode, useContext, useMemo } from "react";

interface AuthState {
  userId: string;
  isGuest: boolean;
}

const AuthContext = createContext<AuthState | null>(null);

/**
 * Phase 0: everyone is a local guest. Replaced by Supabase auth (Apple/Google) once the
 * Supabase project exists (P0-04 follow-up). The rest of the app only uses `useAuth()`.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const value = useMemo<AuthState>(() => ({ userId: "local-guest", isGuest: true }), []);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const v = useContext(AuthContext);
  if (!v) throw new Error("useAuth must be used inside <AuthProvider>");
  return v;
}
