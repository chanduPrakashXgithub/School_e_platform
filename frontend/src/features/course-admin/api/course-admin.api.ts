import { apiRequest } from "../../../shared/api/client";

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

export interface CourseAdminProfile {
    userId: string;
    schoolId: string;
    name: string;
    email: string;
    role: string;
    schoolName: string;
    schoolCode: string;
    schoolTimezone: string;
    jobTitle: string;
    department: string | null;
    bio: string | null;
    isSchoolWide: boolean;
    version: number;
    lastLoginAt?: string | null;
    scopes?: Array<{
        subjectId: string;
        canPublish: boolean;
        canAssignTeachers: boolean;
        canManageEnrollments: boolean;
    }>;
}

export interface CourseItem {
    id: string;
    name: string;
    code: string;
    description: string | null;
    category: string | null;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
    visibility: "PRIVATE" | "SCHOOL" | "ALL_CLASSES";
    unitCount?: number;
    chapterCount?: number;
    lessonCount?: number;
    publishedLessonCount?: number;
    publishedLessons?: number;
    resourceCount?: number;
    teacherCount?: number;
    createdAt?: string;
    updatedAt?: string;
}

export interface CurriculumObjective {
    id: string;
    topicId: string;
    code: string | null;
    objectiveText: string;
    bloomLevel: string | null;
    displayOrder: number;
}

export interface CurriculumTopic {
    id: string;
    chapterId: string;
    title: string;
    description: string | null;
    displayOrder: number;
    estimatedMinutes: number;
    isActive: boolean;
    objectives: CurriculumObjective[];
}

export interface CurriculumChapter {
    id: string;
    unitId: string;
    subjectId: string;
    classId: string;
    title: string;
    displayOrder: number;
    isActive: boolean;
    topics: CurriculumTopic[];
}

export interface CurriculumUnit {
    id: string;
    subjectId: string;
    classId: string;
    className: string;
    title: string;
    code: string | null;
    displayOrder: number;
    isActive: boolean;
    chapters: CurriculumChapter[];
}

export interface CourseLessonItem {
    id: string;
    publicId: string;
    title: string;
    description: string | null;
    status: "ACTIVE" | "ARCHIVED";
    courseId: string;
    courseName: string;
    courseCode: string;
    classId: string;
    className: string;
    primaryTopicId: string | null;
    topicTitle: string | null;
    currentDraftVersionId: string | null;
    currentPublishedVersionId: string | null;
    isPublished: boolean;
    createdByName?: string;
    studentCompletions?: number;
    updatedAt?: string;
    stages?: Array<{
        id: string;
        stageType: string;
        title: string;
        description: string | null;
        sortOrder: number;
        estimatedDurationMinutes: number;
        blocks: Array<{
            id: string;
            blockType: string;
            title: string;
            visibility: string;
            durationMinutes: number;
            contentData: { text?: string; url?: string | null } | null;
        }>;
    }>;
}

export interface CourseResourceItem {
    id: string;
    courseId: string;
    courseName: string;
    courseCode: string;
    topicTitle: string | null;
    ownershipType: string;
    visibility: string;
    resourceType: string;
    title: string;
    description: string | null;
    language: string;
    difficultyLevel: string | null;
    licenseInfo: string | null;
    approvalStatus: string;
    createdByName: string;
    updatedAt: string;
}

export interface ResourceReviewItem {
    id: string;
    contentItemId: string;
    resourceTitle: string;
    resourceType: string;
    courseId: string;
    courseName: string;
    submittedByUserId: string;
    submittedByName: string;
    reviewerName: string | null;
    reviewStatus: "PENDING_REVIEW" | "APPROVED" | "REJECTED";
    feedback: string | null;
    createdAt: string;
    reviewedAt: string | null;
}

export interface TeacherCourseAssignment {
    id: string;
    teacherId: string;
    teacherName: string;
    teacherEmail: string;
    courseId: string;
    courseName: string;
    courseCode: string;
    sectionId: string;
    sectionName: string;
    className: string;
    academicYearId: string;
    academicYearName: string;
    isActive: boolean;
    startDate: string | null;
    endDate: string | null;
}

