import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { saveStoredSession } from "../shared/api/client";
import { AuthProvider } from "../features/auth/AuthContext";
import { PreferencesProvider } from "../features/preferences/PreferencesContext";
import { StudentLayout } from "../features/student/layout/StudentLayout";
import { StudentDashboardPage } from "../features/student/dashboard/StudentDashboardPage";
import { MyLearningPage } from "../features/student/learning/MyLearningPage";
import { SubjectDetailPage } from "../features/student/learning/SubjectDetailPage";
import { LessonPlayerPage } from "../features/student/learning/LessonPlayerPage";
import { StudentAssessmentsPage } from "../features/student/assessments/StudentAssessmentsPage";
import { StudentAssessmentDetailPage } from "../features/student/assessments/StudentAssessmentDetailPage";
import { StudentAttemptPage } from "../features/student/assessments/StudentAttemptPage";
import { StudentTimetablePage } from "../features/student/timetable/StudentTimetablePage";
import { StudentLiveClassroomPage } from "../features/student/live-classes/StudentLiveClassroomPage";
import { StudentProgressPage } from "../features/student/progress/StudentProgressPage";
import { StudentNotificationsPage } from "../features/student/notifications/StudentNotificationsPage";
import { StudentProfilePage } from "../features/student/profile/StudentProfilePage";

const envelope = (data: unknown, status = 200) =>
    new Response(JSON.stringify({ success: true, data, meta: { requestId: "req-test" }, error: null }), {
        status,
        headers: { "Content-Type": "application/json" }
    });

const errEnvelope = (code: string, message: string, status: number) =>
    new Response(JSON.stringify({ success: false, data: null, meta: { requestId: "req-err" }, error: { code, message, details: null } }), {
        status,
        headers: { "Content-Type": "application/json" }
    });

function mockBaseStudentEndpoints(extraHandler: (url: string, init?: RequestInit) => Response | Promise<Response> | null) {
    return vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
        const url = String(input);
        const handled = await extraHandler(url, init);
        if (handled) return handled;

        if (url.includes("/api/v1/auth/me")) {
            return envelope({
                user: { userId: "42", schoolId: "1", schoolCode: "PILOT-001", role: "STUDENT", name: "Aarav Sharma", email: "aarav@school.example" },
                tenant: { schoolId: "1" }
            });
        }
        if (url.includes("/api/v1/student/preferences") && (!init?.method || init.method === "GET")) {
            return envelope({
                schoolTimezone: "Asia/Kolkata",
                preferences: {
                    "ui.theme": "light",
                    "ui.language": "en",
                    "ui.dateFormat": "YYYY-MM-DD",
                    "ui.timeFormat": "12h",
                    "ui.displayTimezone": "Asia/Kolkata",
                    "accessibility.highContrast": false,
                    "accessibility.reducedMotion": false,
                    "student.dashboard.widgets": {
                        layoutMode: "STANDARD",
                        visibleWidgets: [
                            "ENROLLED_SUBJECTS",
                            "CONTINUE_LEARNING",
                            "TODAY_CLASSES",
                            "UPCOMING_CLASSES",
                            "UPCOMING_ASSESSMENTS",
                            "LIVE_SESSIONS",
                            "RECENT_NOTIFICATIONS",
                            "PROGRESS_SUMMARY"
                        ],
                        compactMode: false
                    }
                }
            });
        }
        if (url.includes("/api/v1/student/notifications/unread-count")) {
            return envelope({ unreadCount: 2 });
        }
        if (url.includes("/api/v1/student/profile") && (!init?.method || init.method === "GET")) {
            return envelope({
                identity: { userId: "42", name: "Aarav Sharma", email: "aarav@school.example", role: "STUDENT", admissionNumber: "ADM-42", lastLoginAt: null },
                school: { schoolId: "1", schoolCode: "PILOT-001", schoolName: "Pilot School", timezone: "Asia/Kolkata" },
                accessStatus: "ACTIVE_ENROLLMENT",
                activeEnrollment: {
                    enrollmentId: "10", academicYearId: "1", academicYearName: "2026-2027",
                    classId: "8", className: "Class 8", sectionId: "15", sectionName: "A", rollNumber: "14", status: "ACTIVE", enrolledAt: "2026-06-02"
                },
                previousEnrollments: [],
                profile: { preferredName: "Aarav", bio: "Interested in Algebra", avatar: null, version: 1, updatedAt: null }
            });
        }
        return envelope({});
    });
}

