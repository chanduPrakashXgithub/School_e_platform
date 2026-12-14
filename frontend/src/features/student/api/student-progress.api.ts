import { apiRequest } from "../../../shared/api/client";
import type {
    StudentMetricEnvelope,
    StudentProgressOverviewResponse,
    StudentSubjectProgressItem
} from "../../../shared/types/api";

export const studentProgressApi = {
    getOverview(query?: { from?: string; to?: string; subjectId?: string }): Promise<StudentProgressOverviewResponse> {
        return apiRequest("/api/v1/student/progress/overview", { query });
    },

    getSubjects(query?: { from?: string; to?: string }): Promise<{
        window: { from: string; to: string; timezone: string };
        accessStatus: "ACTIVE_ENROLLMENT" | "NO_ACTIVE_ENROLLMENT";
        subjects: StudentSubjectProgressItem[];
    }> {
        return apiRequest("/api/v1/student/progress/subjects", { query });
    },

    getTopicProgress(topicId: string, query?: { from?: string; to?: string }): Promise<{
        window: { from: string; to: string; timezone: string };
        topic: {
            topicId: string;
            topicTitle: string;
            chapterTitle: string;
            unitTitle: string;
            subjectId: string;
            subjectName: string;
        };
        masteryStatus: string;
        assessmentEvidence: StudentMetricEnvelope;
        lessons: Array<{
            lessonId: string;
            title: string;
            progressState: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
            completionPercentage: number;
        }>;
        objectives: Array<{ objectiveId: string; code: string | null; text: string; bloomLevel: string | null }>;
    }> {
        return apiRequest(`/api/v1/student/progress/topics/${topicId}`, { query });
    }
};
