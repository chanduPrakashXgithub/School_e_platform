import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { getPortalHome, getPortalPrefix } from "../features/auth/roleHelpers";
import { RequireRole } from "../features/auth/RoleRoutes";
import { CourseAdminLayout } from "../features/course-admin/layout/CourseAdminLayout";
import { CourseAdminDashboardPage } from "../features/course-admin/pages/CourseAdminDashboardPage";
import { CourseManagementPage } from "../features/course-admin/pages/CourseManagementPage";

const mockUseAuth = vi.fn();
vi.mock("../features/auth/authContextDef", () => ({
    useAuth: () => mockUseAuth()
}));

const mockApiRequest = vi.fn();
vi.mock("../shared/api/client", async () => {
    const actual = await vi.importActual<typeof import("../shared/api/client")>("../shared/api/client");
    return {
        ...actual,
        apiRequest: (...args: unknown[]) => mockApiRequest(...args)
    };
});

describe("Course Admin Portal & Role Routing", () => {
    beforeEach(() => {
        mockApiRequest.mockReset();
        mockUseAuth.mockReturnValue({
            user: { id: "10", schoolId: "1", schoolCode: "PILOT-001", name: "Pilot Course Admin", email: "courseadmin@pilotschool.example", role: "CONTENT_ADMIN" },
            token: "fake-token",
            initializing: false,
            logout: vi.fn()
        });
    });

    it("maps CONTENT_ADMIN cleanly to /course-admin portal routes", () => {
        expect(getPortalHome("CONTENT_ADMIN")).toBe("/course-admin/dashboard");
        expect(getPortalPrefix("CONTENT_ADMIN")).toBe("/course-admin");
        expect(getPortalHome("TEACHER")).toBe("/teacher/dashboard");
        expect(getPortalHome("STUDENT")).toBe("/student/dashboard");
    });

    it("blocks TEACHER from accessing CONTENT_ADMIN route guard", () => {
        mockUseAuth.mockReturnValue({
            user: { id: "2", schoolId: "1", name: "Teacher", email: "t@school.test", role: "TEACHER" },
            initializing: false
        });
        render(
            <MemoryRouter initialEntries={["/course-admin/dashboard"]}>
                <Routes>
                    <Route path="/course-admin/dashboard" element={<RequireRole role="CONTENT_ADMIN"><div>Secret Course Admin</div></RequireRole>} />
                    <Route path="/teacher/dashboard" element={<div>Teacher Home</div>} />
                </Routes>
            </MemoryRouter>
        );
        expect(screen.getByText("Teacher Home")).toBeInTheDocument();
        expect(screen.queryByText("Secret Course Admin")).not.toBeInTheDocument();
    });

    it("renders CourseAdminLayout navigation and user identity", () => {
        render(
            <MemoryRouter initialEntries={["/course-admin/dashboard"]}>
                <Routes>
                    <Route path="/course-admin/*" element={<CourseAdminLayout />}>
                        <Route path="dashboard" element={<div>Dashboard Content</div>} />
                    </Route>
                </Routes>
            </MemoryRouter>
        );
        expect(screen.getByLabelText("Course Admin Navigation")).toHaveClass("sidebar-collapsible");
        expect(screen.getByRole("link", { name: "Subjects & Curriculum" })).toHaveClass("nav-link");
        expect(screen.getByRole("link", { name: "Subjects & Curriculum" })).toHaveAttribute("title", "Subjects & Curriculum");
        expect(screen.getByText("Course Admin")).toBeInTheDocument();
        expect(screen.getByText("Subjects & Curriculum")).toBeInTheDocument();
        expect(screen.getByText("Upload Resources")).toBeInTheDocument();
        expect(screen.getByText("Content Library")).toBeInTheDocument();
        expect(screen.getByText("Processing Queue")).toBeInTheDocument();
        expect(screen.getByText("Teacher Assignments")).toBeInTheDocument();
        expect(screen.getByText("Student Enrollments")).toBeInTheDocument();
        expect(screen.getAllByText("Pilot Course Admin").length).toBeGreaterThanOrEqual(1);
        expect(screen.getByText("Dashboard Content")).toBeInTheDocument();
    });

    it("renders live dashboard KPIs and courses from API", async () => {
        mockApiRequest
            .mockResolvedValueOnce({
                profile: { name: "Pilot Course Admin", jobTitle: "Lead Curriculum Admin", department: "Academics", schoolName: "Pilot School", isSchoolWide: true, assignedCourseCount: 5 },
                summary: { coursesTotal: 5, coursesPublished: 4, coursesDraft: 1, coursesArchived: 0, lessonsTotal: 12, lessonsPublished: 10, lessonsDraft: 2, pendingReviews: 3, approvedReviews: 8, rejectedReviews: 1, assignedTeachers: 4, activeEnrollments: 120, lessonCompletionRate: 78.5 },
                courses: [{ id: "1", name: "Mathematics", code: "MATH", category: "STEM", status: "PUBLISHED", visibility: "SCHOOL", unitCount: 4, publishedLessons: 6, teacherCount: 2 }],
                recentActivity: [{ id: "99", action: "COURSE_PUBLISHED", entityType: "SUBJECT", entityId: "1", actorName: "Pilot Course Admin", occurredAt: "2026-12-23T06:00:00.000Z" }]
            })
            .mockResolvedValueOnce({
                academicYears: 1, classes: 10, sections: 20, subjects: 5, chapters: 8, topics: 24,
                resourcesTotal: 14, resourcesProcessing: 0, resourcesReviewRequired: 2, resourcesPublished: 12,
                resourcesFailed: 0, assignedTeachers: 4, liveSessionsTotal: 3, subjectsAwaitingCurriculum: []
            });

        render(
            <MemoryRouter>
                <CourseAdminDashboardPage />
            </MemoryRouter>
        );

        await waitFor(() => expect(screen.getByText("Welcome, Pilot Course Admin")).toBeInTheDocument());
        expect(screen.getByText("Mathematics")).toBeInTheDocument();
        expect(screen.getByText("Content Library (14)")).toBeInTheDocument();
        expect(screen.getByText("120")).toBeInTheDocument();
        expect(screen.getByText("COURSE PUBLISHED")).toBeInTheDocument();
    });

    it("lists courses and submits create course form", async () => {
        mockApiRequest
            .mockResolvedValueOnce({
                items: [{ id: "1", name: "Physics", code: "PHY", category: "STEM", status: "PUBLISHED", visibility: "SCHOOL", unitCount: 2, chapterCount: 4, lessonCount: 3, publishedLessonCount: 2, teacherCount: 1 }],
                pagination: { page: 1, limit: 15, total: 1, totalPages: 1, hasNextPage: false, hasPreviousPage: false }
            })
            .mockResolvedValueOnce({ id: "2", name: "Chemistry", code: "CHEM", status: "DRAFT" })
            .mockResolvedValueOnce({
                items: [
                    { id: "1", name: "Physics", code: "PHY", category: "STEM", status: "PUBLISHED", visibility: "SCHOOL", unitCount: 2, chapterCount: 4, lessonCount: 3, publishedLessonCount: 2, teacherCount: 1 },
                    { id: "2", name: "Chemistry", code: "CHEM", category: "STEM", status: "DRAFT", visibility: "SCHOOL", unitCount: 0, chapterCount: 0, lessonCount: 0, publishedLessonCount: 0, teacherCount: 0 }
                ],
                pagination: { page: 1, limit: 15, total: 2, totalPages: 1, hasNextPage: false, hasPreviousPage: false }
            });

        render(
            <MemoryRouter>
                <CourseManagementPage />
            </MemoryRouter>
        );

        await waitFor(() => expect(screen.getByText("Physics")).toBeInTheDocument());
        fireEvent.click(screen.getByRole("button", { name: /create course/i }));
        fireEvent.change(screen.getByLabelText(/course name/i), { target: { value: "Chemistry" } });
        fireEvent.change(screen.getByLabelText(/course code/i), { target: { value: "CHEM" } });
        fireEvent.click(screen.getAllByRole("button", { name: /^create course$/i }).at(-1)!);

        await waitFor(() =>
            expect(mockApiRequest).toHaveBeenCalledWith(
                "/api/v1/course-admin/courses",
                expect.objectContaining({
                    method: "POST",
                    body: expect.objectContaining({ name: "Chemistry", code: "CHEM" })
                })
            )
        );
    });
});
