import { useEffect, useRef } from "react";
import { isAccessTokenExpiringSoon, loadStoredSession, refreshAccessToken, resolveWsUrl } from "../api/client";

export interface UseRealtimeSocketOptions {
    path: string;
    query?: Record<string, string | number | null | undefined>;
    enabled?: boolean;
    onMessage: (event: MessageEvent<unknown>) => void;
    /** Base delay in ms for exponential backoff reconnects (default 1500ms). */
    reconnectBaseMs?: number;
    /** Max reconnect attempts before giving up (default 5). */
    maxReconnectAttempts?: number;
}

/**
 * Manages an authenticated WebSocket connection safely across React StrictMode
 * double-mounts, route transitions, and transient dev-server restarts.
 *
 * Deferring socket creation by one macrotask prevents StrictMode's immediate
 * mount->unmount cycle from opening and aborting a CONNECTING socket mid-handshake
 * (which causes Vite ws proxy `write ECONNABORTED` errors).
 */
export function useRealtimeSocket({
    path,
    query,
    enabled = true,
    onMessage,
    reconnectBaseMs = 1500,
    maxReconnectAttempts = 5
}: UseRealtimeSocketOptions): void {
    const onMessageRef = useRef(onMessage);
    onMessageRef.current = onMessage;

    const queryKey = query
        ? Object.entries(query)
              .filter(([, v]) => v !== undefined && v !== null && v !== "")
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([k, v]) => `${k}=${String(v)}`)
              .join("&")
        : "";

    useEffect(() => {
        if (!enabled || typeof WebSocket === "undefined") {
            return;
        }
        if (!loadStoredSession()?.accessToken) {
            return;
        }

        let disposed = false;
        let ws: WebSocket | null = null;
        let connectTimer: ReturnType<typeof setTimeout> | null = null;
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let attempts = 0;

        const clearTimers = () => {
            if (connectTimer !== null) {
                clearTimeout(connectTimer);
                connectTimer = null;
            }
            if (reconnectTimer !== null) {
                clearTimeout(reconnectTimer);
                reconnectTimer = null;
            }
        };

        const parsedQuery = queryKey
            ? Object.fromEntries(new URLSearchParams(queryKey).entries())
            : undefined;

        const connect = async () => {
            if (disposed) return;
            let session = loadStoredSession();
            if (!session?.accessToken) return;

            if (isAccessTokenExpiringSoon(session.accessToken)) {
                const refreshed = await refreshAccessToken();
                if (disposed) return;
                if (!refreshed?.accessToken) {
                    return;
                }
                session = refreshed;
            }

            let url: string;
            try {
                url = resolveWsUrl(path, parsedQuery);
            } catch {
                return;
            }

            try {
                const socket = new WebSocket(url);
                ws = socket;

                socket.onopen = () => {
                    attempts = 0;
                };

                socket.onmessage = (evt) => {
                    if (!disposed) {
                        onMessageRef.current(evt);
                    }
                };

                socket.onerror = () => {
                    // Handled gracefully by onclose; suppress noisy unhandled errors.
                };

                socket.onclose = (evt) => {
                    if (ws === socket) {
                        ws = null;
                    }
                    if (disposed) return;
                    // Do not retry on auth/policy closures or clean shutdown.
                    if (evt.code === 1000 || evt.code === 4001 || evt.code === 4003) {
                        return;
                    }
                    if (attempts >= maxReconnectAttempts) {
                        return;
                    }
                    attempts += 1;
                    const delay = Math.min(reconnectBaseMs * Math.pow(2, attempts - 1), 15_000);
                    reconnectTimer = setTimeout(connect, delay);
                };
            } catch {
                // Keep manual/polling fallback intact when WebSocket construction fails.
            }
        };

        // Defer initial open by one tick so React StrictMode teardown cancels before handshake.
        connectTimer = setTimeout(connect, 0);

        return () => {
            disposed = true;
            clearTimers();
            if (ws) {
                const current = ws;
                ws = null;
                try {
                    if (current.readyState === WebSocket.OPEN) {
                        current.close(1000, "Component unmounted");
                    } else if (current.readyState === WebSocket.CONNECTING) {
                        current.onopen = () => current.close(1000, "Component unmounted");
                        current.onmessage = null;
                        current.onerror = null;
                        current.onclose = null;
                    }
                } catch {
                    // Ignore close errors during teardown.
                }
            }
        };
    }, [path, queryKey, enabled, reconnectBaseMs, maxReconnectAttempts]);
}
