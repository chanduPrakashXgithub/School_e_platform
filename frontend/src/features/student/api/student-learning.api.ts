import { apiRequest } from "../../../shared/api/client";
import type {
    PaginationMeta,
    StudentAccessStatus,
    StudentChapterItem,
    StudentLessonDetailResponse,
    StudentLessonSummaryItem,
    StudentResumeLessonItem,
    StudentSubjectSummary,
    StudentTopicItem
} from "../../../shared/types/api";

export type StudentLearningScope = "CURRENT" | "REVISION" | "UNLOCKED" | "ALL";

export const studentLearningApi = {
    listSubjects(learningScope: "CURRENT" | "REVISION" | "ALL" = "CURRENT"): Promise<{
        accessStatus: StudentAccessStatus;
        subjects: StudentSubjectSummary[];
    }> {
        return apiRequest("/api/v1/student/learning/subjects", { query: { learningScope } });
    },

    listSubjectChapters(subjectId: string, learningScope: "CURRENT" | "REVISION" | "ALL" = "CURRENT"): Promise<{
        accessStatus: StudentAccessStatus;
        subject: { subjectId: string; name: string; code: string };
        chapters: StudentChapterItem[];
    }> {
        return apiRequest(`/api/v1/student/learning/subjects/${subjectId}/chapters`, { query: { learningScope } });
    },

    listSubjectTopics(subjectId: string, learningScope: "CURRENT" | "REVISION" | "ALL" = "CURRENT"): Promise<{
        accessStatus: StudentAccessStatus;
        subject: { subjectId: string; name: string; code: string };
        chapters: StudentChapterItem[];
        topics: StudentTopicItem[];
    }> {
        return apiRequest(`/api/v1/student/learning/subjects/${subjectId}/topics`, { query: { learningScope } });
    },

    listLessons(query?: {
        subjectId?: string;
        topicId?: string;
        learningScope?: StudentLearningScope;
        status?: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "ALL";
        search?: string;
        page?: number;
        limit?: number;
    }): Promise<{
        accessStatus: StudentAccessStatus;
        lessons: StudentLessonSummaryItem[];
        pagination: PaginationMeta;
    }> {
        return apiRequest("/api/v1/student/learning/lessons", { query });
    },

    getLessonDetail(lessonId: string): Promise<StudentLessonDetailResponse> {
        return apiRequest(`/api/v1/student/learning/lessons/${lessonId}`);
    },

    recordProgress(
        lessonId: string,
        body: {
            publishedVersionId: string;
            stageId?: string;
            blockId?: string;
            position?: { slideNumber?: number; playbackMs?: number; scrollRatio?: number };
            eventType: "STARTED" | "PROGRESS" | "STAGE_COMPLETED" | "COMPLETED";
            clientEventId: string;
        }
    ): Promise<{
        progressId: string;
        lessonId: string;
        publishedVersionId: string;
        progressState: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
        completionPercentage: number;
        completedStageIds: string[];
        lastStageId: string | null;
        lastBlockId: string | null;
        lastPosition: { slideNumber?: number; playbackMs?: number; scrollRatio?: number } | null;
        startedAt: string | null;
        lastActivityAt: string | null;
        completedAt: string | null;
        idempotentReplay: boolean;
    }> {
        return apiRequest(`/api/v1/student/learning/lessons/${lessonId}/progress`, {
            method: "POST",
            body
        });
    },

    getResumeItem(): Promise<{ item: StudentResumeLessonItem | null }> {
        return apiRequest("/api/v1/student/learning/resume");
    },

    aiAssist(
        lessonId: string,
        body: { action: "EXPLAIN_SIMPLER" | "SUMMARIZE" | "PRACTICE_QUESTIONS"; question?: string }
    ): Promise<{
        title: string;
        explanation: string;
        keyPoints: string[];
        practiceQuestions: Array<{ question: string; hint: string }>;
        model: string;
    }> {
        return apiRequest(`/api/v1/student/learning/lessons/${lessonId}/ai-assist`, {
            method: "POST",
            body,
            timeoutMs: 60_000
        });
    }
};
