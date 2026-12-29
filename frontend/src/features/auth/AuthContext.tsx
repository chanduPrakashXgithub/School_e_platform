import React, { useCallback, useEffect, useState } from "react";
import {
    apiRequest,
    ApiClientError,
    loadStoredSession,
    registerSessionRefreshedHandler,
    registerUnauthorizedHandler,
    saveStoredSession,
    type StoredSession
} from "../../shared/api/client";
import type { AuthUser, LoginPayload, LoginResponse } from "../../shared/types/api";
import { AuthContext } from "./authContextDef";

const SUPPORTED_PORTAL_ROLES = new Set(["TEACHER", "STUDENT", "CONTENT_ADMIN"]);
const EXPIRED_REASON_CODES = new Set([
    "SESSION_REVOKED",
    "SESSION_EXPIRED",
    "AUTH_TOKEN_EXPIRED",
    "AUTH_REFRESH_EXPIRED",
    "AUTH_REFRESH_REVOKED",
    "AUTH_REFRESH_REUSED",
    "AUTH_REFRESH_INVALID",
    "AUTH_REFRESH_MISSING"
]);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [token, setToken] = useState<string | null>(() => loadStoredSession()?.accessToken ?? null);
    const [user, setUser] = useState<AuthUser | null>(() => loadStoredSession()?.user ?? null);
    const [initializing, setInitializing] = useState<boolean>(() => Boolean(loadStoredSession()?.accessToken));
    const [authNotice, setAuthNotice] = useState<string | null>(null);

    const handleSessionExpired = useCallback((reason?: string) => {
        saveStoredSession(null);
        setToken(null);
        setUser(null);
        setAuthNotice(
            reason && EXPIRED_REASON_CODES.has(reason)
                ? "Your session expired or was revoked. Please sign in again."
                : "Authentication required. Please sign in."
        );
    }, []);

    const handleSessionRefreshed = useCallback((session: StoredSession) => {
        setToken(session.accessToken);
        setUser((prev) => ({
            ...(prev ?? session.user),
            ...session.user,
            ...(session.user.role === "TEACHER"
                ? { teacherId: prev?.teacherId ?? String(session.user.id) }
                : {})
        }));
    }, []);

    useEffect(() => {
        registerUnauthorizedHandler(handleSessionExpired);
        registerSessionRefreshedHandler(handleSessionRefreshed);
        return () => {
            registerSessionRefreshedHandler(null);
        };
    }, [handleSessionExpired, handleSessionRefreshed]);

    // Keep auth state synchronized across browser tabs on refresh/logout/login.
    useEffect(() => {
        const onStorage = (evt: StorageEvent) => {
            if (evt.key !== "slp.session.v2") return;
            const latest = loadStoredSession();
            if (!latest?.accessToken) {
                setToken(null);
                setUser(null);
            } else {
                setToken(latest.accessToken);
                setUser(latest.user);
            }
        };
        window.addEventListener("storage", onStorage);
        return () => window.removeEventListener("storage", onStorage);
    }, []);

    useEffect(() => {
        const stored = loadStoredSession();
        if (!stored?.accessToken) {
            setInitializing(false);
            return;
        }

        let cancelled = false;
        apiRequest<{
            user: { userId: string; role: string; email?: string; name?: string; schoolId: string; teacherId?: string };
            tenant: { schoolId: string };
        }>("/api/v1/auth/me")
            .then((data) => {
                if (cancelled) return;

                if (!SUPPORTED_PORTAL_ROLES.has(data.user.role)) {
                    saveStoredSession(null);
                    setToken(null);
                    setUser(null);
                    setAuthNotice("Account role " + data.user.role + " does not have access to the Teacher, Student, or Course Admin Portal.");
                    return;
                }

                // Re-read storage in case apiRequest silently refreshed the access token.
                const latest = loadStoredSession();
                const activeToken = latest?.accessToken ?? stored.accessToken;

                const nextUser: AuthUser = {
                    id: String(data.user.userId),
                    schoolId: String(data.tenant?.schoolId ?? data.user.schoolId),
                    schoolCode: latest?.user.schoolCode ?? stored.user.schoolCode,
                    name: data.user.name ?? latest?.user.name ?? stored.user.name,
                    email: data.user.email ?? latest?.user.email ?? stored.user.email,
                    role: data.user.role,
                    ...(data.user.role === "TEACHER"
                        ? { teacherId: data.user.teacherId ? String(data.user.teacherId) : String(data.user.userId) }
                        : {})
                };

                saveStoredSession({ accessToken: activeToken, user: nextUser });
                setToken(activeToken);
                setUser(nextUser);
            })
            .catch(() => {
                if (!cancelled) {
                    saveStoredSession(null);
                    setToken(null);
                    setUser(null);
                }
            })
            .finally(() => {
                if (!cancelled) setInitializing(false);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const login = useCallback(async (payload: LoginPayload) => {
        setAuthNotice(null);
        const res = await apiRequest<LoginResponse>("/api/v1/auth/login", {
            method: "POST",
            body: payload,
            skipAuth: true
        });

        if (!SUPPORTED_PORTAL_ROLES.has(res.user.role)) {
            throw new ApiClientError(
                "Account role " + res.user.role + " does not have access to the Teacher, Student, or Course Admin Portal.",
                { status: 403, code: "ROLE_ACCESS_DENIED" }
            );
        }

        const session = { accessToken: res.accessToken, user: res.user };
        saveStoredSession(session);
        try {
            const verified = await apiRequest<{
                user: { userId: string; role: string; email?: string; name?: string; schoolId: string; teacherId?: string };
                tenant: { schoolId: string };
            }>("/api/v1/auth/me");

            if (!SUPPORTED_PORTAL_ROLES.has(verified.user.role)) {
                throw new ApiClientError(
                    "The authenticated account role " + verified.user.role + " is not permitted in the Teacher, Student, or Course Admin Portal.",
                    { status: 403, code: "ROLE_ACCESS_DENIED" }
                );
            }

            const verifiedUser: AuthUser = {
                id: String(verified.user.userId),
                schoolId: String(verified.tenant?.schoolId ?? verified.user.schoolId),
                schoolCode: res.user.schoolCode,
                name: verified.user.name ?? res.user.name,
                email: verified.user.email ?? res.user.email,
                role: verified.user.role,
                ...(verified.user.role === "TEACHER"
                    ? { teacherId: verified.user.teacherId ? String(verified.user.teacherId) : String(verified.user.userId) }
                    : {})
            };

            saveStoredSession({ accessToken: res.accessToken, user: verifiedUser });
            setToken(res.accessToken);
            setUser(verifiedUser);
        } catch (error) {
            saveStoredSession(null);
            setToken(null);
            setUser(null);
            if (error instanceof ApiClientError) throw error;
            throw new ApiClientError(
                "Unable to verify your school portal session. Please try again.",
                { status: 503, code: "SESSION_VERIFICATION_FAILED" }
            );
        }
    }, []);

    const logout = useCallback(async () => {
        try {
            if (loadStoredSession()?.accessToken) {
                await apiRequest("/api/v1/auth/logout", { method: "POST", body: {} });
            }
        } catch {
            // Even if network/token already expired, always clear client state cleanly.
        } finally {
            saveStoredSession(null);
            setToken(null);
            setUser(null);
        }
    }, []);

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                initializing,
                authNotice,
                clearAuthNotice: () => setAuthNotice(null),
                login,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
