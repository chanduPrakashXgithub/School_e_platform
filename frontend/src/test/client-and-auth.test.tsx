import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { apiRequest, ApiClientError, registerUnauthorizedHandler, resolveApiUrl, saveStoredSession } from "../shared/api/client";
import { AuthProvider } from "../features/auth/AuthContext";
import { LoginPage } from "../features/auth/LoginPage";

describe("API Client & Teacher Authentication", () => {
    beforeEach(() => {
        window.localStorage.clear();
        vi.restoreAllMocks();
    });

    it("serializes defined query params cleanly while omitting undefined/null/empty", () => {
        const url = resolveApiUrl("/api/v1/teacher/dashboard/pending-work", {
            category: "ASSESSMENT_GRADING",
            priority: undefined,
            empty: "",
            nothing: null,
            page: 2
        });
        expect(url).toBe("/api/v1/teacher/dashboard/pending-work?category=ASSESSMENT_GRADING&page=2");
    });

    it("injects Bearer header and invokes unauthorized callback on 401", async () => {
        saveStoredSession({
            accessToken: "test-jwt-123",
            user: { id: "3", schoolId: "1", name: "Teacher", email: "t@s.com", role: "TEACHER" }
        });
        const onUnauth = vi.fn();
        registerUnauthorizedHandler(onUnauth);

        const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
            new Response(
                JSON.stringify({
                    success: false,
                    data: null,
                    meta: { requestId: "req-1" },
                    error: { code: "SESSION_REVOKED", message: "Token revoked", details: null }
                }),
                { status: 401, headers: { "Content-Type": "application/json" } }
            )
        );

        await expect(apiRequest("/api/v1/teacher/dashboard")).rejects.toMatchObject({
            name: "ApiClientError",
            status: 401,
            code: "SESSION_REVOKED"
        });
        expect(onUnauth).toHaveBeenCalledWith("SESSION_REVOKED");
        const callHeaders = fetchMock.mock.calls[0][1]?.headers as Record<string, string>;
        expect(callHeaders.Authorization).toBe("Bearer test-jwt-123");
    });

    it("blocks non-teacher roles during login and surfaces clear error without storing session", async () => {
        vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
            const url = String(input);
            if (url.includes("/api/v1/health")) {
                return new Response(JSON.stringify({ success: true, data: { status: "ok" }, meta: {}, error: null }), { status: 200 });
            }
            if (url.includes("/api/v1/auth/login")) {
                return new Response(
                    JSON.stringify({
                        success: true,
                        data: {
                            accessToken: "admin-jwt",
                            tokenType: "Bearer",
                            expiresIn: "15m",
                            user: { id: "1", schoolId: "1", name: "Admin", email: "a@s.com", role: "SCHOOL_ADMIN" }
                        },
                        meta: {},
                        error: null
                    }),
                    { status: 200 }
                );
            }
            return new Response("{}", { status: 404 });
        });

        render(
            <AuthProvider>
                <MemoryRouter>
                    <LoginPage />
                </MemoryRouter>
            </AuthProvider>
        );

        fireEvent.change(screen.getByLabelText(/School Code/i), { target: { value: "PILOT-001" } });
        fireEvent.change(screen.getByLabelText(/Institutional Email/i), { target: { value: "a@s.com" } });
        fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: "secret123" } });
        fireEvent.click(screen.getByRole("button", { name: /Sign In to School Portal/i }));

        await waitFor(() => {
            expect(screen.getByRole("alert")).toHaveTextContent("SCHOOL_ADMIN");
        });
        expect(window.localStorage.getItem("slp.teacher.session.v1")).toBeNull();
    });

    it("throws ApiClientError for 4xx/5xx payloads", async () => {
        vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
            new Response(
                JSON.stringify({
                    success: false,
                    data: null,
                    meta: {},
                    error: { code: "CLIENT_TENANT_OVERRIDE", message: "Forbidden tenant override", details: null }
                }),
                { status: 403 }
            )
        );
        await expect(apiRequest("/api/v1/teacher/classes")).rejects.toBeInstanceOf(ApiClientError);
    });

    it("deduplicates concurrent refresh requests on AUTH_TOKEN_EXPIRED and retries each request once", async () => {
        const makeJwt = (expSec: number) => {
            const h = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" })).replace(/=+$/, "");
            const p = btoa(JSON.stringify({ userId: "3", exp: expSec })).replace(/=+$/, "");
            return `${h}.${p}.sig`;
        };
        const validSoon = makeJwt(Math.floor(Date.now() / 1000) + 600);
        const refreshedJwt = makeJwt(Math.floor(Date.now() / 1000) + 900);

        saveStoredSession({
            accessToken: validSoon,
            user: { id: "3", schoolId: "1", name: "Teacher", email: "t@s.com", role: "TEACHER" }
        });

        let refreshCalls = 0;
        vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
            const url = String(input);
            const auth = (init?.headers as Record<string, string> | undefined)?.Authorization;
            if (url.includes("/api/v1/auth/refresh")) {
                refreshCalls += 1;
                await new Promise((r) => setTimeout(r, 20));
                return new Response(
                    JSON.stringify({
                        success: true,
                        data: {
                            accessToken: refreshedJwt,
                            tokenType: "Bearer",
                            expiresIn: "15m",
                            user: { id: "3", schoolId: "1", name: "Teacher", email: "t@s.com", role: "TEACHER" }
                        },
                        meta: {},
                        error: null
                    }),
                    { status: 200 }
                );
            }
            if (auth === `Bearer ${validSoon}`) {
                return new Response(
                    JSON.stringify({
                        success: false,
                        data: null,
                        meta: {},
                        error: { code: "AUTH_TOKEN_EXPIRED", message: "Authentication token has expired", details: null }
                    }),
                    { status: 401 }
                );
            }
            return new Response(
                JSON.stringify({ success: true, data: { url, ok: true }, meta: {}, error: null }),
                { status: 200 }
            );
        });

        const [a, b, c] = await Promise.all([
            apiRequest<{ ok: boolean }>("/api/v1/teacher/dashboard"),
            apiRequest<{ ok: boolean }>("/api/v1/teacher/classes"),
            apiRequest<{ ok: boolean }>("/api/v1/teacher/timetable")
        ]);

        expect(a.ok).toBe(true);
        expect(b.ok).toBe(true);
        expect(c.ok).toBe(true);
        expect(refreshCalls).toBe(1);
    });

    it("proactively refreshes expired JWT before sending API request and avoids infinite loops when refresh fails", async () => {
        const makeJwt = (expSec: number) => {
            const h = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" })).replace(/=+$/, "");
            const p = btoa(JSON.stringify({ userId: "3", exp: expSec })).replace(/=+$/, "");
            return `${h}.${p}.sig`;
        };
        const expiredJwt = makeJwt(Math.floor(Date.now() / 1000) - 120);
        saveStoredSession({
            accessToken: expiredJwt,
            user: { id: "3", schoolId: "1", name: "Teacher", email: "t@s.com", role: "TEACHER" }
        });

        const onUnauth = vi.fn();
        registerUnauthorizedHandler(onUnauth);

        let refreshCalls = 0;
        let dataCalls = 0;
        vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
            const url = String(input);
            if (url.includes("/api/v1/auth/refresh")) {
                refreshCalls += 1;
                return new Response(
                    JSON.stringify({
                        success: false,
                        data: null,
                        meta: {},
                        error: { code: "AUTH_REFRESH_EXPIRED", message: "Refresh expired", details: null }
                    }),
                    { status: 401 }
                );
            }
            dataCalls += 1;
            return new Response("{}", { status: 200 });
        });

        await expect(apiRequest("/api/v1/teacher/dashboard")).rejects.toMatchObject({
            status: 401,
            code: "AUTH_REFRESH_EXPIRED"
        });
        expect(refreshCalls).toBe(1);
        expect(dataCalls).toBe(0);
        expect(onUnauth).toHaveBeenCalledTimes(1);
        expect(onUnauth).toHaveBeenCalledWith("AUTH_REFRESH_EXPIRED");
        expect(window.localStorage.getItem("slp.session.v2")).toBeNull();
    });
});
