import { apiRequest } from "../../../shared/api/client";
import type {
    PaginationMeta,
    StudentAssessmentListItem,
    StudentAssignmentDetailResponse,
    StudentAttemptDetailResponse
} from "../../../shared/types/api";

export const studentAssessmentsApi = {
    listAssessments(query?: {
        status?: "SCHEDULED" | "ACTIVE" | "CLOSED" | "ALL";
        subjectId?: string;
        page?: number;
        limit?: number;
    }): Promise<{ items: StudentAssessmentListItem[]; pagination: PaginationMeta }> {
        return apiRequest("/api/v1/student/assessments", { query });
    },

    getAssignmentDetails(assignmentId: string): Promise<StudentAssignmentDetailResponse> {
        return apiRequest(`/api/v1/student/assessments/${assignmentId}`);
    },

    startAttempt(assignmentId: string): Promise<StudentAttemptDetailResponse> {
        return apiRequest(`/api/v1/student/assessments/${assignmentId}/attempts`, {
            method: "POST",
            body: {}
        });
    },

    resumeAttempt(attemptId: string): Promise<StudentAttemptDetailResponse> {
        return apiRequest(`/api/v1/student/attempts/${attemptId}/resume`);
    },

    saveResponse(
        attemptId: string,
        body: { questionVersionId: string; responseData: unknown; expectedRevision?: number }
    ): Promise<{ responseId: string; questionVersionId: string; responseRevision: number; answerStatus: string }> {
        return apiRequest(`/api/v1/student/attempts/${attemptId}/responses`, {
            method: "PUT",
            body
        });
    },

    submitAttempt(
        attemptId: string,
        body?: { responses?: Array<{ questionVersionId: string; responseData: unknown }> },
        idempotencyKey?: string
    ): Promise<StudentAttemptDetailResponse> {
        return apiRequest(`/api/v1/student/attempts/${attemptId}/submit`, {
            method: "POST",
            body: body ?? {},
            idempotencyKey
        });
    },

    getAttemptSummary(attemptId: string): Promise<StudentAttemptDetailResponse> {
        return apiRequest(`/api/v1/student/attempts/${attemptId}/summary`);
    }
};
