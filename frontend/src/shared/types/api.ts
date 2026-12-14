export interface ApiMeta {
    requestId?: string;
    [key: string]: unknown;
}

export interface ApiErrorBody {
    code: string;
    message: string;
    details: unknown;
}

export interface ApiEnvelope<T> {
    success: boolean;
    data: T;
    meta: ApiMeta;
    error: ApiErrorBody | null;
}

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

export type SourceAvailability = "SUCCESS" | "PARTIAL" | "UNAVAILABLE" | "AVAILABLE";

export interface AuthUser {
    id: string;
    schoolId: string;
    schoolCode?: string;
    name: string;
    email: string;
    role: string;
    teacherId?: string;
}

export interface LoginPayload {
    schoolCode: string;
    email: string;
    password: string;
}

export interface LoginResponse {
    accessToken: string;
    tokenType: string;
    expiresIn: string;
    user: AuthUser;
}

/* Dashboard */
export type DashboardWidgetKey =
    | "SUMMARY"
    | "TODAY_CLASSES"
    | "UPCOMING_CLASSES"
    | "PENDING_WORK"
    | "ALERTS"
    | "QUICK_ACTIONS";

export interface DashboardPreferences {
    layoutMode: "STANDARD" | "COMPACT";
    visibleWidgets: DashboardWidgetKey[];
    defaultUpcomingDays: number;
    compactMode: boolean;
}

export interface DashboardSummary {
    todayClasses: number | null;
    completedClasses: number | null;
    upcomingClasses: number | null;
    pendingTasks: number | null;
    unreadNotifications: number | null;
    draftLessons: number | null;
    pendingGrading: number | null;
}

export interface DashboardScheduleItem {
    scheduleId: string;
    subject: string | null;
    class: string | null;
    section: string | null;
    room: string | null;
    startsAt: string | null;
    endsAt: string | null;
    timezone: string;
    scheduleStatus: string;
    sessionStatus: string | null;
    lessonId: string | null;
    lessonStatus: string | null;
}

export interface DashboardTaskItem {
    publicId: string;
    title: string;
    category: "LESSON_PREPARATION" | "ASSESSMENT_GRADING";
    sourceModule: "TEACHING_STUDIO" | "ASSESSMENT";
    dueAt: string | null;
    priority: "HIGH" | "MEDIUM" | "LOW";
    status: "OPEN" | "IN_PROGRESS" | "OVERDUE";
    actionPath: string;
}

export interface DashboardAlertItem {
    id: string;
    title: string;
    category: string;
    priority: string;
    isRead: boolean;
    createdAt: string | null;
    actionPath: string | null;
}

export interface DashboardQuickAction {
    key: string;
    label: string;
    actionPath: string;
    enabled: boolean;
}

export interface DashboardSources {
    timetable: SourceAvailability;
    teachingStudio: SourceAvailability;
    assessment: SourceAvailability;
    notifications: SourceAvailability;
}

export interface DashboardFullData {
    teacher: { id: string; name: string; email: string };
    schoolTimezone: string;
    academicYear: { id: string; name: string } | null;
    summary: DashboardSummary;
    todayClasses: DashboardScheduleItem[];
    upcomingClasses: DashboardScheduleItem[];
    tasks: DashboardTaskItem[];
    notifications: DashboardAlertItem[];
    quickActions: DashboardQuickAction[];
    preferences: DashboardPreferences;
    generatedAt: string;
    sources: DashboardSources;
}

export interface DashboardSummaryData {
    teacher: { id: string; name: string; email: string };
    schoolTimezone: string;
    academicYear: { id: string; name: string } | null;
    date: string;
    summary: DashboardSummary;
    generatedAt: string;
    sources: DashboardSources;
}

/* My Classes & Students */
export interface AssignedClassItem {
    classId: string;
    className: string;
    displayOrder: number;
    assignedSectionsCount: number;
    academicYear: { id: string; name: string };
}

export interface ClassOverviewData {
    classId: string;
    className: string;
    displayOrder: number;
    academicYear: { id: string; name: string } | null;
    assignedSections: Array<{
        sectionId: string;
        sectionName: string;
        enrolledStudentsCount: number;
    }>;
    totalAssignedStudents: number;
    assignedSubjects: Array<{
        subjectId: string;
        subjectName: string;
        subjectCode: string;
    }>;
}

export interface StudentRosterItem {
    studentId: string;
    admissionNumber: string | null;
    rollNumber: string | null;
    name: string;
    gender: string | null;
    enrollmentStatus: string;
    enrolledAt: string | null;
    sectionId?: string;
    sectionName?: string;
    classId?: string;
    className?: string;
    academicYearId?: string;
}

export interface StudentProfileData {
    studentId: string;
    name: string;
    admissionNumber: string | null;
    rollNumber: string | null;
    gender: string | null;
    dateOfBirth: string | null;
    bloodGroup: string | null;
    currentClass: {
        classId: string;
        className: string;
        sectionId: string;
        sectionName: string;
        academicYearId: string;
        academicYearName: string;
    };
    guardian: {
        name: string | null;
        relationship: string | null;
        phone: string | null;
        email: string | null;
    };
    emergencyContact: string | null;
    enrollmentStatus: string;
}

