import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../features/auth/AuthContext";
import { LoginPage } from "../features/auth/LoginPage";
import { RequireRole } from "../features/auth/RoleRoutes";
import { PreferencesProvider } from "../features/preferences/PreferencesContext";
import { loadStoredSession, saveStoredSession } from "../shared/api/client";

const envelope = (data: unknown) => new Response(
    JSON.stringify({ success: true, data, meta: { requestId: "test-request" }, error: null }),
    { status: 200, headers: { "Content-Type": "application/json" } }
);

describe("Student Portal foundation", () => {
    beforeEach(() => {
        window.localStorage.clear();
        vi.restoreAllMocks();
    });

    it("accepts student login and routes to the student dashboard", async () => {
        vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
            const url = String(input);
            if (url.includes("/api/v1/health")) {
                return envelope({ status: "ok" });
            }
            if (url.includes("/api/v1/auth/login")) {
                return envelope({
                    accessToken: "student-jwt",
                    tokenType: "Bearer",
                    expiresIn: "15m",
                    user: {
                        id: "10",
                        schoolId: "1",
                        schoolCode: "PILOT-001",
                        name: "Aarav Sharma",
                        email: "aarav@school.example",
                        role: "STUDENT"
                    }
                });
            }
            if (url.includes("/api/v1/auth/me")) {
                return envelope({
                    user: { userId: "10", schoolId: "1", role: "STUDENT", name: "Aarav Sharma", email: "aarav@school.example" },
                    tenant: { schoolId: "1" }
                });
            }
            return new Response("Not found", { status: 404 });
        });

        render(
            <AuthProvider>
                <MemoryRouter initialEntries={["/login"]}>
                    <Routes>
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/student/dashboard" element={<div>Student Portal Home</div>} />
                        <Route path="/teacher/dashboard" element={<div>Teacher Portal Home</div>} />
                    </Routes>
                </MemoryRouter>
            </AuthProvider>
        );

        fireEvent.change(screen.getByLabelText(/School Code/i), { target: { value: "PILOT-001" } });
        fireEvent.change(screen.getByLabelText(/Institutional Email/i), { target: { value: "aarav@school.example" } });
        fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: "student-password" } });
        fireEvent.click(screen.getByRole("button", { name: /Sign In to School Portal/i }));

        await waitFor(() => expect(screen.getByText("Student Portal Home")).toBeInTheDocument());
        expect(loadStoredSession()?.user.role).toBe("STUDENT");
        expect(window.localStorage.getItem("slp.teacher.session.v1")).toBeNull();
    });

    it("redirects a student away from a teacher-only route after server role revalidation", async () => {
        saveStoredSession({
            accessToken: "student-jwt",
            user: {
                id: "10",
                schoolId: "1",
                schoolCode: "PILOT-001",
                name: "Aarav Sharma",
                email: "aarav@school.example",
                role: "STUDENT"
            }
        });

        vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
            if (String(input).includes("/api/v1/auth/me")) {
                return envelope({
                    user: { userId: "10", schoolId: "1", role: "STUDENT", name: "Aarav Sharma", email: "aarav@school.example" },
                    tenant: { schoolId: "1" }
                });
            }
            return new Response("Not found", { status: 404 });
        });

        render(
            <AuthProvider>
                <MemoryRouter initialEntries={["/teacher/dashboard"]}>
                    <Routes>
                        <Route path="/teacher/dashboard" element={<RequireRole role="TEACHER"><div>Teacher Portal Protected</div></RequireRole>} />
                        <Route path="/student/dashboard" element={<div>Student Portal Protected</div>} />
                    </Routes>
                </MemoryRouter>
            </AuthProvider>
        );

        await waitFor(() => expect(screen.getByText("Student Portal Protected")).toBeInTheDocument());
        expect(screen.queryByText("Teacher Portal Protected")).not.toBeInTheDocument();
    });

    it("keeps teacher access working after role-aware authentication", async () => {
        saveStoredSession({
            accessToken: "teacher-jwt",
            user: {
                id: "3",
                schoolId: "1",
                schoolCode: "PILOT-001",
                name: "Pilot Teacher",
                email: "teacher@school.example",
                role: "TEACHER"
            }
        });

        vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
            if (String(input).includes("/api/v1/auth/me")) {
                return envelope({
                    user: { userId: "3", schoolId: "1", role: "TEACHER", teacherId: "3", name: "Pilot Teacher", email: "teacher@school.example" },
                    tenant: { schoolId: "1" }
                });
            }
            return new Response("Not found", { status: 404 });
        });

        render(
            <AuthProvider>
                <MemoryRouter initialEntries={["/teacher/dashboard"]}>
                    <Routes>
                        <Route path="/teacher/dashboard" element={<RequireRole role="TEACHER"><div>Teacher Portal Protected</div></RequireRole>} />
                        <Route path="/student/dashboard" element={<div>Student Portal Protected</div>} />
                    </Routes>
                </MemoryRouter>
            </AuthProvider>
        );

        await waitFor(() => expect(screen.getByText("Teacher Portal Protected")).toBeInTheDocument());
    });

    it("does not call teacher preferences for an authenticated student", async () => {
        saveStoredSession({
            accessToken: "student-jwt",
            user: {
                id: "10",
                schoolId: "1",
                schoolCode: "PILOT-001",
                name: "Aarav Sharma",
                email: "aarav@school.example",
                role: "STUDENT"
            }
        });

        const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
            if (String(input).includes("/api/v1/auth/me")) {
                return envelope({
                    user: { userId: "10", schoolId: "1", role: "STUDENT", name: "Aarav Sharma", email: "aarav@school.example" },
                    tenant: { schoolId: "1" }
                });
            }
            return new Response("Not found", { status: 404 });
        });

        render(
            <AuthProvider>
                <PreferencesProvider>
                    <MemoryRouter><div>Student preference defaults</div></MemoryRouter>
                </PreferencesProvider>
            </AuthProvider>
        );

        await waitFor(() => {
            expect(fetchMock.mock.calls.some(([input]) => String(input).includes("/api/v1/auth/me"))).toBe(true);
        });
        expect(fetchMock.mock.calls.some(([input]) => String(input).includes("/api/v1/teacher/preferences"))).toBe(false);
    });

    it("migrates an existing teacher session to the role-neutral storage key", () => {
        window.localStorage.setItem("slp.teacher.session.v1", JSON.stringify({
            accessToken: "legacy-teacher-token",
            user: {
                id: "3",
                schoolId: "1",
                name: "Pilot Teacher",
                email: "teacher@school.example",
                role: "TEACHER"
            }
        }));

        expect(loadStoredSession()?.accessToken).toBe("legacy-teacher-token");
        expect(window.localStorage.getItem("slp.session.v2")).not.toBeNull();
        expect(window.localStorage.getItem("slp.teacher.session.v1")).toBeNull();
    });
});
