import type { ApiEnvelope } from "../types/api";

const STORAGE_KEY = "slp.session.v2";
const LEGACY_STORAGE_KEY = "slp.teacher.session.v1";

export interface StoredSession {
    accessToken: string;
    user: {
        id: string;
        schoolId: string;
        schoolCode?: string;
        name: string;
        email: string;
        role: string;
    };
}

export class ApiClientError extends Error {
    status: number;
    code: string;
    details: unknown;
    requestId?: string;

    constructor(message: string, { status, code, details = null, requestId }: { status: number; code: string; details?: unknown; requestId?: string }) {
        super(message);
        this.name = "ApiClientError";
        this.status = status;
        this.code = code;
        this.details = details;
        this.requestId = requestId;
    }
}

export function getApiBaseUrl(): string {
    const raw = import.meta.env.VITE_API_BASE_URL;
    if (typeof raw === "string" && raw.trim().length > 0) {
        return raw.trim().replace(/\/+$/, "");
    }
    return "";
}

export function resolveApiUrl(path: string, query?: Record<string, string | number | boolean | null | undefined>): string {
    const base = getApiBaseUrl();
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    const search = new URLSearchParams();
    if (query) {
        for (const [k, v] of Object.entries(query)) {
            if (v !== undefined && v !== null && v !== "") {
                search.set(k, String(v));
            }
        }
    }
    const qs = search.toString();
    return `${base}${cleanPath}${qs ? `?${qs}` : ""}`;
}

export function resolveWsUrl(path: string, query?: Record<string, string | number | null | undefined>): string {
    const base = getApiBaseUrl();
    let originUrl: string;
    if (base) {
        originUrl = base.replace(/^http/i, "ws");
    } else if (typeof window !== "undefined") {
        const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
        originUrl = `${proto}//${window.location.host}`;
    } else {
        originUrl = "ws://localhost:5173";
    }
    const search = new URLSearchParams();
    const token = loadStoredSession()?.accessToken;
    if (token) {
        search.set("token", token);
    }
    if (query) {
        for (const [k, v] of Object.entries(query)) {
            if (v !== undefined && v !== null && v !== "") {
                search.set(k, String(v));
            }
        }
    }
    return `${originUrl}${path}?${search.toString()}`;
}

export function loadStoredSession(): StoredSession | null {
    try {
        const currentRaw = window.localStorage.getItem(STORAGE_KEY);
        const legacyRaw = currentRaw ? null : window.localStorage.getItem(LEGACY_STORAGE_KEY);
        const raw = currentRaw ?? legacyRaw;
        if (!raw) return null;

        const parsed = JSON.parse(raw) as StoredSession;
        if (!parsed?.accessToken || !parsed?.user?.id || !parsed?.user?.role) {
            window.localStorage.removeItem(STORAGE_KEY);
            window.localStorage.removeItem(LEGACY_STORAGE_KEY);
            return null;
        }

        // Migrate previously stored teacher sessions to the role-neutral key once.
        if (!currentRaw) {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
            window.localStorage.removeItem(LEGACY_STORAGE_KEY);
        }
        return parsed;
    } catch {
        try {
            window.localStorage.removeItem(STORAGE_KEY);
            window.localStorage.removeItem(LEGACY_STORAGE_KEY);
        } catch {
            // Ignore storage cleanup failures.
        }
        return null;
    }
}

export function saveStoredSession(session: StoredSession | null): void {
    try {
        if (!session) {
            window.localStorage.removeItem(STORAGE_KEY);
            window.localStorage.removeItem(LEGACY_STORAGE_KEY);
        } else {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
            window.localStorage.removeItem(LEGACY_STORAGE_KEY);
        }
    } catch {
        // Ignore storage quota / private mode failures gracefully.
    }
}

let onUnauthorizedCallback: ((reason?: string) => void) | null = null;
let onSessionRefreshedCallback: ((session: StoredSession) => void) | null = null;
let activeRefreshPromise: Promise<StoredSession | null> | null = null;

