import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { saveStoredSession } from "../shared/api/client";
import { AuthProvider } from "../features/auth/AuthContext";
import { PreferencesProvider } from "../features/preferences/PreferencesContext";
import { TeacherDashboardPage } from "../features/teacher-dashboard/TeacherDashboardPage";
import { TeacherDashboardLayout } from "../shared/components/TeacherDashboardLayout";

function buildMockDashboard(overrides: Record<string, unknown> = {}) {
    return {
        teacher: { id: "3", name: "Pilot Teacher", email: "teacher@pilotschool.example" },
        schoolTimezone: "Asia/Kolkata",
        academicYear: { id: "1", name: "2026-2027" },
        summary: {
            todayClasses: 2,
            completedClasses: 1,
            upcomingClasses: 4,
            pendingTasks: 3,
            unreadNotifications: 1,
            draftLessons: 1,
            pendingGrading: 2
        },
        todayClasses: [
            {
                scheduleId: "11",
                subject: "Mathematics",
                class: "Class 5",
                section: "A",
                room: "204",
                startsAt: "2026-12-10T04:30:00.000Z",
                endsAt: "2026-12-10T05:15:00.000Z",
                timezone: "Asia/Kolkata",
                scheduleStatus: "SCHEDULED",
                sessionStatus: "LIVE",
                lessonId: "7",
                lessonStatus: "PUBLISHED"
            }
        ],
        upcomingClasses: [],
        tasks: [
            {
                publicId: "task-g1",
                title: "Grade Algebraic Fractions Quiz",
                category: "ASSESSMENT_GRADING",
                sourceModule: "ASSESSMENT",
                dueAt: null,
                priority: "HIGH",
                status: "OPEN",
                actionPath: "/teacher/assessments/grading"
            }
        ],
        notifications: [
            {
                id: "90",
                title: "2 submissions ready for manual grading",
                category: "ASSESSMENT",
                priority: "HIGH",
                isRead: false,
                createdAt: "2026-12-10T04:00:00.000Z",
                actionPath: "/teacher/assessments/grading"
            }
        ],
        quickActions: [
            { key: "PREPARE_LESSON", label: "Prepare Lesson", actionPath: "/teacher/studio/create", enabled: true },
            { key: "START_LIVE_CLASS", label: "Start Live Class", actionPath: "/teacher/classroom/start", enabled: false }
        ],
        preferences: {
            layoutMode: "STANDARD",
            visibleWidgets: ["SUMMARY", "TODAY_CLASSES", "UPCOMING_CLASSES", "PENDING_WORK", "ALERTS", "QUICK_ACTIONS"],
            defaultUpcomingDays: 7,
            compactMode: false
        },
        generatedAt: "2026-12-10T05:00:00.000Z",
        sources: {
            timetable: "SUCCESS",
            teachingStudio: "SUCCESS",
            assessment: "SUCCESS",
            notifications: "SUCCESS"
        },
        ...overrides
    };
}

