import { apiRequest } from "../../../shared/api/client";
import type {
    LiveClassroomSnapshot,
    PaginationMeta,
    StudentLiveSessionItem
} from "../../../shared/types/api";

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
    activityConfig?: { prompt?: string; options?: string[] };
}

export const studentLiveClassesApi = {
    listSessions(query?: {
        status?: "CREATED" | "WAITING" | "LIVE" | "RECONNECTING" | "COMPLETED" | "CANCELLED" | "ALL";
        page?: number;
        limit?: number;
    }): Promise<{ sessions: StudentLiveSessionItem[]; pagination: PaginationMeta }> {
        return apiRequest("/api/v1/student/live-classroom/sessions", { query });
    },

    joinSession(sessionId: string): Promise<{
        sessionId: string;
        participantId: string;
        participantStatus: string;
        connectionStatus: string;
        wsPath: string;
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

    reconnectSession(sessionId: string, lastEventSequence?: number): Promise<LiveClassroomSnapshot> {
        return apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/reconnect`, {
            method: "POST",
            body: lastEventSequence !== undefined ? { lastEventSequence } : {}
        });
    },

    leaveSession(sessionId: string): Promise<{ sessionId: string; participantStatus: string }> {
        return apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/leave`, {
            method: "POST",
            body: {}
        });
    },

    listActivities(sessionId: string): Promise<{ activities: StudentLiveActivityRow[] }> {
        return apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/activities`);
    },

    submitActivityResponse(
        sessionId: string,
        activityId: string,
        responseData: unknown
    ): Promise<{ responseId: string; responseStatus: string }> {
        return apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/activities/${activityId}/responses`, {
            method: "POST",
            body: { responseData }
        });
    },

    listQuestions(sessionId: string): Promise<{ questions: StudentLiveQuestionRow[] }> {
        return apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/questions`);
    },

    submitQuestion(sessionId: string, questionText: string): Promise<{ questionId: string; status: string }> {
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
    }
};