export interface StudentAcademicSummaryData {
    studentId: string;
    attendanceSummary: null;
    recentAssessments: Array<{
        assignmentId?: string;
        title?: string;
        subjectName?: string;
        marksAwarded?: number | null;
        totalMarks?: number | null;
        percentage?: number | null;
        gradeLabel?: string | null;
        resultStatus?: string;
        submittedAt?: string | null;
    }>;
    conceptMastery: Array<{
        topicId: string;
        topicTitle: string;
        percentage: number | null;
        status: string;
    }>;
    overallGrade: {
        averagePercentage: number;
        evaluatedCount: number;
        latestGradeLabel: string | null;
        masteryStatus: string | null;
    } | null;
    sourceStatus: {
        assessment: string;
        attendance: string;
        mastery: string;
    };
}

/* Timetable & Calendar */
export interface TimetableOccurrence {
    scheduleId: string;
    occurrenceId?: string;
    date: string;
    startsAt: string;
    endsAt: string;
    classId: string;
    class?: string;
    className?: string;
    sectionId: string;
    section?: string;
    sectionName?: string;
    subjectId: string;
    subject?: string;
    subjectName?: string;
    subjectCode?: string;
    room?: string | null;
    roomName?: string | null;
    scheduleStatus: string;
    isActive: boolean;
    exceptionType?: string | null;
    holidayEventTitle?: string | null;
    lessonId?: string | null;
    lessonTitle?: string | null;
    lessonStatus?: string | null;
    liveSessionId?: string | null;
    sessionId?: string | null;
    sessionStatus?: string | null;
}

export interface CalendarEventItem {
    eventId: string;
    academicYearId?: string;
    title: string;
    description: string | null;
    eventType: "HOLIDAY" | "EXAM" | "EVENT" | "CLOSURE";
    startDate: string;
    endDate: string;
    scope: string;
    classId: string | null;
    sectionId: string | null;
}

export interface TimetableFilterMeta {
    sections: Array<{
        sectionId: string;
        sectionName: string;
        classId: string;
        className: string;
        academicYearId: string;
        academicYearName: string;
    }>;
    subjects: Array<{
        subjectId: string;
        subjectName: string;
        subjectCode: string;
    }>;
    eventTypes: string[];
}

/* Teaching Studio */
export interface StudioContextData {
    sections: TimetableFilterMeta["sections"];
    subjects: Array<TimetableFilterMeta["subjects"][number] & { sectionId: string }>;
    academicYears: Array<{ id: string; name: string; isCurrent: number | boolean }>;
}

export interface StudioLessonSummary {
    lessonId: string;
    publicId: string;
    title: string;
    description: string | null;
    status: string;
    classId: string;
    className: string;
    subjectId: string;
    subjectName: string;
    primaryTopicId: string | null;
    currentDraftVersionId: string | null;
    currentPublishedVersionId: string | null;
    draftRevision: number | null;
    publishedVersionNumber: number | null;
    updatedAt: string | null;
}

export interface StudioDraftStage {
    id: string;
    stageKey?: string;
    title: string;
    stageType?: string;
    sortOrder: number;
    blocks: Array<{
        id: string;
        blockType: string;
        title?: string | null;
        visibility?: string;
        sortOrder: number;
        contentData?: Record<string, unknown>;
    }>;
}

export interface StudioLessonDetail {
    lessonId: string;
    publicId: string;
    title: string;
    description: string | null;
    status: string;
    classId: string;
    className: string;
    subjectId: string;
    subjectName: string;
    academicYearId: string;
    academicYearName: string;
    primaryTopicId: string | null;
    currentDraftVersionId: string | null;
    currentPublishedVersionId: string | null;
    draft: {
        id: string;
        revisionNumber: number;
        durationMinutes: number;
        titleSnapshot?: string;
        stages: StudioDraftStage[];
        objectives?: Array<{ id: string; text: string }>;
    } | null;
    published: {
        id: string;
        versionNumber: number;
        stages: StudioDraftStage[];
    } | null;
    versions: Array<{
        versionId: string;
        versionNumber: number;
        revisionNumber: number;
        versionStatus: string;
        publishedAt?: string | null;
    }>;
}

/* Live Classroom */
export interface LiveClassroomSession {
    sessionId: string;
    publicId: string;
    sessionTitle: string;
    sessionStatus: "CREATED" | "WAITING" | "LIVE" | "RECONNECTING" | "COMPLETED" | "CANCELLED";
    classId: string;
    className: string | null;
    sectionId: string;
    sectionName: string | null;
    subjectId: string;
    subjectName: string | null;
    teacherId: string;
    lessonId: string | null;
    lessonVersionId: string | null;
    lessonScheduleId: string | null;
    waitingRoomEnabled: boolean;
    controlRevision: number;
    timezone: string;
    scheduledStartAt: string | null;
    actualStartedAt: string | null;
    actualEndedAt: string | null;
}

