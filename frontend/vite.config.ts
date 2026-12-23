import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
const backendTarget = proc?.env?.VITE_BACKEND_PROXY_TARGET || "http://127.0.0.1:5000";

type ErrnoLike = { code?: string; message?: string } | undefined;

function isBenignSocketAbort(err: ErrnoLike): boolean {
    if (!err?.code) return false;
    return err.code === "ECONNABORTED" || err.code === "ECONNRESET" || err.code === "EPIPE";
}

export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        strictPort: true,
        proxy: {
            "/api": {
                target: backendTarget,
                changeOrigin: true
            },
            "/health": {
                target: backendTarget,
                changeOrigin: true
            },
            "/ws": {
                target: backendTarget,
                ws: true,
                changeOrigin: true,
                configure(proxy) {
                    proxy.on("proxyReqWs", (_proxyReq, _req, socket) => {
                        socket.on("error", (err: ErrnoLike) => {
                            if (!isBenignSocketAbort(err)) {
                                console.error("[vite] ws client socket error:", err?.message ?? String(err));
                            }
                        });
                    });
                    proxy.on("error", (err: ErrnoLike, _req, res) => {
                        if (isBenignSocketAbort(err)) {
                            return;
                        }
                        console.error("[vite] ws proxy error:", err?.message ?? String(err));
                        if (res && "end" in res && typeof res.end === "function" && !("writableEnded" in res && res.writableEnded)) {
                            res.end();
                        }
                    });
                }
            }
        }
    }
});
