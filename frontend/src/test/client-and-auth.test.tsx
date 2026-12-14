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
        fireEvent.click(screen.getByRole("button", { name: /Sign In to Teacher Portal/i }));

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
});