export interface LiveClassroomSnapshot {
    session: LiveClassroomSession;
    presentationState: {
        presentationStatus: string;
        currentStageId: string | null;
        currentBlockId: string | null;
        currentSlideId: string | null;
        activeActivityInstanceId: string | null;
        playbackPositionMs: number;
        stateRevision: number;
        lastSequenceNumber: number;
    };
    lesson: {
        stages: StudioDraftStage[];
    } | null;
}

/* Assessments */
export interface AssessmentListItem {
    id: string;
    publicId: string;
    status: string;
    assessmentType: string;
    title: string;
    classId: string;
    className: string;
    subjectId: string;
    subjectName: string;
    currentDraftVersionId: string | null;
    currentPublishedVersionId: string | null;
    totalMarks: number;
    versionStatus?: string;
    updatedAt?: string;
}

export interface AssessmentAssignmentItem {
    id: string;
    assessmentId: string;
    assessmentTitle: string;
    assessmentType: string;
    classId: string;
    className: string;
    sectionId: string;
    sectionName: string;
    subjectId: string;
    subjectName: string;
    assignmentStatus: "SCHEDULED" | "ACTIVE" | "CLOSED" | "CANCELLED";
    availableFrom: string;
    availableUntil: string;
    attemptLimit: number;
    resultReleaseMode: string;
    submittedCount?: number;
    eligibleCount?: number;
}

/* Analytics */
export interface MetricEnvelope {
    formulaKey: string;
    value: number | null;
    numerator?: number;
    denominator?: number;
    sampleSize: number;
    sufficiencyStatus: "AVAILABLE" | "INSUFFICIENT_DATA" | "NOT_ASSESSED" | "PARTIAL" | "UNAVAILABLE";
    sourceAvailability: string;
    reason?: string | null;
}

export interface AnalyticsOverviewData {
    window: { from: string; to: string; timezone: string };
    assignedSectionCount: number;
    sufficiencyStatus: string;
    metrics: {
        assessmentAverage: MetricEnvelope;
        assessmentCompletionRate: MetricEnvelope;
        lessonDeliveryRate: MetricEnvelope;
        classroomParticipationRate: MetricEnvelope;
        officialAttendanceRate: MetricEnvelope;
    };
    reviewQueueCount: number;
    sourceAvailability: Record<string, string>;
}

/* Notifications & Communication */
export interface NotificationItem {
    id: string;
    publicId?: string;
    category: string;
    eventType: string;
    title: string;
    body: string;
    isRead: boolean;
    readAt: string | null;
    sourceType: string | null;
    sourceId: string | null;
    actionPath: string | null;
    createdAt: string;
}

export interface AnnouncementItem {
    id: string;
    title: string;
    body: string;
    priority: string;
    audienceScope: string;
    sectionId: string | null;
    requiresAcknowledgment: boolean;
    acknowledgedAt: string | null;
    expiresAt: string | null;
    createdAt: string;
}

export interface ConversationItem {
    conversationId: string;
    publicId: string;
    conversationType: "DIRECT" | "CLASS_GROUP" | "GUARDIAN" | "SCHOOL_GROUP";
    status: string;
    title: string | null;
    sectionId: string | null;
    sectionName: string | null;
    className: string | null;
    isMuted: boolean;
    isArchived: boolean;
    unreadCount: number;
    lastMessageAt: string | null;
}

/* Teaching Resources */
export interface TeachingResourceItem {
    contentItemId: string;
    publicId: string;
    title: string;
    description: string | null;
    subjectId: string;
    subjectName: string;
    topicId: string | null;
    resourceType: string;
    ownershipType: string;
    visibility: string;
    approvalStatus: string;
    currentPublishedVersionId: string | null;
    language: string;
    usageCount?: number;
    isArchived: boolean;
    updatedAt: string | null;
}

/* Profile & Preferences */
export interface TeacherPreferencesMap {
    "ui.theme": "light" | "dark" | "system";
    "ui.language": "en" | "hi" | "es" | "fr";
    "ui.dateFormat": "YYYY-MM-DD" | "DD/MM/YYYY" | "MM/DD/YYYY";
    "ui.timeFormat": "12h" | "24h";
    "ui.displayTimezone": string;
    "accessibility.highContrast": boolean;
    "accessibility.reducedMotion": boolean;
    "dashboard.widgets": DashboardPreferences;
}

export interface TeacherProfileData {
    identity: {
        userId: string;
        name: string;
        email: string;
        role: string;
        isActive: boolean;
        lastLoginAt: string | null;
    };
    school: {
        schoolId: string;
        schoolCode: string;
        schoolName: string;
        schoolTimezone: string;
    };
    profile: {
        professionalBiography: string | null;
        qualifications: string | null;
        avatar: {
            mediaAssetId: string;
            downloadUrl: string | null;
            mimeType?: string;
            unavailableReason?: string;
        } | null;
        version: number;
        updatedAt: string | null;
    };
    assignments: Array<{
        sectionId: string;
        className: string;
        sectionName: string;
        academicYearName: string;
        subjects: Array<{ subjectId: string; subjectName: string; subjectCode: string }>;
    }>;
}
