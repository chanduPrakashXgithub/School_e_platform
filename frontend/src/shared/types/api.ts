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
    refreshExpiresIn?: string;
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
export interface LiveClassroomStudioSection {
    id: string;
    publicId?: string;
    sectionType: string;
    title: string;
    contentText: string;
    origin: "SOURCE_DERIVED" | "AI_GENERATED" | "TEACHER_AUTHORED" | string;
    sourceLocator?: string | null;
    sortOrder?: number;
}

export interface LiveClassroomProviderInfo {
    provider: "WEBRTC_MESH" | "LIVEKIT" | "JITSI" | string;
    supportsScreenShare: boolean;
    supportsRecording: boolean;
    recordingReason: string | null;
    maxRecommendedParticipants: number;
    scaleNotice: string | null;
    livekitUrl: string | null;
    jitsiDomain: string | null;
    hasTurnServer: boolean;
    iceServers?: RTCIceServer[];
}

export interface LiveClassroomSession {
    sessionId: string;
    publicId: string;
    sessionTitle: string;
    description?: string | null;
    meetingInstructions?: string | null;
    sessionStatus: "CREATED" | "WAITING" | "LIVE" | "RECONNECTING" | "COMPLETED" | "CANCELLED";
    classId: string;
    className: string | null;
    sectionId: string;
    sectionName: string | null;
    subjectId: string;
    subjectName: string | null;
    topicId?: string | null;
    topicTitle?: string | null;
    teacherId: string;
    teacherName?: string | null;
    lessonId: string | null;
    lessonTitle?: string | null;
    lessonVersionId: string | null;
    lessonScheduleId: string | null;
    waitingRoomEnabled: boolean;
    videoProvider?: string;
    providerRoomName?: string;
    recordingEnabled?: boolean;
    allowStudentMic?: boolean;
    allowStudentCamera?: boolean;
    allowStudentScreenShare?: boolean;
    expectedDurationMinutes?: number;
    controlRevision: number;
    timezone: string;
    scheduledStartAt: string | null;
    actualStartedAt: string | null;
    actualEndedAt: string | null;
}