describe("TeacherDashboardPage Backend Integration & Resilience", () => {
    beforeEach(() => {
        window.localStorage.clear();
        saveStoredSession({
            accessToken: "teacher-jwt",
            user: { id: "3", schoolId: "1", schoolCode: "PILOT-001", name: "Pilot Teacher", email: "teacher@pilotschool.example", role: "TEACHER" }
        });
        vi.restoreAllMocks();
    });

    it("renders live KPI metrics, today schedule, quick actions, and explicit attendance out-of-scope notice", async () => {
        vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
            const url = String(input);
            if (url.includes("/api/v1/auth/me")) {
                return new Response(JSON.stringify({ success: true, data: { user: { userId: "3", schoolId: "1", role: "TEACHER", name: "Pilot Teacher", email: "teacher@pilotschool.example" }, tenant: { schoolId: "1" } }, meta: {}, error: null }));
            }
            if (url.includes("/api/v1/teacher/preferences")) {
                return new Response(JSON.stringify({ success: true, data: { schoolTimezone: "Asia/Kolkata", preferences: { "ui.theme": "light", "ui.language": "en", "ui.dateFormat": "YYYY-MM-DD", "ui.timeFormat": "12h", "ui.displayTimezone": "Asia/Kolkata", "accessibility.highContrast": false, "accessibility.reducedMotion": false, "dashboard.widgets": buildMockDashboard().preferences } }, meta: {}, error: null }));
            }
            if (url.includes("/api/v1/teacher/dashboard") && !url.includes("/pending-work") && !url.includes("/alerts") && !url.includes("/upcoming")) {
                return new Response(JSON.stringify({ success: true, data: buildMockDashboard(), meta: {}, error: null }));
            }
            if (url.includes("/api/v1/teacher/classes")) {
                return new Response(JSON.stringify({ success: true, data: [{ classId: "5", className: "Class 5", displayOrder: 5, assignedSectionsCount: 1, academicYear: { id: "1", name: "2026-2027" } }], meta: {}, error: null }));
            }
            if (url.includes("/api/v1/teacher/analytics/overview")) {
                return new Response(JSON.stringify({
                    success: true,
                    data: {
                        window: { from: "2026-11-10", to: "2026-12-10", timezone: "Asia/Kolkata" },
                        assignedSectionCount: 1,
                        sufficiencyStatus: "PARTIAL",
                        metrics: {
                            assessmentAverage: { formulaKey: "ASSESSMENT_AVERAGE", value: 84, sampleSize: 12, sufficiencyStatus: "AVAILABLE", sourceAvailability: "AVAILABLE" },
                            assessmentCompletionRate: { formulaKey: "ASSESSMENT_COMPLETION_RATE", value: 90, sampleSize: 2, sufficiencyStatus: "AVAILABLE", sourceAvailability: "AVAILABLE" },
                            lessonDeliveryRate: { formulaKey: "LESSON_DELIVERY_RATE", value: 75, sampleSize: 4, sufficiencyStatus: "AVAILABLE", sourceAvailability: "AVAILABLE" },
                            classroomParticipationRate: { formulaKey: "CLASSROOM_PARTICIPATION_RATE", value: 88, sampleSize: 5, sufficiencyStatus: "AVAILABLE", sourceAvailability: "AVAILABLE" },
                            officialAttendanceRate: { formulaKey: "OFFICIAL_ATTENDANCE_RATE", value: null, sampleSize: 0, sufficiencyStatus: "UNAVAILABLE", sourceAvailability: "UNAVAILABLE", reason: "OFFICIAL_ATTENDANCE_OUT_OF_SCOPE" }
                        },
                        reviewQueueCount: 1,
                        sourceAvailability: { assessments: "AVAILABLE", officialAttendance: "UNAVAILABLE" }
                    },
                    meta: {},
                    error: null
                }));
            }
            return new Response(JSON.stringify({ success: true, data: {}, meta: {}, error: null }));
        });

        render(
            <AuthProvider>
                <PreferencesProvider>
                    <MemoryRouter initialEntries={["/teacher/dashboard"]}>
                        <Routes>
                            <Route path="/teacher/dashboard" element={<TeacherDashboardPage />} />
                        </Routes>
                    </MemoryRouter>
                </PreferencesProvider>
            </AuthProvider>
        );

        await waitFor(() => {
            expect(screen.getByText(/Pilot Teacher/)).toBeInTheDocument();
        });

        expect(screen.getByText(/Mathematics · Class 5 A/)).toBeInTheDocument();
        expect(screen.getByText("Grade Algebraic Fractions Quiz")).toBeInTheDocument();
        expect(screen.getByText(/Official Attendance: UNAVAILABLE/i)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /Prepare Lesson/i })).toBeEnabled();
        expect(screen.getByRole("button", { name: /Start Live Class/i })).toBeDisabled();
    });

    it("renders explicit Unavailable notice instead of fabricated zeros when upstream timetable is UNAVAILABLE and posts mark-read", async () => {
        const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
            const url = String(input);
            if (url.includes("/api/v1/auth/me")) {
                return new Response(JSON.stringify({ success: true, data: { user: { userId: "3", schoolId: "1", role: "TEACHER", name: "Pilot Teacher", email: "t@s.com" }, tenant: { schoolId: "1" } }, meta: {}, error: null }));
            }
            if (url.includes("/api/v1/teacher/preferences")) {
                return new Response(JSON.stringify({ success: true, data: { schoolTimezone: "Asia/Kolkata", preferences: { "ui.theme": "light", "ui.language": "en", "ui.dateFormat": "YYYY-MM-DD", "ui.timeFormat": "12h", "ui.displayTimezone": "Asia/Kolkata", "accessibility.highContrast": false, "accessibility.reducedMotion": false, "dashboard.widgets": buildMockDashboard().preferences } }, meta: {}, error: null }));
            }
            if (url.includes("/api/v1/teacher/notifications/90/read") && init?.method === "POST") {
                return new Response(JSON.stringify({ success: true, data: { id: "90", isRead: true }, meta: {}, error: null }));
            }
            if (url.includes("/api/v1/teacher/dashboard/alerts")) {
                return new Response(JSON.stringify({ success: true, data: { unreadCount: 0, notifications: [], pagination: { page: 1, limit: 6, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false }, sourceStatus: "SUCCESS" }, meta: {}, error: null }));
            }
            if (url.includes("/api/v1/teacher/dashboard") && !url.includes("/pending-work") && !url.includes("/alerts") && !url.includes("/upcoming")) {
                const payload = buildMockDashboard({
                    summary: {
                        todayClasses: null,
                        completedClasses: null,
                        upcomingClasses: null,
                        pendingTasks: 3,
                        unreadNotifications: 1,
                        draftLessons: 1,
                        pendingGrading: 2
                    },
                    todayClasses: [],
                    sources: {
                        timetable: "UNAVAILABLE",
                        teachingStudio: "SUCCESS",
                        assessment: "SUCCESS",
                        notifications: "SUCCESS"
                    }
                });
                return new Response(JSON.stringify({ success: true, data: payload, meta: {}, error: null }));
            }
            if (url.includes("/api/v1/teacher/classes")) {
                return new Response(JSON.stringify({ success: true, data: [], meta: {}, error: null }));
            }
            return new Response(JSON.stringify({ success: false, data: null, meta: {}, error: { code: "DOWN", message: "down", details: null } }), { status: 503 });
        });

        render(
            <AuthProvider>
                <PreferencesProvider>
                    <MemoryRouter initialEntries={["/teacher/dashboard"]}>
                        <Routes>
                            <Route path="/teacher/dashboard" element={<TeacherDashboardPage />} />
                            <Route path="/teacher/assessments/grading" element={<div>Grading Route</div>} />
                        </Routes>
                    </MemoryRouter>
                </PreferencesProvider>
            </AuthProvider>
        );

        await waitFor(() => {
            expect(screen.getByText(/Timetable — Unavailable/i)).toBeInTheDocument();
        });

        const markReadBtn = screen.getByRole("button", { name: "Mark Read" });
        fireEvent.click(markReadBtn);

        await waitFor(() => {
            const readCall = fetchMock.mock.calls.find(([u, opt]) => String(u).includes("/notifications/90/read") && opt?.method === "POST");
            expect(readCall).toBeTruthy();
        });
    });

    it("renders collapsible hover-expandable teacher sidebar without My Lessons or AI & Video Studio", async () => {
        vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
            const url = String(input);
            if (url.includes("/api/v1/auth/me")) {
                return new Response(JSON.stringify({
                    success: true,
                    data: { user: { userId: "3", role: "TEACHER", schoolId: "1", teacherId: "3" }, tenant: { schoolId: "1" } },
                    meta: {}, error: null
                }));
            }
            if (url.includes("/notifications/unread-count")) {
                return new Response(JSON.stringify({ success: true, data: { unreadCount: 0 }, meta: {}, error: null }));
            }
            if (url.includes("/teacher/profile")) {
                return new Response(JSON.stringify({ success: true, data: { profile: {} }, meta: {}, error: null }));
            }
            return new Response(JSON.stringify({ success: true, data: {}, meta: {}, error: null }));
        });

        render(
            <AuthProvider>
                <PreferencesProvider>
                    <MemoryRouter initialEntries={["/teacher/dashboard"]}>
                        <Routes>
                            <Route element={<TeacherDashboardLayout />}>
                                <Route path="/teacher/dashboard" element={<div>Dashboard Content</div>} />
                            </Route>
                        </Routes>
                    </MemoryRouter>
                </PreferencesProvider>
            </AuthProvider>
        );

        await waitFor(() => {
            expect(screen.getByText("Dashboard Content")).toBeInTheDocument();
        });

        const sidebar = screen.getByLabelText("Teacher Interface Navigation");
        expect(sidebar).toHaveClass("sidebar-collapsible");
        expect(screen.getByRole("link", { name: "Teaching Studio" })).toHaveAttribute("title", "Teaching Studio");
        expect(screen.queryByRole("link", { name: "My Lessons" })).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "AI & Video Studio" })).not.toBeInTheDocument();
    });
});