const NON_REFRESHABLE_AUTH_PATHS = new Set([
    "/api/v1/auth/login",
    "/api/v1/auth/refresh",
    "/api/v1/auth/logout"
]);

const ACCESS_TOKEN_REFRESH_SKEW_MS = 30_000;

export function registerUnauthorizedHandler(cb: (reason?: string) => void): void {
    onUnauthorizedCallback = cb;
}

export function registerSessionRefreshedHandler(cb: ((session: StoredSession) => void) | null): void {
    onSessionRefreshedCallback = cb;
}

function getPathname(path: string): string {
    try {
        const clean = path.startsWith("http") ? new URL(path).pathname : path.split("?")[0];
        return clean.replace(/\/+$/, "") || "/";
    } catch {
        return path.split("?")[0];
    }
}

/**
 * Decodes the JWT `exp` claim solely to proactively refresh expiring tokens
 * before sending requests. Never used for authorization decisions.
 */
export function getAccessTokenExpiryMs(token: string | null | undefined): number | null {
    if (!token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    try {
        const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
        const decoded = JSON.parse(atob(padded)) as { exp?: unknown };
        if (typeof decoded.exp === "number" && Number.isFinite(decoded.exp)) {
            return decoded.exp * 1000;
        }
        return null;
    } catch {
        return null;
    }
}

export function isAccessTokenExpiringSoon(token: string | null | undefined, skewMs = ACCESS_TOKEN_REFRESH_SKEW_MS): boolean {
    const expMs = getAccessTokenExpiryMs(token);
    if (expMs === null) return false;
    return expMs - Date.now() <= skewMs;
}

function shouldNotifyUnauthorizedForRefreshCode(code: string): boolean {
    return (
        code === "AUTH_REFRESH_EXPIRED" ||
        code === "AUTH_REFRESH_REVOKED" ||
        code === "AUTH_REFRESH_REUSED" ||
        code === "AUTH_REFRESH_INVALID" ||
        code === "AUTH_REFRESH_MISSING" ||
        code === "AUTH_ACCOUNT_INACTIVE" ||
        code === "AUTH_TOKEN_EXPIRED" ||
        code === "AUTH_TOKEN_INVALID" ||
        code === "SESSION_EXPIRED" ||
        code === "SESSION_REVOKED"
    );
}

/**
 * Performs a single-flight access-token refresh using the HttpOnly refresh cookie.
 * Concurrent callers share the exact same in-flight promise, preventing duplicate
 * refresh calls and infinite refresh loops.
 */
export async function refreshAccessToken(): Promise<StoredSession | null> {
    if (activeRefreshPromise) {
        return activeRefreshPromise;
    }

    const previousSession = loadStoredSession();
    if (!previousSession?.accessToken) {
        return null;
    }

    const runRefresh = async (): Promise<StoredSession | null> => {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 15_000);
        try {
            const url = resolveApiUrl("/api/v1/auth/refresh");
            const res = await fetch(url, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({}),
                signal: controller.signal
            });

            type RefreshPayload = {
                accessToken: string;
                tokenType: string;
                expiresIn: string;
                user: StoredSession["user"];
            };
            const text = await res.text();
            let parsed: ApiEnvelope<RefreshPayload> | null = null;
            if (text) {
                try {
                    parsed = JSON.parse(text) as ApiEnvelope<RefreshPayload>;
                } catch {
                    parsed = null;
                }
            }

            // Another tab rotated the refresh token milliseconds ago; pick up the updated token.
            if (res.status === 409 && parsed?.error?.code === "AUTH_REFRESH_CONCURRENT") {
                await new Promise((r) => window.setTimeout(r, 150));
                const latest = loadStoredSession();
                if (latest?.accessToken && latest.accessToken !== previousSession.accessToken) {
                    return latest;
                }
                return null;
            }

            if (!res.ok || !parsed || parsed.success === false || !parsed.data?.accessToken) {
                const code = parsed?.error?.code ?? "SESSION_EXPIRED";
                if (res.status === 401 || shouldNotifyUnauthorizedForRefreshCode(code)) {
                    saveStoredSession(null);
                    onUnauthorizedCallback?.(code);
                }
                return null;
            }

            const refreshedUser: StoredSession["user"] = {
                ...previousSession.user,
                ...parsed.data.user,
                id: String(parsed.data.user.id),
                schoolId: String(parsed.data.user.schoolId),
                role: parsed.data.user.role
            };
            const nextSession: StoredSession = {
                accessToken: parsed.data.accessToken,
                user: refreshedUser
            };
            saveStoredSession(nextSession);
            onSessionRefreshedCallback?.(nextSession);
            return nextSession;
        } catch {
            // Transient network error while refreshing: do NOT immediately nuke stored session
            // unless an auth rejection actually occurred.
            return null;
        } finally {
            window.clearTimeout(timer);
        }
    };

    activeRefreshPromise = runRefresh().finally(() => {
        activeRefreshPromise = null;
    });

    return activeRefreshPromise;
}

