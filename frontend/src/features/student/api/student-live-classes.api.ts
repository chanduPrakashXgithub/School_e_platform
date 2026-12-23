import { apiRequest } from "../../../shared/api/client";
import type {
    LiveClassroomSnapshot,
    PaginationMeta,
    StudentLiveSessionItem
} from "../../../shared/types/api";
import type { MediaTokenPayload, RecordingItem } from "../../live-classroom/api/live-classroom.api";

export interface StudentLiveQuestionRow {
    questionId?: string;
    id?: string;
    studentName?: string;
    questionText: string;
    questionStatus?: string;
    status?: string;
    answerText?: string | null;
    createdAt?: string;
}

export interface StudentLiveChatRow {
    messageId?: string;
    id?: string;
    senderName?: string;
    senderRole?: string;
    messageText: string;
    messageType: string;
    createdAt?: string;
}

export interface StudentLiveActivityRow {
    activityId?: string;
    id?: string;
    activityType: string;
    activityStatus?: string;
    status?: string;
    activityConfig?: { prompt?: string; question?: string; options?: string[] };
}

export const studentLiveClassesApi = {
    listSessions(query?: {
        status?: "CREATED" | "WAITING" | "LIVE" | "RECONNECTING" | "COMPLETED" | "CANCELLED" | "ALL";
        page?: number;
        limit?: number;
    }): Promise<{ sessions: StudentLiveSessionItem[]; pagination: PaginationMeta }> {
        return apiRequest("/api/v1/student/live-classroom/sessions", { query });
    },

    listAllRecordings(): Promise<{ items: Array<{ id: string; sessionId: string; title: string; sessionTitle: string; subjectName: string; teacherName: string; externalUrl?: string | null; durationSeconds?: number | null; createdAt: string }> }> {
        return apiRequest("/api/v1/student/live-classroom/recordings");
    },

    joinSession(sessionId: string): Promise<{
        sessionId: string;
        participantId: string;
        participantStatus: string;
        connectionStatus: string;
        wsPath: string;
        mediaToken?: MediaTokenPayload;
    }> {
        return apiRequest(`/api/v1/student/live-classroom/sessions/${sessionId}/join`, {
            method: "POST",
            body: {}
        });
    },

    getSessionSummary(sessionId: string): Promise<{
        session: StudentLiveSessionItem;
        participantCount: number;
        questionCount: number;
        activityCount: number;
        officialAttendanceStatus: "UNAVAILABLE";
    }> {
        return apiRequest(`/api/v1/student/live-classroom/sessions/${sessionId}/summary`);
    },

    getSnapshot(sessionId: string): Promise<LiveClassroomSnapshot> {
        return apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/snapshot`);
    },

    async reconnectSession(sessionId: string, lastAppliedSequence = 0): Promise<LiveClassroomSnapshot | null> {
        const res = await apiRequest<{ syncMode: string; snapshot?: LiveClassroomSnapshot } | LiveClassroomSnapshot>(
            `/api/v1/live-classroom/sessions/${sessionId}/reconnect`,
            { method: "POST", body: { lastAppliedSequence } }
        );
        if ("snapshot" in res && res.snapshot) return res.snapshot;
        if ("session" in res) return res as LiveClassroomSnapshot;
        return null;
    },

    leaveSession(sessionId: string): Promise<{ sessionId: string; participantStatus: string }> {
        return apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/leave`, {
            method: "POST",
            body: {}
        });
    },

    async listActivities(sessionId: string): Promise<{ activities: StudentLiveActivityRow[] }> {
        const res = await apiRequest<StudentLiveActivityRow[] | { activities?: StudentLiveActivityRow[] }>(`/api/v1/live-classroom/sessions/${sessionId}/activities`);
        return { activities: Array.isArray(res) ? res : res.activities ?? [] };
    },

    submitActivityResponse(
        sessionId: string,
        activityId: string,
        responsePayload: Record<string, unknown>
    ): Promise<{ responseId: string; duplicate?: boolean; submittedAt?: string }> {
        return apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/activities/${activityId}/responses`, {
            method: "POST",
            body: { responsePayload }
        });
    },

    async listQuestions(sessionId: string): Promise<{ questions: StudentLiveQuestionRow[] }> {
        const res = await apiRequest<StudentLiveQuestionRow[] | { questions?: StudentLiveQuestionRow[] }>(`/api/v1/live-classroom/sessions/${sessionId}/questions`);
        return { questions: Array.isArray(res) ? res : res.questions ?? [] };
    },

    submitQuestion(sessionId: string, questionText: string): Promise<{ questionId: string; questionStatus: string }> {
        return apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/questions`, {
            method: "POST",
            body: { questionText }
        });
    },

    listMessages(sessionId: string, limit = 50): Promise<{ messages: StudentLiveChatRow[] }> {
        return apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/messages`, { query: { limit } });
    },

    sendMessage(sessionId: string, messageText: string): Promise<{ messageId: string }> {
        return apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/messages`, {
            method: "POST",
            body: { messageText }
        });
    },

    updateMediaState(sessionId: string, body: { isMicMuted?: boolean; isCameraOff?: boolean }) {
        return apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/media-state`, { method: "POST", body });
    },

    setHandState(sessionId: string, raised: boolean) {
        return apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/hand`, { method: "POST", body: { raised } });
    },

    listSessionRecordings(sessionId: string) {
        return apiRequest<{ items: RecordingItem[] }>(`/api/v1/live-classroom/sessions/${sessionId}/recordings`);
    },

    async listSessionParticipants(sessionId: string) {
        const res = await apiRequest<Array<{ userId: string; name?: string; participantRole?: string; isMicMuted?: boolean | number; isCameraOff?: boolean | number; isHandRaised?: boolean | number }> | { items?: Array<{ userId: string; name?: string; participantRole?: string; isMicMuted?: boolean | number; isCameraOff?: boolean | number; isHandRaised?: boolean | number }> }>(`/api/v1/live-classroom/sessions/${sessionId}/participants`);
        return Array.isArray(res) ? res : res.items ?? [];
    }
};
