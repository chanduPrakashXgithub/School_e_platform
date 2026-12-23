import { apiRequest } from "../../../shared/api/client";
import type {
    LiveClassroomProviderInfo,
    LiveClassroomSession,
    LiveClassroomSnapshot,
    LiveClassroomStudioSection,
    PaginationMeta
} from "../../../shared/types/api";

export interface StudioLaunchLesson {
    lessonId: string;
    title: string;
    classId: string;
    className: string;
    subjectId: string;
    subjectName: string;
    currentPublishedVersionId: string | null;
    sectionCount: number;
    updatedAt: string;
}

export interface AttendanceReport {
    session: LiveClassroomSession;
    summary: {
        totalEnrolled: number;
        totalJoined: number;
        presentCount: number;
        partialCount: number;
        absentCount: number;
    };
    roster: Array<{
        userId: string;
        name: string;
        email: string;
        joined: boolean;
        participantStatus: string;
        firstJoinedAt: string | null;
        lastLeftAt: string | null;
        rejoinCount: number;
        totalDurationSeconds: number;
        attendanceStatus: "PRESENT" | "PARTIAL" | "ABSENT" | "EXCUSED";
    }>;
    events: Array<{
        id: string;
        userId: string;
        eventType: string;
        occurredAt: string;
        metadata: Record<string, unknown> | null;
    }>;
}

export interface RecordingItem {
    id: string;
    publicId?: string;
    sessionId: string;
    title: string;
    status: "RECORDING" | "READY" | "ARCHIVED";
    visibility: "TEACHER_ONLY" | "SECTION_STUDENTS";
    externalUrl?: string | null;
    durationSeconds?: number | null;
    consentConfirmed?: boolean;
    errorMessage?: string | null;
    createdAt: string;
}

export interface MediaTokenPayload {
    provider: string;
    roomName: string;
    serverUrl: string | null;
    accessToken: string | null;
    expiresInSeconds: number;
    iceServers: RTCIceServer[];
    wsSignalingPath?: string;
}