/**
 * Wrapper around `fetch` for non-JSON endpoints (exports/uploads) that attaches
 * Bearer auth, sends HttpOnly cookies, proactively refreshes expiring tokens,
 * and retries once on `401 AUTH_TOKEN_EXPIRED`.
 */
export async function fetchWithAuth(
    url: string,
    init: RequestInit = {},
    options: { skipAuth?: boolean; _isRetry?: boolean } = {}
): Promise<Response> {
    const { skipAuth = false, _isRetry = false } = options;
    const headers = new Headers(init.headers);

    if (!skipAuth && !_isRetry) {
        let session = loadStoredSession();
        if (session?.accessToken && isAccessTokenExpiringSoon(session.accessToken)) {
            const refreshed = await refreshAccessToken();
            if (refreshed?.accessToken) {
                session = refreshed;
            }
        }
        if (session?.accessToken) {
            headers.set("Authorization", `Bearer ${session.accessToken}`);
        }
    }

    const res = await fetch(url, {
        ...init,
        headers,
        credentials: init.credentials ?? "include"
    });

    if (res.status === 401 && !skipAuth && !_isRetry) {
        let errorCode: string | null = null;
        try {
            const cloned = await res.clone().json() as ApiEnvelope<unknown>;
            errorCode = cloned?.error?.code ?? null;
        } catch {
            errorCode = null;
        }

        if (errorCode === "AUTH_TOKEN_EXPIRED") {
            const refreshed = await refreshAccessToken();
            if (refreshed?.accessToken) {
                const retryHeaders = new Headers(init.headers);
                retryHeaders.set("Authorization", `Bearer ${refreshed.accessToken}`);
                return fetch(url, {
                    ...init,
                    headers: retryHeaders,
                    credentials: init.credentials ?? "include"
                });
            }
        } else if (errorCode && onUnauthorizedCallback) {
            onUnauthorizedCallback(errorCode);
        }
    }

    return res;
}

export interface RequestOptions {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    query?: Record<string, string | number | boolean | null | undefined>;
    body?: unknown;
    headers?: Record<string, string>;
    timeoutMs?: number;
    skipAuth?: boolean;
    idempotencyKey?: string;
    editLockToken?: string;
    /** Internal guard preventing recursive refresh retries. */
    _isRetry?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const {
        method = "GET",
        query,
        body,
        headers = {},
        timeoutMs = 15_000,
        skipAuth = false,
        idempotencyKey,
        editLockToken,
        _isRetry = false
    } = options;

    const pathname = getPathname(path);
    const canRefresh = !skipAuth && !_isRetry && !NON_REFRESHABLE_AUTH_PATHS.has(pathname);

