import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LiveClassroomPage } from "../features/live-classroom/LiveClassroomPage";
import { StudentLiveClassroomPage } from "../features/student/live-classes/StudentLiveClassroomPage";

vi.mock("../features/auth/authContextDef", () => ({
    useAuth: () => ({
        user: { id: "10", name: "Test User", role: "TEACHER", schoolId: "1", email: "t@test.example" },
        session: { accessToken: "tok" },
        logout: vi.fn()
    })
}));

vi.mock("../features/preferences/preferencesContextDef", () => ({
    usePreferences: () => ({
        schoolTimezone: "Asia/Kolkata",
        formatDate: (v: string) => v?.slice(0, 10) || "",
        formatTime: () => "10:00 AM"
    })
}));

vi.mock("../shared/api/client", async () => {
    const actual = await vi.importActual<typeof import("../shared/api/client")>("../shared/api/client");
    return {
        ...actual,
        loadStoredSession: () => null,
        apiRequest: vi.fn(async (path: string) => {
            if (path.includes("/provider-config")) {
                return { provider: "WEBRTC_MESH", supportsScreenShare: true, supportsRecording: false, recordingReason: "Not configured", maxRecommendedParticipants: 12, scaleNotice: null, livekitUrl: null, jitsiDomain: null, hasTurnServer: false, iceServers: [] };
            }
            if (path.includes("/launch-options")) {
                return { publishedLessons: [], studioLessons: [{ lessonId: "99", title: "Algebra Visual Deck", classId: "1", className: "Class 8", subjectId: "1", subjectName: "Math", currentPublishedVersionId: null, sectionCount: 2, updatedAt: new Date().toISOString() }] };
            }
            if (path.includes("/teaching-context")) {
                return { sections: [{ sectionId: "1", className: "Class 8", sectionName: "A" }], subjects: [{ subjectId: "1", subjectName: "Math" }] };
            }
            if (path.includes("/join")) return { sessionId: "55", participantId: "1", participantStatus: "JOINED", connectionStatus: "CONNECTED", wsPath: "/ws/live-classroom?sessionId=55" };
            if (path.includes("/recordings")) return { items: [] };
            if (path.includes("/snapshot")) {
                return {
                    session: {
                        sessionId: "55", publicId: "pub-55", sessionTitle: "Algebra Live Class", sessionStatus: "LIVE",
                        classId: "1", className: "Class 8", sectionId: "1", sectionName: "A", subjectId: "1", subjectName: "Math",
                        teacherId: "10", teacherName: "Mr. Rao", lessonId: "99", lessonTitle: "Algebra Visual Deck",
                        lessonVersionId: null, lessonScheduleId: null, waitingRoomEnabled: false, controlRevision: 1,
                        timezone: "Asia/Kolkata", scheduledStartAt: null, actualStartedAt: new Date().toISOString(), actualEndedAt: null
                    },
                    presentationState: {
                        presentationStatus: "PLAYING", presentationMode: "LESSON_STUDIO", activeSectionIndex: 0, zoomLevel: 100,
                        currentStageId: null, currentBlockId: null, currentSlideId: null, activeActivityInstanceId: null,
                        playbackPositionMs: 0, stateRevision: 1, lastSequenceNumber: 1
                    },
                    lesson: null,
                    studioSections: [{ id: "1", sectionType: "INTRODUCTION", title: "Welcome Slide", contentText: "Hello class!", origin: "TEACHER_AUTHORED" }]
                };
            }
            if (path.includes("/participants")) return [];
            if (path.includes("/questions")) return [];
            if (path.includes("/messages")) return { messages: [] };
            if (path.includes("/activities")) return [];
            if (path.includes("/attendance")) return { session: {}, summary: { totalEnrolled: 1, totalJoined: 1, presentCount: 1, partialCount: 0, absentCount: 0 }, roster: [], events: [] };
            if (path.includes("/teacher/live-classroom/sessions")) {
                return {
                    sessions: [{
                        sessionId: "55", publicId: "pub-55", sessionTitle: "Algebra Live Class", sessionStatus: "LIVE",
                        classId: "1", className: "Class 8", sectionId: "1", sectionName: "A", subjectId: "1", subjectName: "Math",
                        teacherId: "10", lessonId: null, lessonVersionId: null, lessonScheduleId: null, waitingRoomEnabled: false,
                        controlRevision: 1, timezone: "Asia/Kolkata", scheduledStartAt: null, actualStartedAt: new Date().toISOString(), actualEndedAt: null
                    }],
                    pagination: { page: 1, limit: 20, total: 1, totalPages: 1, hasNextPage: false, hasPreviousPage: false }
                };
            }
            if (path.includes("/student/live-classroom/sessions")) {
                return {
                    sessions: [{
                        sessionId: "55", sessionTitle: "Algebra Live Class", sessionStatus: "LIVE",
                        classId: "1", className: "Class 8", sectionId: "1", sectionName: "A", subjectId: "1", subjectName: "Math", teacherName: "Mr. Rao"
                    }],
                    pagination: { page: 1, limit: 16, total: 1, totalPages: 1, hasNextPage: false, hasPreviousPage: false }
                };
            }
            return {};
        })
    };
});

describe("Live Classroom v2 Frontend Integration", () => {
    beforeEach(() => vi.clearAllMocks());

    it("Teacher LiveClassroomPage renders provider badge, enters live room, and shows Teaching Studio presentation + controls", async () => {
        render(<MemoryRouter initialEntries={["/teacher/live-classroom"]}><LiveClassroomPage /></MemoryRouter>);
        await waitFor(() => expect(screen.getByText("Algebra Live Class")).toBeInTheDocument());
        expect(screen.getByText(/Provider: WEBRTC_MESH/i)).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: /Enter Classroom/i }));
        await waitFor(() => expect(screen.getByText("Welcome Slide")).toBeInTheDocument());
        expect(screen.getByRole("button", { name: /Share Screen/i })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /End Class/i })).toBeInTheDocument();
    });

    it("StudentLiveClassroomPage joins session, sees synced Teaching Studio slide, Raise Hand, and NO End Class button", async () => {
        render(<MemoryRouter initialEntries={["/student/live-classroom"]}><StudentLiveClassroomPage /></MemoryRouter>);
        await waitFor(() => expect(screen.getByText("Algebra Live Class")).toBeInTheDocument());

        fireEvent.click(screen.getByRole("button", { name: /Join Session/i }));
        await waitFor(() => expect(screen.getByText("Welcome Slide")).toBeInTheDocument());
        expect(screen.getByRole("button", { name: /Raise Hand/i })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /End Class/i })).not.toBeInTheDocument();
    });
});