function renderStudentRoute(initialEntry: string, routes: React.ReactNode) {
    return render(
        <AuthProvider>
            <PreferencesProvider>
                <MemoryRouter initialEntries={[initialEntry]}>
                    <Routes>{routes}</Routes>
                </MemoryRouter>
            </PreferencesProvider>
        </AuthProvider>
    );
}

describe("Student Portal Modules & Backend Integration", () => {
    beforeEach(() => {
        window.localStorage.clear();
        saveStoredSession({
            accessToken: "student-jwt",
            user: { id: "42", schoolId: "1", schoolCode: "PILOT-001", name: "Aarav Sharma", email: "aarav@school.example", role: "STUDENT" }
        });
        vi.restoreAllMocks();
    });

    it("StudentLayout displays 8 student navigation links, unread badge, and hides teacher links", async () => {
        mockBaseStudentEndpoints((url) => {
            if (url.includes("/api/v1/student/dashboard")) {
                return envelope({
                    student: { userId: "42", name: "Aarav Sharma", preferredName: "Aarav", admissionNumber: "ADM-42" },
                    schoolTimezone: "Asia/Kolkata",
                    date: "2026-12-14",
                    accessStatus: "ACTIVE_ENROLLMENT",
                    activeEnrollment: {
                        enrollmentId: "10", academicYearId: "1", academicYearName: "2026-2027",
                        classId: "8", className: "Class 8", sectionId: "15", sectionName: "A", rollNumber: "14", status: "ACTIVE", enrolledAt: "2026-06-02"
                    },
                    enrolledSubjects: [],
                    todayClasses: [],
                    upcomingClasses: [],
                    continueLearning: null,
                    upcomingAssessments: [],
                    liveSessions: [],
                    recentNotifications: [],
                    unreadNotificationsCount: 2,
                    progressSummary: {
                        overallMasteryStatus: "Not assessed",
                        releasedAssessmentsAverage: null,
                        releasedAssessmentsCount: 0,
                        completedLessonsCount: 0,
                        inProgressLessonsCount: 0,
                        officialAttendance: { status: "UNAVAILABLE", reason: "OFFICIAL_ATTENDANCE_OUT_OF_SCOPE" }
                    },
                    sources: {
                        timetable: "AVAILABLE", learning: "AVAILABLE", assessments: "AVAILABLE",
                        liveClassroom: "AVAILABLE", notifications: "AVAILABLE", progress: "AVAILABLE"
                    },
                    generatedAt: "2026-12-14T08:00:00.000Z"
                });
            }
            return null;
        });

        renderStudentRoute(
            "/student/dashboard",
            <Route path="/student" element={<StudentLayout />}>
                <Route path="dashboard" element={<StudentDashboardPage />} />
            </Route>
        );

        await waitFor(() => expect(screen.getByText(/My Learning/i)).toBeInTheDocument());
        expect(screen.getByLabelText("Student portal navigation")).toHaveClass("student-sidebar-collapsible");
        expect(screen.getByRole("link", { name: "My Learning" })).toHaveAttribute("title", "My Learning");
        expect(screen.getByText("Assessments")).toBeInTheDocument();
        expect(screen.getByText("Timetable")).toBeInTheDocument();
        expect(screen.getByText("Live Classes")).toBeInTheDocument();
        expect(screen.getByText("My Progress")).toBeInTheDocument();
        expect(screen.getByText("Notifications")).toBeInTheDocument();
        expect(screen.getByText("Profile & Settings")).toBeInTheDocument();
        expect(screen.queryByText(/Teaching Studio/i)).not.toBeInTheDocument();
        await waitFor(() => expect(screen.getByLabelText("2 unread notifications")).toBeInTheDocument());
    });

    it("StudentDashboardPage renders live subjects, continue learning, partial failure notice, and unavailable attendance", async () => {
        mockBaseStudentEndpoints((url) => {
            if (url.includes("/api/v1/student/dashboard")) {
                return envelope({
                    student: { userId: "42", name: "Aarav Sharma", preferredName: "Aarav", admissionNumber: "ADM-42" },
                    schoolTimezone: "Asia/Kolkata",
                    date: "2026-12-14",
                    accessStatus: "ACTIVE_ENROLLMENT",
                    activeEnrollment: {
                        enrollmentId: "10", academicYearId: "1", academicYearName: "2026-2027",
                        classId: "8", className: "Class 8", sectionId: "15", sectionName: "A", rollNumber: "14", status: "ACTIVE", enrolledAt: "2026-06-02"
                    },
                    enrolledSubjects: [
                        { subjectId: "1", name: "Mathematics", code: "MATH", publishedLessonCount: 4, topicCount: 2, completedLessonsCount: 1, inProgressLessonsCount: 1 }
                    ],
                    todayClasses: [],
                    upcomingClasses: [],
                    continueLearning: {
                        lessonId: "9", publishedVersionId: "12", title: "Linear Equations",
                        subjectId: "1", subjectName: "Mathematics", progressState: "IN_PROGRESS",
                        completionPercentage: 50, lastStageId: "31", lastBlockId: null, lastPosition: null, lastActivityAt: "2026-12-14T07:00:00.000Z"
                    },
                    upcomingAssessments: [],
                    liveSessions: [],
                    recentNotifications: [],
                    unreadNotificationsCount: 2,
                    progressSummary: {
                        overallMasteryStatus: "Developing",
                        releasedAssessmentsAverage: null,
                        releasedAssessmentsCount: 0,
                        completedLessonsCount: 1,
                        inProgressLessonsCount: 1,
                        officialAttendance: { status: "UNAVAILABLE", reason: "OFFICIAL_ATTENDANCE_OUT_OF_SCOPE" }
                    },
                    sources: {
                        timetable: "AVAILABLE", learning: "AVAILABLE", assessments: "UNAVAILABLE",
                        liveClassroom: "AVAILABLE", notifications: "AVAILABLE", progress: "AVAILABLE"
                    },
                    generatedAt: "2026-12-14T08:00:00.000Z"
                });
            }
            return null;
        });

        renderStudentRoute("/student/dashboard", <Route path="/student/dashboard" element={<StudentDashboardPage />} />);

        await waitFor(() => expect(screen.getAllByText(/Mathematics/i).length).toBeGreaterThanOrEqual(2));
        expect(screen.getByText(/Resume: Linear Equations/i)).toBeInTheDocument();
        expect(screen.getByText(/Assessments — Unavailable/i)).toBeInTheDocument();
        expect(screen.getByText(/Official Attendance — Unavailable/i)).toBeInTheDocument();
    });

    it("MyLearningPage, SubjectDetailPage, and LessonPlayerPage load chapters and persist stage progress", async () => {
        const progressCalls: string[] = [];
        mockBaseStudentEndpoints((url, init) => {
            if (url.includes("/api/v1/student/learning/subjects/1/chapters")) {
                return envelope({
                    accessStatus: "ACTIVE_ENROLLMENT",
                    subject: { subjectId: "1", name: "Mathematics", code: "MATH" },
                    chapters: [
                        {
                            chapterId: "11", title: "Algebra Basics", displayOrder: 1, unitId: "5", unitTitle: "Unit 1", unitOrder: 1, classId: "8",
                            topicCount: 1, publishedLessonCount: 1, completedLessonsCount: 0,
                            topics: [
                                {
                                    topicId: "21", title: "Linear Equations", description: "One variable", estimatedMinutes: 25, displayOrder: 1,
                                    chapterId: "11", chapterTitle: "Algebra Basics", chapterOrder: 1, unitId: "5", unitTitle: "Unit 1", unitOrder: 1, classId: "8",
                                    publishedLessonCount: 1, completedLessonsCount: 0,
                                    objectives: [{ objectiveId: "31", code: "ALG-1", text: "Solve ax + b = c", bloomLevel: "APPLY" }]
                                }
                            ]
                        }
                    ]
                });
            }
            if (url.includes("/api/v1/student/learning/subjects")) {
                return envelope({
                    accessStatus: "ACTIVE_ENROLLMENT",
                    subjects: [{ subjectId: "1", name: "Mathematics", code: "MATH", publishedLessonCount: 1, topicCount: 1, completedLessonsCount: 0, inProgressLessonsCount: 0 }]
                });
            }
            if (url.includes("/api/v1/student/learning/lessons/9/progress") && init?.method === "POST") {
                const body = JSON.parse(String(init.body || "{}")) as { eventType: string };
                progressCalls.push(body.eventType);
                const isStageDone = body.eventType === "STAGE_COMPLETED" || body.eventType === "COMPLETED";
                return envelope({
                    progressId: "77", lessonId: "9", publishedVersionId: "12",
                    progressState: body.eventType === "COMPLETED" ? "COMPLETED" : "IN_PROGRESS",
                    completionPercentage: isStageDone ? 100 : 0,
                    completedStageIds: isStageDone ? ["101"] : [],
                    lastStageId: "101", lastBlockId: null, lastPosition: null,
                    startedAt: "2026-12-14T07:00:00.000Z", lastActivityAt: "2026-12-14T07:05:00.000Z", completedAt: null, idempotentReplay: false
                });
            }
            if (url.includes("/api/v1/student/learning/lessons/9")) {
                return envelope({
                    lesson: {
                        lessonId: "9", publicId: "pub-9", publishedVersionId: "12", versionNumber: 1, title: "Intro to Linear Equations",
                        description: "Balanced equations", durationMinutes: 20, publishedAt: "2026-12-14T06:00:00.000Z",
                        classId: "8", className: "Class 8", subjectId: "1", subjectName: "Mathematics", subjectCode: "MATH",
                        academicYearId: "1", academicYearName: "2026-2027", learningScope: "CURRENT"
                    },
                    objectives: [{ id: "1", curriculumObjectiveId: "31", text: "Solve simple equations", sourceType: "CURRICULUM" }],
                    topics: [{ topicId: "21", title: "Linear Equations", isPrimary: true }],
                    stages: [
                        {
                            id: "101", publicId: "st-1", stageType: "EXPLANATION", title: "Concept Intro", description: null, sortOrder: 1, estimatedDurationMinutes: 10,
                            blocks: [{
                                id: "501", publicId: "blk-1", blockType: "TEXT", title: "Balance Principle", visibility: "ALL", sortOrder: 1, durationMinutes: 10,
                                contentData: { text: "Keep both sides equal." }, mediaRefs: [], resourceRefs: [], presentation: null
                            }]
                        }
                    ],
                    progress: {
                        progressId: null, progressState: "NOT_STARTED", completionPercentage: 0,
                        completedStageIds: [], lastStageId: null, lastBlockId: null, lastPosition: null, startedAt: null, lastActivityAt: null, completedAt: null
                    }
                });
            }
            if (url.includes("/api/v1/student/learning/lessons")) {
                return envelope({
                    accessStatus: "ACTIVE_ENROLLMENT",
                    lessons: [{
                        lessonId: "9", publicId: "pub-9", publishedVersionId: "12", versionNumber: 1, title: "Intro to Linear Equations",
                        description: "Balanced equations", durationMinutes: 20, publishedAt: "2026-12-14T06:00:00.000Z",
                        classId: "8", className: "Class 8", academicYearId: "1", academicYearName: "2026-2027",
                        subjectId: "1", subjectName: "Mathematics", subjectCode: "MATH", primaryTopicId: "21", primaryTopicTitle: "Linear Equations",
                        progressState: "NOT_STARTED", completionPercentage: 0, learningScope: "CURRENT", lastActivityAt: null, completedAt: null
                    }],
                    pagination: { page: 1, limit: 12, total: 1, totalPages: 1, hasNextPage: false, hasPreviousPage: false }
                });
            }
            return null;
        });

        renderStudentRoute("/student/learning", <Route path="/student/learning" element={<MyLearningPage />} />);
        await waitFor(() => expect(screen.getByText("Intro to Linear Equations")).toBeInTheDocument());
        fireEvent.click(screen.getByRole("tab", { name: "Unlocked Ahead" }));
        await waitFor(() => expect(screen.getByText(/No unlocked cross-grade lessons yet/i)).toBeInTheDocument());

        renderStudentRoute("/student/learning/subjects/1", <Route path="/student/learning/subjects/:subjectId" element={<SubjectDetailPage />} />);
        await waitFor(() => expect(screen.getByText("Algebra Basics")).toBeInTheDocument());
        expect(screen.getByText(/Solve ax \+ b = c/i)).toBeInTheDocument();

        renderStudentRoute("/student/lessons/9", <Route path="/student/lessons/:lessonId" element={<LessonPlayerPage />} />);
        await waitFor(() => expect(screen.getByText("Keep both sides equal.")).toBeInTheDocument());
        fireEvent.click(screen.getByRole("button", { name: /Complete Stage & Continue/i }));
        await waitFor(() => expect(progressCalls).toContain("STAGE_COMPLETED"));
    });

    it("Assessments flow handles list, attempt answer save, submission, and 403 RESULTS_NOT_RELEASED gracefully", async () => {
        let savedResponseCalled = false;
        let submitCalled = false;

        mockBaseStudentEndpoints((url, init) => {
            if (url.includes("/api/v1/student/assessments") && !url.includes("/19")) {
                return envelope({
                    items: [{
                        assignmentId: "19", publicId: "asg-19", assessmentId: "4", assessmentVersionId: "6",
                        title: "Algebra Quiz 1", assessmentType: "FORMATIVE", durationMinutes: 30, totalMarks: 10,
                        classId: "8", className: "Class 8", sectionId: "15", sectionName: "A", subjectId: "1", subjectName: "Mathematics",
                        availableFrom: "2026-12-01T00:00:00.000Z", availableUntil: "2026-12-30T23:59:59.000Z",
                        assignmentStatus: "ACTIVE", attemptLimit: 2, attemptsUsed: 0
                    }],
                    pagination: { page: 1, limit: 12, total: 1, totalPages: 1, hasNextPage: false, hasPreviousPage: false }
                });
            }
            if (url.includes("/api/v1/student/assessments/19") && (!init?.method || init.method === "GET")) {
                return envelope({
                    assignment: {
                        id: "19", publicId: "asg-19", title: "Algebra Quiz 1", assessmentType: "FORMATIVE",
                        instructions: "Answer carefully", durationMinutes: 30, totalMarks: 10,
                        className: "Class 8", sectionName: "A", subjectName: "Mathematics",
                        availableFrom: "2026-12-01T00:00:00.000Z", availableUntil: "2026-12-30T23:59:59.000Z",
                        assignmentStatus: "ACTIVE", attemptLimit: 2, resultReleaseMode: "MANUAL"
                    },
                    attempts: []
                });
            }
            if (url.includes("/api/v1/student/attempts/88/resume")) {
                return envelope({
                    attempt: { id: "88", publicId: "att-88", assignmentId: "19", attemptNumber: 1, attemptStatus: "IN_PROGRESS", startedAt: "2026-12-14T07:00:00.000Z", deadlineAt: "2026-12-14T09:00:00.000Z", submittedAt: null },
                    assignment: { id: "19", title: "Algebra Quiz 1", assessmentType: "FORMATIVE", instructions: null, durationMinutes: 30, totalMarks: 10, passingMarks: null, availableFrom: "2026-12-01T00:00:00.000Z", availableUntil: "2026-12-30T23:59:59.000Z", resultReleaseMode: "MANUAL" },
                    result: { resultStatus: "NOT_GRADED", isReleased: false, marksAwarded: null, percentage: null, gradeLabel: null },
                    questions: [{
                        versionQuestionId: "301", questionVersionId: "401", sortOrder: 1, sectionLabel: "Part A",
                        questionType: "MCQ", marks: 5, negativeMarks: 0, isRequired: true,
                        promptData: { prompt: "What is 2 + 2?", options: [{ id: "optA", text: "3" }, { id: "optB", text: "4" }] },
                        response: null
                    }]
                });
            }
            if (url.includes("/api/v1/student/attempts/88/responses") && init?.method === "PUT") {
                savedResponseCalled = true;
                return envelope({ responseId: "901", questionVersionId: "401", responseRevision: 1, answerStatus: "ANSWERED" });
            }
            if (url.includes("/api/v1/student/attempts/88/submit") && init?.method === "POST") {
                submitCalled = true;
                return envelope({
                    attempt: { id: "88", publicId: "att-88", assignmentId: "19", attemptNumber: 1, attemptStatus: "SUBMITTED", startedAt: "2026-12-14T07:00:00.000Z", deadlineAt: "2026-12-14T09:00:00.000Z", submittedAt: "2026-12-14T07:10:00.000Z" },
                    assignment: { id: "19", title: "Algebra Quiz 1", assessmentType: "FORMATIVE", instructions: null, durationMinutes: 30, totalMarks: 10, passingMarks: null, availableFrom: "2026-12-01T00:00:00.000Z", availableUntil: "2026-12-30T23:59:59.000Z", resultReleaseMode: "MANUAL" },
                    result: { resultStatus: "GRADED", isReleased: false, marksAwarded: null, percentage: null, gradeLabel: null },
                    questions: []
                });
            }
            if (url.includes("/api/v1/student/attempts/88/summary")) {
                return errEnvelope("RESULTS_NOT_RELEASED", "Assessment results have not been released yet", 403);
            }
            return null;
        });

        renderStudentRoute("/student/assessments", <Route path="/student/assessments" element={<StudentAssessmentsPage />} />);
        await waitFor(() => expect(screen.getByText("Algebra Quiz 1")).toBeInTheDocument());

        renderStudentRoute("/student/assessments/19", <Route path="/student/assessments/:assignmentId" element={<StudentAssessmentDetailPage />} />);
        await waitFor(() => expect(screen.getByText(/Answer carefully/i)).toBeInTheDocument());

        renderStudentRoute("/student/attempts/88", <Route path="/student/attempts/:attemptId" element={<StudentAttemptPage />} />);
        await waitFor(() => expect(screen.getByText("What is 2 + 2?")).toBeInTheDocument());
        fireEvent.click(screen.getByLabelText("4"));
        fireEvent.click(screen.getByRole("button", { name: /Save Answer/i }));
        await waitFor(() => expect(savedResponseCalled).toBe(true));

        fireEvent.click(screen.getByRole("button", { name: /Review & Submit/i }));
        fireEvent.click(screen.getByRole("button", { name: /Submit Attempt/i }));
        await waitFor(() => expect(submitCalled).toBe(true));
        await waitFor(() => expect(screen.getByText(/Submitted — Results Pending Release/i)).toBeInTheDocument());
    });

    it("Timetable and Live Classroom handle section schedule, waiting room join, and post-session summary", async () => {
        mockBaseStudentEndpoints((url, init) => {
            if (url.includes("/api/v1/student/timetable/week")) {
                return envelope({
                    fromDate: "2026-12-14", toDate: "2026-12-20", timezone: "Asia/Kolkata", accessStatus: "ACTIVE_ENROLLMENT",
                    section: { classId: "8", className: "Class 8", sectionId: "15", sectionName: "A", academicYearId: "1", academicYearName: "2026-2027" },
                    days: [{
                        date: "2026-12-14", dayOfWeek: 1, calendarEvents: [],
                        occurrences: [{
                            occurrenceId: "5_2026-12-14", scheduleId: "5", date: "2026-12-14", dayOfWeek: 1, periodNumber: 1,
                            startTime: "09:00", endTime: "09:45", startsAt: "2026-12-14T03:30:00.000Z", endsAt: "2026-12-14T04:15:00.000Z",
                            timezone: "Asia/Kolkata", classId: "8", className: "Class 8", sectionId: "15", sectionName: "A",
                            subjectId: "1", subjectName: "Mathematics", subjectCode: "MATH", teacherName: "Ms. Rao", room: "Room 109",
                            scheduleStatus: "ROOM_CHANGED", isActive: true, isSubstituted: false, exception: null,
                            lessonId: null, lessonVersionId: null, lessonStatus: null, liveSessionId: null, sessionStatus: null
                        }]
                    }],
                    calendarEvents: [], overlayStatus: "AVAILABLE"
                });
            }
            if (url.includes("/api/v1/student/live-classroom/sessions/55/join") && init?.method === "POST") {
                return envelope({ sessionId: "55", participantId: "12", participantStatus: "WAITING", connectionStatus: "CONNECTED", wsPath: "/ws/live-classroom?sessionId=55" });
            }
            if (url.includes("/api/v1/student/live-classroom/sessions")) {
                return envelope({
                    sessions: [{
                        sessionId: "55", publicId: "lc-55", sessionTitle: "Quadratic Equations Live", sessionStatus: "WAITING",
                        classId: "8", className: "Class 8", sectionId: "15", sectionName: "A", subjectId: "1", subjectName: "Mathematics"
                    }],
                    pagination: { page: 1, limit: 12, total: 1, totalPages: 1, hasNextPage: false, hasPreviousPage: false }
                });
            }
            return null;
        });

        renderStudentRoute("/student/timetable", <Route path="/student/timetable" element={<StudentTimetablePage />} />);
        await waitFor(() => expect(screen.getAllByText(/Mathematics/i).length).toBeGreaterThan(0));
        expect(screen.getAllByText(/ROOM CHANGED/i).length).toBeGreaterThan(0);

        renderStudentRoute("/student/live-classroom", <Route path="/student/live-classroom" element={<StudentLiveClassroomPage />} />);
        await waitFor(() => expect(screen.getByText("Quadratic Equations Live")).toBeInTheDocument());
        fireEvent.click(screen.getByRole("button", { name: /Join Session/i }));
        await waitFor(() => expect(screen.getByText(/Waiting Room — Unavailable/i)).toBeInTheDocument());
    });

    it("My Progress, Notifications failure preservation, and Profile updates behave accurately", async () => {
        let profilePatched = false;
        mockBaseStudentEndpoints((url, init) => {
            if (url.includes("/api/v1/student/progress/overview")) {
                return envelope({
                    window: { from: "2026-11-15", to: "2026-12-14", timezone: "Asia/Kolkata" },
                    accessStatus: "ACTIVE_ENROLLMENT", activeEnrollment: null, overallMasteryStatus: "Not assessed",
                    metrics: {
                        releasedAssessmentAverage: { value: null, numerator: 0, denominator: 0, sampleSize: 0, sufficiencyStatus: "NOT_ASSESSED", sourceAvailability: "AVAILABLE", formulaKey: "RELEASED_ASSESSMENT_AVERAGE" },
                        assessmentCompletionRate: { value: 100, numerator: 1, denominator: 1, sampleSize: 1, sufficiencyStatus: "AVAILABLE", sourceAvailability: "AVAILABLE", formulaKey: "ASSESSMENT_COMPLETION_RATE" },
                        lessonCompletionRate: { value: 50, numerator: 1, denominator: 2, sampleSize: 2, sufficiencyStatus: "AVAILABLE", sourceAvailability: "AVAILABLE", formulaKey: "LESSON_COMPLETION_RATE" },
                        classroomParticipationRate: { value: null, numerator: 0, denominator: 0, sampleSize: 0, sufficiencyStatus: "NOT_ASSESSED", sourceAvailability: "AVAILABLE", formulaKey: "CLASSROOM_PARTICIPATION_RATE" },
                        officialAttendanceRate: { value: null, numerator: null, denominator: null, sampleSize: 0, sufficiencyStatus: "UNAVAILABLE", sourceAvailability: "UNAVAILABLE", reason: "OFFICIAL_ATTENDANCE_OUT_OF_SCOPE", formulaKey: "OFFICIAL_ATTENDANCE_RATE" }
                    },
                    lessonCounts: { totalAccessible: 2, completed: 1, inProgress: 1, notStarted: 0 },
                    topicMastery: [], recentAssessments: [], recentLessons: []
                });
            }
            if (url.includes("/api/v1/student/progress/subjects")) {
                return envelope({ window: { from: "2026-11-15", to: "2026-12-14", timezone: "Asia/Kolkata" }, accessStatus: "ACTIVE_ENROLLMENT", subjects: [] });
            }
            if (url.includes("/api/v1/student/notifications/99/read") && init?.method === "POST") {
                return errEnvelope("SERVER_ERROR", "Temporary DB error", 500);
            }
            if (url.includes("/api/v1/student/notifications")) {
                return envelope({
                    items: [{
                        id: "99", category: "ASSESSMENT", priority: "HIGH", title: "Quiz Released",
                        body: "Check your score", isRead: false, sourceType: "ASSESSMENT_ATTEMPT", sourceId: "88",
                        actionPath: "/student/attempts/88?mode=summary", createdAt: "2026-12-14T07:00:00.000Z"
                    }],
                    unreadCount: 1,
                    pagination: { page: 1, limit: 15, total: 1, totalPages: 1, hasNextPage: false, hasPreviousPage: false }
                });
            }
            if (url.includes("/api/v1/student/profile") && init?.method === "PATCH") {
                profilePatched = true;
                return envelope({
                    identity: { userId: "42", name: "Aarav Sharma", email: "aarav@school.example", role: "STUDENT", admissionNumber: "ADM-42", lastLoginAt: null },
                    school: { schoolId: "1", schoolCode: "PILOT-001", schoolName: "Pilot School", timezone: "Asia/Kolkata" },
                    accessStatus: "ACTIVE_ENROLLMENT", activeEnrollment: null, previousEnrollments: [],
                    profile: { preferredName: "Aarav S.", bio: "Algebra fan", avatar: null, version: 2, updatedAt: "2026-12-14T08:10:00.000Z" }
                });
            }
            if (url.includes("/api/v1/student/account/security-summary")) {
                return envelope({ passwordUpdatedAt: null, activeSessionsCount: 1, lastLoginAt: null });
            }
            if (url.includes("/api/v1/student/account/sessions")) {
                return envelope({ sessions: [] });
            }
            return null;
        });

        renderStudentRoute("/student/progress", <Route path="/student/progress" element={<StudentProgressPage />} />);
        await waitFor(() => expect(screen.getByText(/Official Attendance — Unavailable/i)).toBeInTheDocument());
        expect(screen.getAllByText(/Not assessed/i).length).toBeGreaterThan(0);

        renderStudentRoute("/student/notifications", <Route path="/student/notifications" element={<StudentNotificationsPage />} />);
        await waitFor(() => expect(screen.getByText("Quiz Released")).toBeInTheDocument());
        fireEvent.click(screen.getByRole("button", { name: /Mark as Read/i }));
        await waitFor(() => expect(screen.getByText(/Temporary DB error/i)).toBeInTheDocument());
        // Must remain unread when backend call fails
        expect(screen.getByRole("button", { name: /Mark as Read/i })).toBeInTheDocument();

        renderStudentRoute("/student/profile", <Route path="/student/profile" element={<StudentProfilePage />} />);
        await waitFor(() => expect(screen.getByText("ADM-42")).toBeInTheDocument());
        fireEvent.change(screen.getByLabelText(/Preferred Name/i), { target: { value: "Aarav S." } });
        fireEvent.click(screen.getByRole("button", { name: /Save Profile/i }));
        await waitFor(() => expect(profilePatched).toBe(true));
    });
});