    let session = !skipAuth ? loadStoredSession() : null;
    if (canRefresh && session?.accessToken && isAccessTokenExpiringSoon(session.accessToken)) {
        const refreshed = await refreshAccessToken();
        if (refreshed?.accessToken) {
            session = refreshed;
        } else if (!loadStoredSession()?.accessToken) {
            throw new ApiClientError("Your session has expired. Please sign in again.", {
                status: 401,
                code: "AUTH_REFRESH_EXPIRED"
            });
        }
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);

    const requestHeaders: Record<string, string> = {
        ...headers
    };

    if (!skipAuth && session?.accessToken) {
        requestHeaders.Authorization = `Bearer ${session.accessToken}`;
    }

    if (idempotencyKey) {
        requestHeaders["Idempotency-Key"] = idempotencyKey;
    }
    if (editLockToken) {
        requestHeaders["X-Edit-Lock-Token"] = editLockToken;
    }

    let payload: BodyInit | undefined;
    if (body !== undefined) {
        requestHeaders["Content-Type"] = "application/json";
        payload = JSON.stringify(body);
    }

    try {
        const url = resolveApiUrl(path, query);
        const res = await fetch(url, {
            method,
            headers: requestHeaders,
            body: payload,
            credentials: "include",
            signal: controller.signal
        });

        let parsed: ApiEnvelope<T> | null = null;
        const text = await res.text();
        if (text) {
            try {
                parsed = JSON.parse(text) as ApiEnvelope<T>;
            } catch {
                parsed = null;
            }
        }

        if (!res.ok || (parsed && parsed.success === false)) {
            const code = parsed?.error?.code ?? `HTTP_${res.status}`;
            const message = parsed?.error?.message ?? (res.statusText || "Request failed");

            if (res.status === 401 && !skipAuth) {
                if (canRefresh && code === "AUTH_TOKEN_EXPIRED") {
                    const refreshed = await refreshAccessToken();
                    if (refreshed?.accessToken) {
                        return apiRequest<T>(path, {
                            ...options,
                            _isRetry: true
                        });
                    }
                    // Refresh failed: refreshAccessToken already cleared session/notified on auth rejection.
                    if (!loadStoredSession()?.accessToken) {
                        throw new ApiClientError("Your session has expired. Please sign in again.", {
                            status: 401,
                            code: "AUTH_REFRESH_EXPIRED",
                            requestId: parsed?.meta?.requestId
                        });
                    }
                } else if (onUnauthorizedCallback) {
                    onUnauthorizedCallback(code);
                }
            }

            throw new ApiClientError(message, {
                status: res.status,
                code,
                details: parsed?.error?.details ?? null,
                requestId: parsed?.meta?.requestId
            });
        }

        if (!parsed) {
            throw new ApiClientError("Unexpected empty response from server", {
                status: res.status,
                code: "INVALID_RESPONSE"
            });
        }

        return parsed.data;
    } catch (err) {
        if (err instanceof ApiClientError) {
            throw err;
        }
        if (err instanceof DOMException && err.name === "AbortError") {
            throw new ApiClientError("Request timed out. Please retry.", {
                status: 408,
                code: "REQUEST_TIMEOUT"
            });
        }
        throw new ApiClientError("Unable to reach the backend server. Check your connection.", {
            status: 0,
            code: "NETWORK_ERROR"
        });
    } finally {
        window.clearTimeout(timer);
    }
}

export async function uploadBinaryWithTicket(uploadUrl: string, file: File): Promise<void> {
    const res = await fetch(resolveApiUrl(uploadUrl), {
        method: "PUT",
        headers: {
            "Content-Type": file.type || "application/octet-stream"
        },
        body: file
    });
    if (!res.ok) {
        let message = "Failed to upload binary file";
        let code = `HTTP_${res.status}`;
        try {
            const parsed = (await res.json()) as ApiEnvelope<unknown>;
            message = parsed.error?.message || message;
            code = parsed.error?.code || code;
        } catch {
            // Keep default message
        }
        throw new ApiClientError(message, { status: res.status, code });
    }
}
