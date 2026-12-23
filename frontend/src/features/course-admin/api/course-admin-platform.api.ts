import { apiRequest, loadStoredSession, resolveApiUrl } from "../../../shared/api/client";

export interface PlatformOverview {
    academicYears: number;
    classes: number;
    sections: number;
    subjects: number;
    chapters: number;
    topics: number;
    resourcesTotal: number;
    resourcesProcessing: number;
    resourcesReviewRequired: number;
    resourcesPublished: number;
    resourcesFailed: number;
    assignedTeachers: number;
    liveSessionsTotal: number;
    subjectsAwaitingCurriculum: Array<{ id: string; name: string; code: string }>;
}

export interface AcademicYearItem {
    id: string;
    name: string;
    startDate: string;
    endDate: string;
    isCurrent: boolean;
}

export interface ClassWithSections {
    id: string;
    name: string;
    displayOrder: number;
    sections: Array<{
        id: string;
        classId: string;
        academicYearId: string;
        academicYearName: string;
        name: string;
        activeStudents: number;
    }>;
}

export interface ClassSubjectMapping {
    id: string;
    academicYearId: string;
    academicYearName: string;
    classId: string;
    className: string;
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    isActive: boolean;
}

export interface SourceResourceItem {
    id: string;
    publicId: string;
    academicYearId: string | null;
    classId: string | null;
    className: string | null;
    subjectId: string;
    subjectName: string;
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
    metadata: Record<string, unknown>;
    errorMessage: string | null;
    chunkCount?: number;
    createdByName: string;
    createdAt: string;
    updatedAt: string;
    downloadUrl: string | null;
    versions?: Array<{ id: string; versionNumber: number; originalFilename: string | null; byteSize: number | null; processingStatus: string; changeSummary: string | null; createdAt: string }>;
    chunks?: Array<{ id: string; chunkIndex: number; sourceLocator: string; heading: string | null; contentText: string; structuredJson: Record<string, unknown> | null; tokenEstimate: number }>;
}

export interface ProcessingJobItem {
    id: string;
    publicId: string;
    resourceId: string;
    resourceTitle: string;
    sourceMethod: string;
    jobType: string;
    status: "QUEUED" | "PROCESSING" | "COMPLETED" | "FAILED";
    attemptCount: number;
    maxAttempts: number;
    errorMessage: string | null;
    metadata: Record<string, unknown> | null;
    resourceProcessingStatus: string;
    approvalStatus: string;
    createdAt: string;
    completedAt: string | null;
}

export interface UrlPreviewResult {
    sourceUrl: string;
    pageTitle: string;
    contentType: string;
    byteSize: number;
    sections: Array<{ sourceLocator: string; heading: string; contentText: string }>;
}

export interface CurriculumVersionItem {
    id: string;
    versionNumber: number;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
    summary: string | null;
    className: string;
    subjectName: string;
    academicYearName: string;
    publishedAt: string | null;
    createdByName: string;
}

export interface AdminLiveClassItem {
    id: string;
    sessionTitle: string;
    sessionStatus: string;
    scheduledStartAt: string | null;
    actualStartedAt: string | null;
    teacherName: string;
    subjectName: string;
    className: string;
    sectionName: string;
    studentParticipants: number;
    recordingsCount: number;
}

const BASE = "/api/v1/course-admin";

