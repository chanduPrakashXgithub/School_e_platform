import { createContext, useContext } from "react";
import type { AuthUser, LoginPayload } from "../../shared/types/api";

export interface AuthContextValue {
    user: AuthUser | null;
    token: string | null;
    initializing: boolean;
    authNotice: string | null;
    clearAuthNotice: () => void;
    login: (payload: LoginPayload) => Promise<void>;
    logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used within AuthProvider");
    return ctx;
}