export interface EnrollmentItem {
    id: string;
    studentId: string;
    studentName: string;
    studentEmail: string;
    admissionNumber: string | null;
    sectionId: string;
    sectionName: string;
    classId: string;
    className: string;
    academicYearId: string;
    academicYearName: string;
    rollNumber: string | null;
    status: "ACTIVE" | "TRANSFERRED" | "GRADUATED" | "WITHDRAWN" | "INACTIVE";
    enrolledAt: string;
    completedLessons: number;
}

export interface CourseAnnouncementItem {
    id: string;
    title: string;
    body: string;
    audienceScope: string;
    sectionId: string | null;
    sectionName: string | null;
    className: string | null;
    priority: string;
    status: string;
    authorName: string;
    publishedAt: string | null;
    createdAt: string;
}

export interface AuditLogItem {
    id: string;
    action: string;
    entityType: string;
    entityId: string | null;
    actorName: string | null;
    occurredAt: string;
    details?: Record<string, unknown> | null;
}

export interface ReferenceData {
    classes: Array<{ id: string; name: string; displayOrder: number }>;
    sections: Array<{ id: string; name: string; classId: string; className: string; academicYearId: string; academicYearName: string }>;
    academicYears: Array<{ id: string; name: string; startDate: string; endDate: string; isCurrent: boolean }>;
    teachers: Array<{ id: string; name: string; email: string }>;
    students: Array<{ id: string; name: string; email: string; admissionNumber: string | null }>;
}

export interface DashboardData {
    profile: {
        name: string;
        jobTitle: string;
        department: string | null;
        schoolName: string;
        isSchoolWide: boolean;
        assignedCourseCount: number;
    };
    summary: {
        coursesTotal: number;
        coursesPublished: number;
        coursesDraft: number;
        coursesArchived: number;
        lessonsTotal: number;
        lessonsPublished: number;
        lessonsDraft: number;
        pendingReviews: number;
        approvedReviews: number;
        rejectedReviews: number;
        assignedTeachers: number;
        activeEnrollments: number;
        lessonCompletionRate: number;
    };
    courses: CourseItem[];
    recentActivity: AuditLogItem[];
}

export interface AnalyticsData {
    summary: {
        totalCourses: number;
        totalLessons: number;
        publishedLessons: number;
        completedActivities: number;
        overallCompletionRate: number;
    };
    courses: Array<{
        id: string;
        name: string;
        code: string;
        category: string | null;
        status: string;
        unitCount: number;
        topicCount: number;
        totalLessons: number;
        publishedLessons: number;
        resourceCount: number;
        teacherCount: number;
        totalProgressRecords: number;
        completedProgressRecords: number;
        completionRate: number;
    }>;
}

const BASE = "/api/v1/course-admin";

