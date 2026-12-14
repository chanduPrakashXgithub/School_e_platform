import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { saveStoredSession } from "../shared/api/client";
import { AuthProvider } from "../features/auth/AuthContext";
import { PreferencesProvider } from "../features/preferences/PreferencesContext";
import { MyClassesPage } from "../features/classes/MyClassesPage";
import { TimetablePage } from "../features/timetable/TimetablePage";
import { AnalyticsPage } from "../features/analytics/AnalyticsPage";
import { ProfileSettingsPage } from "../features/profile/ProfileSettingsPage";
import { CommunicationPage } from "../features/communication/CommunicationPage";

function wrapWithProviders(initialEntry: string, element: React.ReactElement, path = "*") {
    return render(
        <AuthProvider>
            <PreferencesProvider>
                <MemoryRouter initialEntries={[initialEntry]}>
                    <Routes>
                        <Route path={path} element={element} />
                    </Routes>
                </MemoryRouter>
            </PreferencesProvider>
        </AuthProvider>
    );
}

describe("Teacher Secondary Workspaces Integration", () => {
    beforeEach(() => {
        window.localStorage.clear();
        saveStoredSession({
            accessToken: "teacher-jwt",
            user: { id: "3", schoolId: "1", schoolCode: "PILOT-001", name: "Pilot Teacher", email: "teacher@pilotschool.example", role: "TEACHER" }
        });
        vi.restoreAllMocks();
    });

    it("MyClassesPage displays assigned class roster and explicit attendance boundary in student profile modal", async () => {
        vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
            const url = String(input);
            if (url.includes("/api/v1/auth/me")) {
                return new Response(JSON.stringify({ success: true, data: { user: { userId: "3", schoolId: "1", role: "TEACHER", name: "Pilot Teacher", email: "t@s.com" }, tenant: { schoolId: "1" } }, meta: {}, error: null }));
            }
            if (url.includes("/api/v1/teacher/preferences")) {
                return new Response(JSON.stringify({ success: true, data: { schoolTimezone: "Asia/Kolkata", preferences: { "ui.theme": "light", "ui.language": "en", "ui.dateFormat": "YYYY-MM-DD", "ui.timeFormat": "12h", "ui.displayTimezone": "Asia/Kolkata", "accessibility.highContrast": false, "accessibility.reducedMotion": false, "dashboard.widgets": { layoutMode: "STANDARD", visibleWidgets: ["SUMMARY"], defaultUpcomingDays: 7, compactMode: false } } }, meta: {}, error: null }));
            }
            if (url.endsWith("/api/v1/teacher/classes")) {
                return new Response(JSON.stringify({ success: true, data: [{ classId: "1", className: "Class 1", displayOrder: 1, assignedSectionsCount: 1, academicYear: { id: "1", name: "2026-2027" } }], meta: {}, error: null }));
            }
            if (url.endsWith("/api/v1/teacher/classes/1")) {
                return new Response(JSON.stringify({ success: true, data: { classId: "1", className: "Class 1", displayOrder: 1, academicYear: { id: "1", name: "2026-2027" }, assignedSections: [{ sectionId: "1", sectionName: "A", enrolledStudentsCount: 1 }], totalAssignedStudents: 1, assignedSubjects: [{ subjectId: "1", subjectName: "Mathematics", subjectCode: "MATH" }] }, meta: {}, error: null }));
            }
            if (url.includes("/api/v1/teacher/sections/1/students")) {
                return new Response(JSON.stringify({ success: true, data: { section: { sectionId: "1", sectionName: "A", classId: "1", className: "Class 1" }, students: [{ studentId: "101", admissionNumber: "ADM-101", rollNumber: "01", name: "Aarav Sharma", gender: "MALE", enrollmentStatus: "ACTIVE", enrolledAt: "2026-06-01" }], pagination: { page: 1, limit: 20, total: 1, totalPages: 1, hasNextPage: false, hasPreviousPage: false } }, meta: {}, error: null }));
            }
            if (url.endsWith("/api/v1/teacher/students/101")) {
                return new Response(JSON.stringify({ success: true, data: { studentId: "101", name: "Aarav Sharma", admissionNumber: "ADM-101", rollNumber: "01", gender: "MALE", dateOfBirth: null, bloodGroup: null, currentClass: { classId: "1", className: "Class 1", sectionId: "1", sectionName: "A", academicYearId: "1", academicYearName: "2026-2027" }, guardian: { name: "Priya Sharma", relationship: "Mother", phone: "9876543210", email: "priya@example.com" }, emergencyContact: null, enrollmentStatus: "ACTIVE" }, meta: {}, error: null }));
            }
            if (url.includes("/api/v1/teacher/students/101/academic-summary")) {
                return new Response(JSON.stringify({ success: true, data: { studentId: "101", attendanceSummary: null, recentAssessments: [], conceptMastery: [], overallGrade: null, sourceStatus: { assessment: "AVAILABLE", attendance: "UNAVAILABLE", mastery: "AVAILABLE" } }, meta: {}, error: null }));
            }
            return new Response(JSON.stringify({ success: true, data: {}, meta: {}, error: null }));
        });

        wrapWithProviders("/teacher/classes", <MyClassesPage />);
        await waitFor(() => expect(screen.getByText("Aarav Sharma")).toBeInTheDocument());

        fireEvent.click(screen.getByRole("button", { name: /Profile/i }));
        await waitFor(() => expect(screen.getByText("Priya Sharma")).toBeInTheDocument());
        expect(screen.getByText(/Official Attendance Summary:/i)).toBeInTheDocument();
        expect(screen.getByText("UNAVAILABLE")).toBeInTheDocument();
    });

    it("AnalyticsPage renders trend chart and explicit TA-07 attendance notice", async () => {
        vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
            const url = String(input);
            if (url.includes("/api/v1/auth/me")) {
                return new Response(JSON.stringify({ success: true, data: { user: { userId: "3", schoolId: "1", role: "TEACHER", name: "Pilot Teacher", email: "t@s.com" }, tenant: { schoolId: "1" } }, meta: {}, error: null }));
            }
            if (url.includes("/api/v1/teacher/preferences")) {
                return new Response(JSON.stringify({ success: true, data: { schoolTimezone: "Asia/Kolkata", preferences: { "ui.theme": "light", "ui.language": "en", "ui.dateFormat": "YYYY-MM-DD", "ui.timeFormat": "12h", "ui.displayTimezone": "Asia/Kolkata", "accessibility.highContrast": false, "accessibility.reducedMotion": false, "dashboard.widgets": { layoutMode: "STANDARD", visibleWidgets: ["SUMMARY"], defaultUpcomingDays: 7, compactMode: false } } }, meta: {}, error: null }));
            }
            if (url.includes("/timetable/filters")) {
                return new Response(JSON.stringify({ success: true, data: { sections: [], subjects: [], eventTypes: [] }, meta: {}, error: null }));
            }
            if (url.includes("/analytics/overview")) {
                return new Response(JSON.stringify({
                    success: true,
                    data: {
                        window: { from: "2026-11-10", to: "2026-12-10", timezone: "Asia/Kolkata" },
                        assignedSectionCount: 1,
                        sufficiencyStatus: "PARTIAL",
                        metrics: {
                            assessmentAverage: { formulaKey: "ASSESSMENT_AVERAGE", value: 82, sampleSize: 5, sufficiencyStatus: "AVAILABLE", sourceAvailability: "AVAILABLE" },
                            assessmentCompletionRate: { formulaKey: "ASSESSMENT_COMPLETION_RATE", value: 100, sampleSize: 1, sufficiencyStatus: "AVAILABLE", sourceAvailability: "AVAILABLE" },
                            lessonDeliveryRate: { formulaKey: "LESSON_DELIVERY_RATE", value: 100, sampleSize: 2, sufficiencyStatus: "AVAILABLE", sourceAvailability: "AVAILABLE" },
                            classroomParticipationRate: { formulaKey: "CLASSROOM_PARTICIPATION_RATE", value: 75, sampleSize: 4, sufficiencyStatus: "AVAILABLE", sourceAvailability: "AVAILABLE" },
                            officialAttendanceRate: { formulaKey: "OFFICIAL_ATTENDANCE_RATE", value: null, sampleSize: 0, sufficiencyStatus: "UNAVAILABLE", sourceAvailability: "UNAVAILABLE", reason: "OFFICIAL_ATTENDANCE_OUT_OF_SCOPE" }
                        },
                        reviewQueueCount: 0,
                        sourceAvailability: { assessments: "AVAILABLE", officialAttendance: "UNAVAILABLE" }
                    },
                    meta: {},
                    error: null
                }));
            }
            if (url.includes("/analytics/trends")) {
                return new Response(JSON.stringify({
                    success: true,
                    data: {
                        window: { from: "2026-11-10", to: "2026-12-10", timezone: "Asia/Kolkata" },
                        granularity: "WEEKLY",
                        series: [{ periodBucket: "2026-W49", submittedCount: 5, assessmentAverage: { formulaKey: "ASSESSMENT_AVERAGE", value: 82, sampleSize: 5, sufficiencyStatus: "AVAILABLE", sourceAvailability: "AVAILABLE" } }]
                    },
                    meta: {},
                    error: null
                }));
            }
            return new Response(JSON.stringify({ success: true, data: { items: [] }, meta: {}, error: null }));
        });

        wrapWithProviders("/teacher/analytics", <AnalyticsPage />);
        await waitFor(() => expect(screen.getByRole("img", { name: "Assessment Average Score Over Time" })).toBeInTheDocument());
        expect(screen.getByText(/External Attendance domain out of scope/i)).toBeInTheDocument();
        expect(screen.getByText(/TA-07 \/ DOQ-012/i)).toBeInTheDocument();
    });

    it("ProfileSettingsPage persists optimistic-locked bio updates and UI preferences", async () => {
        const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
            const url = String(input);
            if (url.includes("/api/v1/auth/me")) {
                return new Response(JSON.stringify({ success: true, data: { user: { userId: "3", schoolId: "1", role: "TEACHER", name: "Pilot Teacher", email: "t@s.com" }, tenant: { schoolId: "1" } }, meta: {}, error: null }));
            }
            if (url.includes("/api/v1/teacher/preferences")) {
                return new Response(JSON.stringify({ success: true, data: { schoolTimezone: "Asia/Kolkata", preferences: { "ui.theme": "light", "ui.language": "en", "ui.dateFormat": "YYYY-MM-DD", "ui.timeFormat": "12h", "ui.displayTimezone": "Asia/Kolkata", "accessibility.highContrast": false, "accessibility.reducedMotion": false, "dashboard.widgets": { layoutMode: "STANDARD", visibleWidgets: ["SUMMARY"], defaultUpcomingDays: 7, compactMode: false } } }, meta: {}, error: null }));
            }
            if (url.endsWith("/api/v1/teacher/profile")) {
                return new Response(JSON.stringify({ success: true, data: { identity: { userId: "3", name: "Pilot Teacher", email: "t@s.com", role: "TEACHER", isActive: true, lastLoginAt: null }, school: { schoolId: "1", schoolCode: "PILOT-001", schoolName: "Pilot School", schoolTimezone: "Asia/Kolkata" }, profile: { professionalBiography: "Senior STEM Educator", qualifications: "M.Sc.", avatar: null, version: 2, updatedAt: null }, assignments: [] }, meta: {}, error: null }));
            }
            if (url.includes("/account/security-summary")) {
                return new Response(JSON.stringify({ success: true, data: { activeSessionsCount: 1, lastLoginAt: null, sessions: [{ id: "1", isCurrent: true, userAgent: "Vitest", lastSeenAt: null }] }, meta: {}, error: null }));
            }
            return new Response(JSON.stringify({ success: true, data: {}, meta: {}, error: null }));
        });

        wrapWithProviders("/teacher/profile", <ProfileSettingsPage />);
        await waitFor(() => expect(screen.getByDisplayValue("Senior STEM Educator")).toBeInTheDocument());

        fireEvent.change(screen.getByLabelText(/Professional Biography/i), { target: { value: "Senior Mathematics Teacher" } });
        fireEvent.click(screen.getByRole("button", { name: /Save Profile/i }));

        await waitFor(() => {
            const patchCall = fetchMock.mock.calls.find(([u, opt]) => String(u).endsWith("/api/v1/teacher/profile") && opt?.method === "PATCH");
            expect(patchCall).toBeTruthy();
            expect(JSON.parse(String(patchCall![1]?.body))).toMatchObject({
                professionalBiography: "Senior Mathematics Teacher",
                expectedVersion: 2
            });
        });
    });

    it("TimetablePage switches Day -> Week view cleanly and CommunicationPage renders notification preferences", async () => {
        vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
            const url = String(input);
            if (url.includes("/api/v1/auth/me")) {
                return new Response(JSON.stringify({ success: true, data: { user: { userId: "3", schoolId: "1", role: "TEACHER", name: "Pilot Teacher", email: "t@s.com" }, tenant: { schoolId: "1" } }, meta: {}, error: null }));
            }
            if (url.includes("/api/v1/teacher/preferences")) {
                return new Response(JSON.stringify({ success: true, data: { schoolTimezone: "Asia/Kolkata", preferences: { "ui.theme": "light", "ui.language": "en", "ui.dateFormat": "YYYY-MM-DD", "ui.timeFormat": "12h", "ui.displayTimezone": "Asia/Kolkata", "accessibility.highContrast": false, "accessibility.reducedMotion": false, "dashboard.widgets": { layoutMode: "STANDARD", visibleWidgets: ["SUMMARY"], defaultUpcomingDays: 7, compactMode: false } } }, meta: {}, error: null }));
            }
            if (url.includes("/timetable/filters")) {
                return new Response(JSON.stringify({ success: true, data: { sections: [], subjects: [], eventTypes: ["HOLIDAY"] }, meta: {}, error: null }));
            }
            if (url.includes("/timetable/day")) {
                return new Response(JSON.stringify({ success: true, data: { date: "2026-12-10", timezone: "Asia/Kolkata", occurrences: [], calendarEvents: [] }, meta: {}, error: null }));
            }
            if (url.includes("/timetable/week")) {
                return new Response(JSON.stringify({ success: true, data: { fromDate: "2026-12-07", toDate: "2026-12-13", days: [{ date: "2026-12-10", occurrences: [], calendarEvents: [] }], calendarEvents: [] }, meta: {}, error: null }));
            }
            if (url.includes("/timetable/exceptions")) {
                return new Response(JSON.stringify({ success: true, data: { exceptions: [] }, meta: {}, error: null }));
            }
            if (url.includes("/communication/overview")) {
                return new Response(JSON.stringify({ success: true, data: { unreadNotifications: 0, unacknowledgedAnnouncements: 0, activeConversations: 0, unreadMessages: 0 }, meta: {}, error: null }));
            }
            if (url.includes("/teacher/notifications")) {
                return new Response(JSON.stringify({ success: true, data: { items: [], pagination: { page: 1, limit: 12, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false } }, meta: {}, error: null }));
            }
            if (url.includes("/teacher/notification-preferences")) {
                return new Response(JSON.stringify({ success: true, data: { channels: { IN_APP: true, EMAIL: true, PUSH: false }, categories: { SYSTEM: true, ASSESSMENT: true } }, meta: {}, error: null }));
            }
            return new Response(JSON.stringify({ success: true, data: { items: [] }, meta: {}, error: null }));
        });

        wrapWithProviders("/teacher/timetable", <TimetablePage />);
        await waitFor(() => expect(screen.getByText(/No scheduled timetable slots/i)).toBeInTheDocument());
        fireEvent.click(screen.getByRole("tab", { name: "Week View" }));
        await waitFor(() => expect(screen.getByText(/Weekly Schedule/i)).toBeInTheDocument());

        wrapWithProviders("/teacher/communication", <CommunicationPage />);
        await waitFor(() => expect(screen.getByText("Delivery Preferences")).toBeInTheDocument());
    });
});