export async function uploadCurriculumBinary(file: File, meta: {
    subjectId: string;
    academicYearId?: string;
    classId?: string;
    chapterId?: string;
    topicId?: string;
    title: string;
    description?: string;
    replaceResourceId?: string;
    changeSummary?: string;
    inline?: boolean;
    autoPublish?: boolean;
}) {
    const token = loadStoredSession()?.accessToken;
    const headers: Record<string, string> = {
        "Content-Type": file.type || "application/octet-stream",
        "x-subject-id": meta.subjectId,
        "x-filename": encodeURIComponent(file.name),
        "x-resource-title": meta.title
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (meta.academicYearId) headers["x-academic-year-id"] = meta.academicYearId;
    if (meta.classId) headers["x-class-id"] = meta.classId;
    if (meta.chapterId) headers["x-chapter-id"] = meta.chapterId;
    if (meta.topicId) headers["x-topic-id"] = meta.topicId;
    if (meta.description) headers["x-resource-description"] = meta.description;
    if (meta.replaceResourceId) headers["x-replace-resource-id"] = meta.replaceResourceId;
    if (meta.changeSummary) headers["x-change-summary"] = meta.changeSummary;
    if (meta.autoPublish) headers["x-auto-publish"] = "true";

    const url = resolveApiUrl(`${BASE}/content-ingestion/upload`, meta.inline ? { inline: "true" } : undefined);
    const res = await fetch(url, { method: "POST", headers, body: file });
    const json = await res.json();
    if (!res.ok || json.success === false) {
        throw new Error(json?.error?.message || `Upload failed (${res.status})`);
    }
    return json.data as { resource: SourceResourceItem; jobId: string; versionNumber: number };
}

export const courseAdminPlatformApi = {
    getPlatformOverview: () => apiRequest<PlatformOverview>(`${BASE}/platform-overview`),

    listAcademicYears: () => apiRequest<{ items: AcademicYearItem[] }>(`${BASE}/academic/years`),
    createAcademicYear: (body: { name: string; startDate: string; endDate: string; isCurrent: boolean }) =>
        apiRequest<AcademicYearItem>(`${BASE}/academic/years`, { method: "POST", body }),
    activateAcademicYear: (yearId: string) =>
        apiRequest(`${BASE}/academic/years/${yearId}/activate`, { method: "POST", body: {} }),

    listClasses: () => apiRequest<{ items: ClassWithSections[] }>(`${BASE}/academic/classes`),
    createClass: (body: { name: string; displayOrder: number }) =>
        apiRequest(`${BASE}/academic/classes`, { method: "POST", body }),
    createSection: (body: { classId: string; academicYearId: string; name: string }) =>
        apiRequest(`${BASE}/academic/sections`, { method: "POST", body }),

    listClassSubjectMappings: () => apiRequest<{ items: ClassSubjectMapping[] }>(`${BASE}/academic/class-subject-mappings`),
    createClassSubjectMapping: (body: { academicYearId: string; classId: string; subjectId: string }) =>
        apiRequest(`${BASE}/academic/class-subject-mappings`, { method: "POST", body }),
    deleteClassSubjectMapping: (id: string) =>
        apiRequest(`${BASE}/academic/class-subject-mappings/${id}`, { method: "DELETE" }),

    listCurriculumVersions: (query?: { subjectId?: string; classId?: string }) =>
        apiRequest<{ items: CurriculumVersionItem[] }>(`${BASE}/curriculum/versions`, { query }),
    publishCurriculumVersion: (body: { academicYearId: string; classId: string; subjectId: string; summary?: string }) =>
        apiRequest(`${BASE}/curriculum/versions/publish`, { method: "POST", body }),

    bulkAssignTeacher: (body: { teacherId: string; courseId: string; sectionIds: string[]; startDate?: string | null; endDate?: string | null }) =>
        apiRequest<{ created: Array<{ id: string; sectionId: string }>; skipped: Array<{ sectionId: string; reason: string }> }>(`${BASE}/teacher-assignments/bulk`, { method: "POST", body }),

    listContentLibrary: (query?: { subjectId?: string; classId?: string; sourceMethod?: string; processingStatus?: string; approvalStatus?: string; search?: string; sort?: string; page?: number; limit?: number }) =>
        apiRequest<{ items: SourceResourceItem[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>(`${BASE}/content-library`, { query }),
    getContentResource: (id: string) => apiRequest<SourceResourceItem>(`${BASE}/content-library/${id}`),
    transitionResource: (id: string, action: "approve" | "publish" | "reject" | "archive") =>
        apiRequest<SourceResourceItem>(`${BASE}/content-library/${id}/${action}`, { method: "POST", body: {} }),

    createManualContent: (body: { subjectId: string; academicYearId?: string | null; classId?: string | null; chapterId?: string | null; topicId?: string | null; title: string; description?: string | null; contentText: string; formulas?: string[]; autoPublish?: boolean }) =>
        apiRequest<SourceResourceItem>(`${BASE}/content-ingestion/manual`, { method: "POST", body }),
    previewUrl: (url: string) => apiRequest<UrlPreviewResult>(`${BASE}/content-ingestion/url/preview`, { method: "POST", body: { url } }),
    importUrl: (body: { subjectId: string; academicYearId?: string | null; classId?: string | null; chapterId?: string | null; topicId?: string | null; sourceUrl: string; title: string; description?: string | null; selectedSections: Array<{ sourceLocator?: string; heading?: string; contentText: string }> }) =>
        apiRequest<SourceResourceItem>(`${BASE}/content-ingestion/url/import`, { method: "POST", body }),

    listProcessingQueue: (status = "ALL") => apiRequest<{ items: ProcessingJobItem[] }>(`${BASE}/processing-queue`, { query: { status } }),
    retryProcessingJob: (jobId: string) => apiRequest(`${BASE}/processing-queue/${jobId}/retry`, { method: "POST", body: {} }),

    listLiveClasses: () => apiRequest<{ items: AdminLiveClassItem[] }>(`${BASE}/live-classes`)
};