export interface LiveClassroomSnapshot {
    session: LiveClassroomSession;
    provider?: LiveClassroomProviderInfo;
    presentationState: {
        presentationStatus: string;
        presentationMode?: "CAMERA" | "LESSON_STUDIO" | "SCREEN_SHARE" | "VIDEO";
        activeSectionIndex?: number;
        activePresenterUserId?: string | null;
        screenSharingUserId?: string | null;
        zoomLevel?: number;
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
    studioSections?: LiveClassroomStudioSection[];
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

/* ============================================================================
 * Student Experience Types (Aligned with backend 2026-12-14 contracts)
 * ========================================================================== */

export type StudentAccessStatus = "ACTIVE_ENROLLMENT" | "NO_ACTIVE_ENROLLMENT";

export type StudentDashboardWidgetKey =
    | "ENROLLED_SUBJECTS"
    | "CONTINUE_LEARNING"
    | "TODAY_CLASSES"
    | "UPCOMING_CLASSES"
    | "UPCOMING_ASSESSMENTS"
    | "LIVE_SESSIONS"
    | "RECENT_NOTIFICATIONS"
    | "PROGRESS_SUMMARY";

export interface StudentDashboardPreferences {
    layoutMode: "STANDARD" | "COMPACT";
    visibleWidgets: StudentDashboardWidgetKey[];
    compactMode: boolean;
}

export interface StudentPreferencesMap {
    "ui.theme": "light" | "dark" | "system";
    "ui.language": "en" | "hi" | "es" | "fr";
    "ui.dateFormat": "YYYY-MM-DD" | "DD/MM/YYYY" | "MM/DD/YYYY";
    "ui.timeFormat": "12h" | "24h";
    "ui.displayTimezone": string;
    "accessibility.highContrast": boolean;
    "accessibility.reducedMotion": boolean;
    "student.dashboard.widgets": StudentDashboardPreferences;
}

export interface StudentEnrollmentRecord {
    enrollmentId: string;
    academicYearId: string;
    academicYearName: string;
    classId: string;
    className: string;
    sectionId: string;
    sectionName: string;
    rollNumber: string | null;
    status: string;
    enrolledAt: string | null;
}

export interface StudentEnrollmentResponse {
    student: {
        userId: string;
        name: string;
        preferredName: string | null;
        email: string;
        admissionNumber: string | null;
    };
    school: {
        schoolId: string;
        schoolCode: string;
        schoolName: string;
        timezone: string;
    };
    activeEnrollment: StudentEnrollmentRecord | null;
    previousEnrollments: StudentEnrollmentRecord[];
    accessStatus: StudentAccessStatus;
}

export interface StudentSubjectSummary {
    subjectId: string;
    name: string;
    code: string;
    publishedLessonCount: number;
    topicCount: number;
    completedLessonsCount: number;
    inProgressLessonsCount: number;
}

export interface StudentResumeLessonItem {
    lessonId: string;
    publicId?: string;
    publishedVersionId: string;
    title: string;
    subjectId: string;
    subjectName: string;
    progressState: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
    completionPercentage: number;
    lastStageId: string | null;
    lastBlockId: string | null;
    lastPosition: {
        slideNumber?: number;
        playbackMs?: number;
        scrollRatio?: number;
    } | null;
    lastActivityAt: string | null;
}

export interface StudentTimetableOccurrence {
    occurrenceId: string;
    scheduleId: string;
    date: string;
    dayOfWeek: number;
    periodNumber: number;
    startTime: string;
    endTime: string;
    startsAt: string;
    endsAt: string;
    timezone: string;
    classId: string;
    className: string;
    sectionId: string;
    sectionName: string;
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    teacherName: string | null;
    room: string | null;
    scheduleStatus: "SCHEDULED" | "CANCELLED" | "RESCHEDULED" | "SUBSTITUTED" | "ROOM_CHANGED" | "HOLIDAY_CLOSURE";
    isActive: boolean;
    isSubstituted: boolean;
    exception: {
        exceptionType: string;
        reason?: string | null;
    } | null;
    lessonId: string | null;
    lessonVersionId: string | null;
    lessonStatus: string | null;
    liveSessionId: string | null;
    sessionStatus: string | null;
}

export interface StudentCalendarEvent {
    eventId: string;
    title: string;
    description: string | null;
    eventType: string;
    startDate: string;
    endDate: string;
    scope: string;
    classId: string | null;
    sectionId: string | null;
    blocksRegularClasses: boolean;
}

export interface StudentAssessmentListItem {
    assignmentId: string;
    publicId: string;
    assessmentId: string;
    assessmentVersionId: string;
    title: string;
    assessmentType: string;
    durationMinutes: number | null;
    totalMarks: number;
    classId: string;
    className: string;
    sectionId: string;
    sectionName: string;
    subjectId: string;
    subjectName: string;
    availableFrom: string;
    availableUntil: string;
    assignmentStatus: "SCHEDULED" | "ACTIVE" | "CLOSED" | "CANCELLED";
    attemptLimit: number;
    attemptsUsed: number;
}

export interface StudentLiveSessionItem {
    sessionId: string;
    publicId?: string;
    sessionTitle: string;
    sessionStatus: "CREATED" | "WAITING" | "LIVE" | "RECONNECTING" | "COMPLETED" | "CANCELLED";
    classId: string;
    className: string | null;
    sectionId: string;
    sectionName: string | null;
    subjectId: string;
    subjectName: string | null;
    teacherName?: string | null;
    waitingRoomEnabled?: boolean;
    scheduledStartAt?: string | null;
    actualStartedAt?: string | null;
    actualEndedAt?: string | null;
    expectedDurationMinutes?: number;
    description?: string | null;
    meetingInstructions?: string | null;
    lessonId?: string | null;
    lessonTitle?: string | null;
    lessonVersionId?: string | null;
    topicTitle?: string | null;
    allowStudentMic?: boolean;
    allowStudentCamera?: boolean;
    allowStudentScreenShare?: boolean;
    videoProvider?: string;
}

export interface StudentDashboardData {
    student: {
        userId: string;
        name: string;
        preferredName: string | null;
        admissionNumber: string | null;
    };
    schoolTimezone: string;
    date: string;
    accessStatus: StudentAccessStatus;
    activeEnrollment: StudentEnrollmentRecord | null;
    enrolledSubjects: StudentSubjectSummary[];
    todayClasses: StudentTimetableOccurrence[];
    upcomingClasses: StudentTimetableOccurrence[];
    continueLearning: StudentResumeLessonItem | null;
    upcomingAssessments: StudentAssessmentListItem[];
    liveSessions: StudentLiveSessionItem[];
    recentNotifications: NotificationItem[];
    unreadNotificationsCount: number | null;
    progressSummary: {
        overallMasteryStatus: string | null;
        releasedAssessmentsAverage: number | null;
        releasedAssessmentsCount: number | null;
        completedLessonsCount: number | null;
        inProgressLessonsCount: number | null;
        officialAttendance: {
            status: "UNAVAILABLE";
            reason: string;
        };
    };
    sources: {
        timetable: SourceAvailability;
        learning: SourceAvailability;
        assessments: SourceAvailability;
        liveClassroom: SourceAvailability;
        notifications: SourceAvailability;
        progress: SourceAvailability;
    };
    generatedAt: string;
}

export interface StudentObjectiveItem {
    objectiveId: string;
    code: string | null;
    text: string;
    bloomLevel: string | null;
}

export interface StudentTopicItem {
    topicId: string;
    title: string;
    description: string | null;
    estimatedMinutes: number;
    displayOrder: number;
    chapterId: string;
    chapterTitle: string;
    chapterOrder: number;
    unitId: string;
    unitTitle: string;
    unitOrder: number;
    classId: string;
    publishedLessonCount: number;
    completedLessonsCount: number;
    objectives: StudentObjectiveItem[];
}

export interface StudentChapterItem {
    chapterId: string;
    title: string;
    displayOrder: number;
    unitId: string;
    unitTitle: string;
    unitOrder: number;
    classId: string;
    topicCount: number;
    publishedLessonCount: number;
    completedLessonsCount: number;
    topics: StudentTopicItem[];
}

export interface StudentLessonSummaryItem {
    lessonId: string;
    publicId: string;
    publishedVersionId: string;
    versionNumber: number;
    title: string;
    description: string | null;
    durationMinutes: number;
    publishedAt: string | null;
    classId: string;
    className: string;
    academicYearId: string;
    academicYearName: string;
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    primaryTopicId: string | null;
    primaryTopicTitle: string | null;
    progressState: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
    completionPercentage: number;
    learningScope?: "CURRENT" | "REVISION";
    lastActivityAt: string | null;
    completedAt: string | null;
}

export interface StudentLessonMediaRef {
    mediaAssetId: string;
    mimeType: string;
    originalFilename: string;
    downloadUrl: string | null;
    expiresInSeconds: number | null;
}

export interface StudentLessonSlideElement {
    id: string;
    publicId: string;
    elementType: string;
    x: number;
    y: number;
    width: number;
    height: number;
    elementData: Record<string, unknown>;
    mediaAssets: Array<{ mediaAssetId: string; downloadUrl: string | null; expiresInSeconds: number | null }>;
}

export interface StudentLessonSlide {
    id: string;
    publicId: string;
    slideNumber: number;
    title: string | null;
    layout: string;
    elements: StudentLessonSlideElement[];
}

export interface StudentLessonBlock {
    id: string;
    publicId: string;
    blockType: string;
    title: string;
    visibility: "ALL" | "STUDENT";
    sortOrder: number;
    durationMinutes: number;
    contentData: Record<string, unknown>;
    mediaRefs: StudentLessonMediaRef[];
    resourceRefs: Array<{
        id: string;
        contentItemId: string;
        contentItemVersionId: string;
        usageType: string;
        resourceTitle: string;
        versionNumber: number;
    }>;
    presentation: {
        id: string;
        publicId: string;
        title: string;
        slides: StudentLessonSlide[];
    } | null;
}

export interface StudentLessonStage {
    id: string;
    publicId: string;
    stageType: string;
    title: string;
    description: string | null;
    sortOrder: number;
    estimatedDurationMinutes: number;
    blocks: StudentLessonBlock[];
}

export interface StudentLessonDetailResponse {
    lesson: {
        lessonId: string;
        publicId: string;
        publishedVersionId: string;
        versionNumber: number;
        title: string;
        description: string | null;
        durationMinutes: number;
        publishedAt: string | null;
        classId: string;
        className: string;
        subjectId: string;
        subjectName: string;
        subjectCode: string;
        academicYearId: string;
        academicYearName: string;
        learningScope: "CURRENT" | "REVISION";
    };
    objectives: Array<{ id: string; curriculumObjectiveId: string | null; text: string; sourceType: string }>;
    topics: Array<{ topicId: string; title: string; isPrimary: boolean }>;
    stages: StudentLessonStage[];
    progress: {
        progressId: string | null;
        progressState: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
        completionPercentage: number;
        completedStageIds: string[];
        lastStageId: string | null;
        lastBlockId: string | null;
        lastPosition: { slideNumber?: number; playbackMs?: number; scrollRatio?: number } | null;
        startedAt: string | null;
        lastActivityAt: string | null;
        completedAt: string | null;
    };
}

export interface StudentAssignmentDetailResponse {
    assignment: {
        id: string;
        publicId: string;
        title: string;
        assessmentType: string;
        instructions: string | null;
        durationMinutes: number | null;
        totalMarks: number;
        className: string;
        sectionName: string;
        subjectName: string;
        availableFrom: string;
        availableUntil: string;
        assignmentStatus: "SCHEDULED" | "ACTIVE" | "CLOSED" | "CANCELLED";
        attemptLimit: number;
        resultReleaseMode: string;
    };
    attempts: Array<{
        id: string;
        attemptNumber: number;
        attemptStatus: "IN_PROGRESS" | "SUBMITTED" | "GRADED" | "VOIDED";
        startedAt: string;
        deadlineAt: string;
        submittedAt: string | null;
    }>;
}

export interface StudentAttemptQuestionItem {
    versionQuestionId: string;
    questionVersionId: string;
    sortOrder: number;
    sectionLabel: string | null;
    questionType: string;
    marks: number;
    negativeMarks: number;
    isRequired: boolean;
    promptData: Record<string, unknown>;
    response: {
        responseId: string;
        responseData: unknown;
        answerStatus: string;
        responseRevision: number;
        lastSavedAt: string | null;
        scoreAwarded?: number | null;
        feedback?: string | null;
    } | null;
    answerConfig?: Record<string, unknown>;
}

export interface StudentAttemptDetailResponse {
    attempt: {
        id: string;
        publicId: string;
        assignmentId: string;
        attemptNumber: number;
        attemptStatus: "IN_PROGRESS" | "SUBMITTED" | "GRADED" | "VOIDED";
        startedAt: string;
        deadlineAt: string;
        submittedAt: string | null;
    };
    assignment: {
        id: string;
        title: string;
        assessmentType: string;
        instructions: string | null;
        durationMinutes: number | null;
        totalMarks: number;
        passingMarks: number | null;
        availableFrom: string;
        availableUntil: string;
        resultReleaseMode: string;
    };
    result: {
        resultStatus: string;
        isReleased: boolean;
        totalMarks?: number;
        marksAwarded: number | null;
        percentage: number | null;
        gradeLabel: string | null;
        releasedAt?: string | null;
    };
    questions: StudentAttemptQuestionItem[];
}

export interface StudentMetricEnvelope {
    value: number | null;
    numerator: number | null;
    denominator: number | null;
    sampleSize: number;
    sufficiencyStatus: "AVAILABLE" | "NOT_ASSESSED" | "INSUFFICIENT_DATA" | "UNAVAILABLE";
    sourceAvailability: SourceAvailability;
    reason?: string;
    formulaKey: string;
}

export interface StudentProgressOverviewResponse {
    window: { from: string; to: string; timezone: string };
    accessStatus: StudentAccessStatus;
    activeEnrollment: StudentEnrollmentRecord | null;
    overallMasteryStatus: string;
    metrics: {
        releasedAssessmentAverage: StudentMetricEnvelope;
        assessmentCompletionRate: StudentMetricEnvelope;
        lessonCompletionRate: StudentMetricEnvelope;
        classroomParticipationRate: StudentMetricEnvelope;
        officialAttendanceRate: StudentMetricEnvelope;
    };
    lessonCounts: {
        totalAccessible: number;
        completed: number;
        inProgress: number;
        notStarted: number;
    };
    topicMastery: Array<{
        topicId: string;
        topicTitle: string;
        chapterTitle: string;
        unitTitle: string;
        subjectId: string;
        masteryStatus: string;
        metric: StudentMetricEnvelope;
    }>;
    recentAssessments: Array<{
        attemptId: string;
        assignmentId: string;
        title: string;
        subjectId: string;
        subjectName: string;
        subjectCode: string;
        submittedAt: string | null;
        isReleased: boolean;
        resultStatus: string;
        marksAwarded: number | null;
        totalMarks: number | null;
        percentage: number | null;
        gradeLabel: string | null;
    }>;
    recentLessons: StudentLessonSummaryItem[];
}

export interface StudentSubjectProgressItem {
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    masteryStatus: string;
    releasedAssessmentAverage: StudentMetricEnvelope;
    lessonsTotal: number;
    lessonsCompleted: number;
    lessonsInProgress: number;
    topicCount: number;
}

export interface StudentProfileResponse {
    identity: {
        userId: string;
        name: string;
        email: string;
        role: "STUDENT";
        admissionNumber: string | null;
        lastLoginAt: string | null;
    };
    school: {
        schoolId: string;
        schoolCode: string;
        schoolName: string;
        timezone: string;
    };
    accessStatus: StudentAccessStatus;
    activeEnrollment: StudentEnrollmentRecord | null;
    previousEnrollments: StudentEnrollmentRecord[];
    profile: {
        preferredName: string | null;
        bio: string | null;
        avatar: {
            mediaAssetId: string;
            downloadUrl: string | null;
            mimeType?: string;
            expiresInSeconds?: number;
            unavailableReason?: string;
        } | null;
        version: number;
        updatedAt: string | null;
    };
}