export const courseAdminApi = {
    getDashboard: () => apiRequest<DashboardData>(`${BASE}/dashboard`),
    getReferenceData: () => apiRequest<ReferenceData>(`${BASE}/reference-data`),
    getAnalytics: (query?: { courseId?: string; classId?: string }) => apiRequest<AnalyticsData>(`${BASE}/analytics`, { query }),
    listAuditLogs: (query?: { entityType?: string; page?: number; limit?: number }) =>
        apiRequest<{ items: AuditLogItem[]; pagination: PaginationMeta }>(`${BASE}/audit-logs`, { query }),

    listCourses: (query?: { search?: string; status?: string; category?: string; page?: number; limit?: number }) =>
        apiRequest<{ items: CourseItem[]; pagination: PaginationMeta }>(`${BASE}/courses`, { query }),
    getCourseDetail: (courseId: string) =>
        apiRequest<{ course: CourseItem; curriculum: CurriculumUnit[]; teacherAssignments: TeacherCourseAssignment[]; lessons: CourseLessonItem[] }>(`${BASE}/courses/${courseId}`),
    createCourse: (body: { name: string; code: string; description?: string | null; category?: string | null; status: "DRAFT" | "PUBLISHED"; visibility: "PRIVATE" | "SCHOOL" | "ALL_CLASSES" }) =>
        apiRequest<CourseItem>(`${BASE}/courses`, { method: "POST", body }),
    updateCourse: (courseId: string, body: { name?: string; code?: string; description?: string | null; category?: string | null; visibility?: "PRIVATE" | "SCHOOL" | "ALL_CLASSES" }) =>
        apiRequest<CourseItem>(`${BASE}/courses/${courseId}`, { method: "PATCH", body }),
    publishCourse: (courseId: string) => apiRequest<CourseItem>(`${BASE}/courses/${courseId}/publish`, { method: "POST", body: {} }),
    unpublishCourse: (courseId: string) => apiRequest<CourseItem>(`${BASE}/courses/${courseId}/unpublish`, { method: "POST", body: {} }),
    archiveCourse: (courseId: string) => apiRequest<CourseItem>(`${BASE}/courses/${courseId}/archive`, { method: "POST", body: {} }),

    getCurriculum: (courseId: string, classId?: string) =>
        apiRequest<{ course: CourseItem; units: CurriculumUnit[] }>(`${BASE}/courses/${courseId}/curriculum`, { query: { classId } }),
    createUnit: (courseId: string, body: { classId: string; title: string; code?: string | null; displayOrder?: number }) =>
        apiRequest(`${BASE}/courses/${courseId}/units`, { method: "POST", body }),
    deleteUnit: (unitId: string) => apiRequest(`${BASE}/units/${unitId}`, { method: "DELETE" }),
    createChapter: (unitId: string, body: { title: string; displayOrder?: number }) =>
        apiRequest(`${BASE}/units/${unitId}/chapters`, { method: "POST", body }),
    deleteChapter: (chapterId: string) => apiRequest(`${BASE}/chapters/${chapterId}`, { method: "DELETE" }),
    createTopic: (chapterId: string, body: { title: string; description?: string | null; displayOrder?: number; estimatedMinutes?: number }) =>
        apiRequest(`${BASE}/chapters/${chapterId}/topics`, { method: "POST", body }),
    deleteTopic: (topicId: string) => apiRequest(`${BASE}/topics/${topicId}`, { method: "DELETE" }),
    createObjective: (topicId: string, body: { code?: string | null; objectiveText: string; bloomLevel?: string | null }) =>
        apiRequest(`${BASE}/topics/${topicId}/objectives`, { method: "POST", body }),
    deleteObjective: (objectiveId: string) => apiRequest(`${BASE}/objectives/${objectiveId}`, { method: "DELETE" }),

    listLessons: (query?: { courseId?: string; classId?: string; status?: string; search?: string; page?: number; limit?: number }) =>
        apiRequest<{ items: CourseLessonItem[]; pagination: PaginationMeta }>(`${BASE}/lessons`, { query }),
    getLessonDetail: (lessonId: string) => apiRequest<CourseLessonItem>(`${BASE}/lessons/${lessonId}`),
    createLesson: (body: { courseId: string; classId: string; primaryTopicId?: string | null; title: string; description?: string | null; durationMinutes?: number; initialStageTitle?: string }) =>
        apiRequest<CourseLessonItem>(`${BASE}/lessons`, { method: "POST", body }),
    updateLesson: (lessonId: string, body: { title?: string; description?: string | null; durationMinutes?: number }) =>
        apiRequest<CourseLessonItem>(`${BASE}/lessons/${lessonId}`, { method: "PATCH", body }),
    addLessonStage: (lessonId: string, body: { stageType?: string; title: string; description?: string | null; estimatedDurationMinutes?: number }) =>
        apiRequest<CourseLessonItem>(`${BASE}/lessons/${lessonId}/stages`, { method: "POST", body }),
    addLessonBlock: (lessonId: string, stageId: string, body: { blockType: string; title: string; visibility?: string; durationMinutes?: number; bodyText?: string; externalUrl?: string }) =>
        apiRequest<CourseLessonItem>(`${BASE}/lessons/${lessonId}/stages/${stageId}/blocks`, { method: "POST", body }),
    publishLesson: (lessonId: string) => apiRequest<CourseLessonItem>(`${BASE}/lessons/${lessonId}/publish`, { method: "POST", body: {} }),
    archiveLesson: (lessonId: string) => apiRequest(`${BASE}/lessons/${lessonId}/archive`, { method: "POST", body: {} }),

    listResources: (query?: { courseId?: string; approvalStatus?: string; resourceType?: string; search?: string; page?: number; limit?: number }) =>
        apiRequest<{ items: CourseResourceItem[]; pagination: PaginationMeta }>(`${BASE}/resources`, { query }),
    createResource: (body: { courseId: string; resourceType: string; title: string; description?: string | null; visibility?: string; ownershipType?: string; externalUrl?: string | null; difficultyLevel?: string | null; approvalStatus?: "DRAFT" | "APPROVED" }) =>
        apiRequest<CourseResourceItem>(`${BASE}/resources`, { method: "POST", body }),
    updateResource: (id: string, body: { title?: string; description?: string | null; approvalStatus?: string; visibility?: string }) =>
        apiRequest<CourseResourceItem>(`${BASE}/resources/${id}`, { method: "PATCH", body }),
    archiveResource: (id: string) => apiRequest(`${BASE}/resources/${id}/archive`, { method: "POST", body: {} }),
    listResourceReviews: (query?: { status?: string; page?: number; limit?: number }) =>
        apiRequest<{ items: ResourceReviewItem[]; pagination: PaginationMeta }>(`${BASE}/resource-reviews`, { query }),
    approveReview: (reviewRequestId: string, feedback?: string) =>
        apiRequest(`${BASE}/resource-reviews/${reviewRequestId}/approve`, { method: "POST", body: feedback ? { feedback } : {} }),
    rejectReview: (reviewRequestId: string, feedback?: string) =>
        apiRequest(`${BASE}/resource-reviews/${reviewRequestId}/reject`, { method: "POST", body: feedback ? { feedback } : {} }),

    listTeacherAssignments: (query?: { courseId?: string; teacherId?: string; sectionId?: string; activeOnly?: string; page?: number; limit?: number }) =>
        apiRequest<{ items: TeacherCourseAssignment[]; pagination: PaginationMeta }>(`${BASE}/teacher-assignments`, { query }),
    createTeacherAssignment: (body: { teacherId: string; courseId: string; sectionId: string; startDate?: string | null; endDate?: string | null }) =>
        apiRequest(`${BASE}/teacher-assignments`, { method: "POST", body }),
    updateTeacherAssignment: (assignmentId: string, body: { isActive?: boolean; startDate?: string | null; endDate?: string | null }) =>
        apiRequest(`${BASE}/teacher-assignments/${assignmentId}`, { method: "PATCH", body }),
    deleteTeacherAssignment: (assignmentId: string) =>
        apiRequest(`${BASE}/teacher-assignments/${assignmentId}`, { method: "DELETE" }),

    listEnrollments: (query?: { sectionId?: string; classId?: string; status?: string; search?: string; page?: number; limit?: number }) =>
        apiRequest<{ items: EnrollmentItem[]; pagination: PaginationMeta }>(`${BASE}/enrollments`, { query }),
    createEnrollment: (body: { studentId: string; sectionId: string; rollNumber?: string | null }) =>
        apiRequest(`${BASE}/enrollments`, { method: "POST", body }),
    updateEnrollment: (enrollmentId: string, body: { sectionId?: string; rollNumber?: string | null; status?: string }) =>
        apiRequest(`${BASE}/enrollments/${enrollmentId}`, { method: "PATCH", body }),

    listAnnouncements: (query?: { status?: string; page?: number; limit?: number }) =>
        apiRequest<{ items: CourseAnnouncementItem[]; pagination: PaginationMeta }>(`${BASE}/announcements`, { query }),
    createAnnouncement: (body: { title: string; body: string; audienceScope: string; sectionId?: string | null; priority: string; publishNow: boolean }) =>
        apiRequest(`${BASE}/announcements`, { method: "POST", body }),
    archiveAnnouncement: (announcementId: string) =>
        apiRequest(`${BASE}/announcements/${announcementId}/archive`, { method: "POST", body: {} }),

    getProfile: () => apiRequest<CourseAdminProfile>(`${BASE}/profile`),
    updateProfile: (body: { name?: string; jobTitle?: string | null; department?: string | null; bio?: string | null; expectedVersion?: number }) =>
        apiRequest<CourseAdminProfile>(`${BASE}/profile`, { method: "PATCH", body }),
    listSessions: () => apiRequest<{ sessions: Array<{ id: string; userAgent: string | null; ipAddress: string | null; createdAt: string; lastSeenAt: string | null; expiresAt: string }> }>(`${BASE}/account/sessions`),
    changePassword: (body: { currentPassword: string; newPassword: string }) =>
        apiRequest(`${BASE}/account/security/change-password`, { method: "POST", body })
};
