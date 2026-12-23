import { apiRequest, loadStoredSession, resolveApiUrl } from "../../../shared/api/client";

export interface TeacherCourseCard {
    courseKey: string;
    academicYearId: string;
    academicYearName: string;
    classId: string;
    className: string;
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    sections: Array<{ sectionId: string; sectionName: string }>;
    chapterCount: number;
    topicCount: number;
    approvedResourceCount: number;
    preparedLessonCount: number;
    publishedLessonCount: number;
    draftLessonCount: number;
}

export interface ApprovedTeacherResource {
    id: string;
    subjectId: string;
    subjectName: string;
    subjectCode?: string;
    classId: string | null;
    className: string | null;
    chapterId: string | null;
    chapterTitle: string | null;
    topicId: string | null;
    topicTitle: string | null;
    sourceMethod: "MANUAL" | "PDF" | "DOCUMENT" | "EXCEL" | "POWERPOINT" | "VIDEO" | "IMAGE" | "WEBSITE_URL";
    title: string;
    description: string | null;
    sourceUrl: string | null;
    originalFilename: string | null;
    mimeType: string | null;
    byteSize: number | null;
    currentVersion: number;
    processingStatus: string;
    approvalStatus: string;
    chunkCount: number;
    uploadedByName: string;
    publishedAt: string | null;
    updatedAt: string;
    privateNote: string | null;
    downloadUrl: string | null;
}

export interface ResourcePreviewPayload {
    resource: ApprovedTeacherResource & { metadata: Record<string, unknown> };
    versions: Array<{ id: string; versionNumber: number; originalFilename: string | null; processingStatus: string; changeSummary: string | null; createdAt: string }>;
    chunks: Array<{
        id: string;
        chunkIndex: number;
        sourceLocator: string;
        heading: string | null;
        contentText: string;
        structuredJson: { headers?: string[]; rows?: string[][]; sheetName?: string } | null;
        tokenEstimate: number;
    }>;
}

export interface WorkspaceLessonItem {
    id: string;
    title: string;
    description: string | null;
    classId: string;
    className: string;
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    primaryTopicId: string | null;
    topicTitle: string | null;
    teachingStyle: string | null;
    workflowStatus: string | null;
    autosaveRevision: number;
    lastAutosavedAt: string | null;
    isPublished: boolean;
    needsSourceReview: boolean;
    sectionCount: number;
    sourceCount: number;
    publishedSections: string | null;
    updatedAt: string;
}

export interface WorkspaceLessonSection {
    id?: string;
    sectionType: string;
    title: string;
    contentText: string;
    origin: "SOURCE_DERIVED" | "AI_GENERATED" | "TEACHER_AUTHORED";
    sourceResourceId?: string | null;
    sourceVersionNumber?: number | null;
    sourceLocator?: string | null;
}

export interface WorkspaceLessonDetail {
    lesson: {
        id: string;
        title: string;
        description: string | null;
        classId: string;
        className: string;
        subjectId: string;
        subjectName: string;
        subjectCode: string;
        primaryTopicId: string | null;
        topicTitle: string | null;
        teachingStyle: string;
        explanationDepth: "SIMPLE" | "STANDARD" | "DEEP";
        language: string;
        teachingTone: string;
        durationMinutes: number;
        workflowStatus: string;
        autosaveRevision: number;
        lastAutosavedAt: string | null;
        isPublished: boolean;
    };
    sections: WorkspaceLessonSection[];
    sources: Array<{ id: string; resourceId: string; resourceTitle: string; sourceMethod: string; currentVersion: number; sourceLocator: string | null; needsReview: boolean }>;
    publications: Array<{ sectionId: string; sectionName: string; status: string; publishedAt: string }>;
    eligibleSections: Array<{ sectionId: string; sectionName: string }>;
}

const BASE = "/api/v1/teacher/workspace";