export const liveClassroomApi = {
    getProviderConfig: () =>
        apiRequest<LiveClassroomProviderInfo>("/api/v1/live-classroom/provider-config"),

    getLaunchOptions: () =>
        apiRequest<{
            publishedLessons: Array<{ lessonId: string; title: string; currentPublishedVersionId: string | null }>;
            studioLessons?: StudioLaunchLesson[];
            videoProvider?: LiveClassroomProviderInfo;
        }>("/api/v1/teacher/live-classroom/launch-options"),

    listTeacherSessions: (query?: { status?: string; page?: number; limit?: number }) =>
        apiRequest<{ sessions: LiveClassroomSession[]; pagination: PaginationMeta }>("/api/v1/teacher/live-classroom/sessions", { query }),

    createSession: (body: {
        sectionId: string;
        subjectId: string;
        topicId?: string | null;
        lessonId?: string | null;
        lessonVersionId?: string | null;
        sessionTitle: string;
        description?: string | null;
        meetingInstructions?: string | null;
        waitingRoomEnabled?: boolean;
        scheduledStartAt?: string | null;
        expectedDurationMinutes?: number;
        recordingEnabled?: boolean;
        allowStudentMic?: boolean;
        allowStudentCamera?: boolean;
        allowStudentScreenShare?: boolean;
    }) =>
        apiRequest<LiveClassroomSession>("/api/v1/teacher/live-classroom/sessions", { method: "POST", body }),

    rescheduleSession: (sessionId: string, body: { scheduledStartAt: string; expectedDurationMinutes?: number }) =>
        apiRequest<LiveClassroomSession>(`/api/v1/live-classroom/sessions/${sessionId}/reschedule`, { method: "POST", body }),

    updateSession: (sessionId: string, body: Partial<{
        sessionTitle: string;
        description: string | null;
        meetingInstructions: string | null;
        waitingRoomEnabled: boolean;
        scheduledStartAt: string | null;
        expectedDurationMinutes: number;
    }>) =>
        apiRequest<LiveClassroomSession>(`/api/v1/live-classroom/sessions/${sessionId}`, { method: "PATCH", body }),

    transitionSession: (sessionId: string, action: "open" | "start" | "end" | "cancel", expectedRevision?: number) =>
        apiRequest<LiveClassroomSession>(`/api/v1/live-classroom/sessions/${sessionId}/${action}`, {
            method: "POST",
            body: expectedRevision !== undefined ? { expectedRevision } : {}
        }),

    joinSession: (sessionId: string) =>
        apiRequest<{ sessionId: string; participantId: string; participantStatus: string; connectionStatus: string; wsPath: string; mediaToken?: MediaTokenPayload }>(
            `/api/v1/live-classroom/sessions/${sessionId}/join`, { method: "POST", body: {} }
        ),

    issueMediaToken: (sessionId: string) =>
        apiRequest<MediaTokenPayload>(`/api/v1/live-classroom/sessions/${sessionId}/token`, { method: "POST", body: {} }),

    getSnapshot: (sessionId: string) =>
        apiRequest<LiveClassroomSnapshot>(`/api/v1/live-classroom/sessions/${sessionId}/snapshot`),

    setPresentationMode: (sessionId: string, body: { mode: "CAMERA" | "LESSON_STUDIO" | "SCREEN_SHARE" | "VIDEO"; activeSectionIndex?: number; zoomLevel?: number }) =>
        apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/presentation/mode`, { method: "POST", body }),

    attachStudioLesson: (sessionId: string, body: { lessonId: string; lessonVersionId?: string | null; startPresenting?: boolean }) =>
        apiRequest<{ sessionId: string; lessonId: string; lessonTitle: string; studioSections: LiveClassroomStudioSection[]; presentationMode?: string }>(
            `/api/v1/live-classroom/sessions/${sessionId}/presentation/attach-lesson`, { method: "POST", body }
        ),

    updateMediaState: (sessionId: string, body: { isMicMuted?: boolean; isCameraOff?: boolean }) =>
        apiRequest<{ userId: string; isMicMuted: boolean; isCameraOff: boolean }>(
            `/api/v1/live-classroom/sessions/${sessionId}/media-state`, { method: "POST", body }
        ),

    setHandState: (sessionId: string, raised: boolean, targetUserId?: string) =>
        apiRequest<{ userId: string; isHandRaised: boolean }>(
            `/api/v1/live-classroom/sessions/${sessionId}/hand`, { method: "POST", body: targetUserId ? { raised, targetUserId } : { raised } }
        ),

    muteParticipant: (sessionId: string, participantId: string, body: { canSpeak?: boolean; muteMic?: boolean }) =>
        apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/participants/${participantId}/mute`, { method: "POST", body }),

    admitParticipant: (sessionId: string, participantId: string) =>
        apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/participants/${participantId}/admit`, { method: "POST", body: {} }),

    removeParticipant: (sessionId: string, participantId: string, reason?: string) =>
        apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/participants/${participantId}/remove`, { method: "POST", body: reason ? { reason } : {} }),

    updatePermissions: (sessionId: string, body: { allowStudentMic?: boolean; allowStudentCamera?: boolean; allowStudentScreenShare?: boolean; recordingEnabled?: boolean }) =>
        apiRequest<LiveClassroomSession>(`/api/v1/live-classroom/sessions/${sessionId}/permissions`, { method: "PATCH", body }),

    getAttendanceReport: (sessionId: string) =>
        apiRequest<AttendanceReport>(`/api/v1/live-classroom/sessions/${sessionId}/attendance`),

    listRecordings: (sessionId: string) =>
        apiRequest<{ provider: LiveClassroomProviderInfo; items: RecordingItem[] }>(`/api/v1/live-classroom/sessions/${sessionId}/recordings`),

    startRecording: (sessionId: string, consentConfirmed: boolean, title?: string) =>
        apiRequest<{ recordingId: string; status: string }>(`/api/v1/live-classroom/sessions/${sessionId}/recordings/start`, {
            method: "POST",
            body: { consentConfirmed, ...(title ? { title } : {}) }
        }),

    stopRecording: (sessionId: string, recordingId: string) =>
        apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/recordings/${recordingId}/stop`, { method: "POST", body: {} }),

    publishRecording: (sessionId: string, recordingId: string) =>
        apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/recordings/${recordingId}/publish`, { method: "POST", body: {} })
};
