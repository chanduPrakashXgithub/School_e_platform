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

export function registerUnauthorizedHandler(cb: (reason?: string) => void): void {
    onUnauthorizedCallback = cb;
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
        editLockToken
    } = options;

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);

    const requestHeaders: Record<string, string> = {
        ...headers
    };

    if (!skipAuth) {
        const session = loadStoredSession();
        if (session?.accessToken) {
            requestHeaders.Authorization = `Bearer ${session.accessToken}`;
        }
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
            if (res.status === 401 && !skipAuth && onUnauthorizedCallback) {
                onUnauthorizedCallback(code);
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