export const teacherWorkspaceApi = {
    getMyCourses: () =>
        apiRequest<{
            courses: TeacherCourseCard[];
            summary: { totalCourses: number; totalSections: number; totalApprovedResources: number; totalPreparedLessons: number; totalPublishedLessons: number; totalDraftLessons: number; lessonsNeedingReview: number };
        }>(`${BASE}/my-courses`),

    getTeachingResources: (query?: { subjectId?: string; classId?: string; chapterId?: string; topicId?: string; sourceMethod?: string; search?: string; sort?: string }) =>
        apiRequest<{
            assignments: Array<{ subjectId: string; subjectName: string; subjectCode: string; sectionId: string; sectionName: string; classId: string; className: string; academicYearId: string; academicYearName: string }>;
            curriculumTree: Array<{ id: string; subjectId: string; classId: string; title: string; topics: Array<{ id: string; title: string; estimatedMinutes: number; objectives: Array<{ id: string; code: string | null; objectiveText: string }> }> }>;
            pendingApprovalCount?: number;
            resources: ApprovedTeacherResource[];
        }>(`${BASE}/teaching-resources`, { query }),

    getResourcePreview: (resourceId: string) =>
        apiRequest<ResourcePreviewPayload>(`${BASE}/teaching-resources/${resourceId}/preview`),

    saveResourceNote: (resourceId: string, noteText: string) =>
        apiRequest(`${BASE}/teaching-resources/${resourceId}/note`, { method: "PUT", body: { noteText } }),

    listLessons: (query?: { subjectId?: string; classId?: string; status?: string; search?: string }) =>
        apiRequest<{ items: WorkspaceLessonItem[] }>(`${BASE}/lessons`, { query }),

    createLesson: (body: { subjectId: string; classId: string; topicId?: string | null; title: string; description?: string | null; teachingStyle?: string; explanationDepth?: "SIMPLE" | "STANDARD" | "DEEP"; language?: string; teachingTone?: string; durationMinutes?: number; sourceResourceIds?: string[] }) =>
        apiRequest<{ id: string }>(`${BASE}/lessons`, { method: "POST", body }),

    getLessonDetail: (lessonId: string) =>
        apiRequest<WorkspaceLessonDetail>(`${BASE}/lessons/${lessonId}`),

    autosaveLesson: (lessonId: string, body: { title?: string; description?: string | null; teachingStyle?: string; explanationDepth?: "SIMPLE" | "STANDARD" | "DEEP"; language?: string; teachingTone?: string; durationMinutes?: number; sections?: WorkspaceLessonSection[] }) =>
        apiRequest<{ lessonId: string; autosaveRevision: number; savedAt: string }>(`${BASE}/lessons/${lessonId}/autosave`, { method: "PUT", body }),

    publishToSections: (lessonId: string, sectionIds: string[]) =>
        apiRequest<{ lessonId: string; publishedVersionId: string; versionNumber: number; publishedSectionIds: string[] }>(`${BASE}/lessons/${lessonId}/publish-sections`, { method: "POST", body: { sectionIds } }),

    acknowledgeSourceUpdate: (lessonId: string) =>
        apiRequest(`${BASE}/lessons/${lessonId}/acknowledge-source-update`, { method: "POST", body: {} }),

    async exportLesson(lessonId: string, format: "pdf" | "pptx"): Promise<void> {
        const token = loadStoredSession()?.accessToken;
        const url = resolveApiUrl(`${BASE}/lessons/${lessonId}/export?format=${format}`);
        const res = await fetch(url, {
            method: "GET",
            headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        if (!res.ok) {
            throw new Error(`Failed to export lesson as ${format.toUpperCase()} (${res.status})`);
        }
        const blob = await res.blob();
        const disp = res.headers.get("Content-Disposition") || "";
        const match = disp.match(/filename="([^"]+)"/i);
        const filename = match?.[1] || `lesson-${lessonId}.${format}`;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    },

    getAiStatus: () =>
        apiRequest<{
            provider: string;
            configured: boolean;
            hasApiKey: boolean;
            model: string | null;
            hourlyLimit: number;
            hourlyUsed: number;
            hourlyRemaining: number;
            teachingStyles: string[];
            sectionActions: string[];
        }>(`${BASE}/ai/status`),

    getAiUsage: () =>
        apiRequest<{
            status: { configured: boolean; model: string | null; hourlyLimit: number; hourlyUsed: number; hourlyRemaining: number };
            summary: { totalRequests: number; successfulRequests: number; failedRequests: number; totalInputTokens: number; totalOutputTokens: number; totalTokens: number; estimatedCostUsd: number };
        }>(`${BASE}/ai/usage`),

    generateLessonWithGemini: (lessonId: string, body: {
        lessonTitle?: string;
        chapterTitle?: string;
        topicTitle?: string;
        learningObjectives?: string;
        knowledgeLevel?: string;
        durationMinutes?: number;
        explanationDepth?: "SIMPLE" | "STANDARD" | "DEEP";
        teachingStyle?: string;
        difficulty?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
        language?: string;
        additionalInstructions?: string;
        sourceResourceIds?: string[];
        replaceExistingAiSections?: boolean;
    }) =>
        apiRequest<{
            lessonId: string;
            generatedTitle: string;
            summaryLine: string;
            unverifiedGeneral: boolean;
            insufficientSource: boolean;
            missingInfoNotes: string[];
            addedSectionCount: number;
            model: string;
            usage: { inputTokens: number; outputTokens: number; totalTokens: number };
            isPublished: boolean;
            sections: WorkspaceLessonSection[];
        }>(`${BASE}/lessons/${lessonId}/ai/generate`, { method: "POST", body, timeoutMs: 90_000 }),

    runSectionAiAction: (lessonId: string, body: {
        action: string;
        sectionId?: string | null;
        sectionType?: string;
        title?: string;
        contentText?: string;
        teachingStyle?: string;
        language?: string;
        customInstructions?: string;
        sourceResourceIds?: string[];
    }) =>
        apiRequest<{
            lessonId: string;
            action: string;
            section: WorkspaceLessonSection;
            unverifiedGeneral: boolean;
            insufficientSource: boolean;
            note: string;
            model: string;
            usage: { inputTokens: number; outputTokens: number; totalTokens: number };
        }>(`${BASE}/lessons/${lessonId}/ai/section-action`, { method: "POST", body, timeoutMs: 60_000 })
};
