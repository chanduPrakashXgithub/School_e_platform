# Student Dashboard — Frontend API Integration Specification

> **Base Prefix:** `/api/v1` (proxied via Vite `server.proxy["/api"]` / `VITE_API_BASE_URL` in `frontend/src/shared/api/client.ts`)  
> **Backend Reference:** `backend/docs/modules/STUDENT_EXPERIENCE/STUDENT_MODULE_BACKEND_COMPLETION.md`  
> **Envelope Format:** `{ "success": boolean, "data": T, "meta": { "requestId": string }, "error": { "code": string, "message": string, "details": unknown } | null }`

---

## 1. Shared Session & Role Authorization Rules

- **Session Storage Key:** `"slp.session.v2"` (`loadStoredSession` / `saveStoredSession` in `frontend/src/shared/api/client.ts`, with one-time migration from legacy `"slp.teacher.session.v1"`).
- **Login & Revalidation (`AuthContext.tsx`, `LoginPage.tsx`):**
  - `POST /api/v1/auth/login` (`{ schoolCode, email, password }`)
  - `GET /api/v1/auth/me` verifies active user, school, and authoritative `role`.
- **Role Guards (`RoleRoutes.tsx`):** `<RequireRole role="STUDENT">` wraps `/student/*`; `<RequireRole role="TEACHER">` wraps `/teacher/*`.
- **Preferences Provider (`PreferencesContext.tsx`):**
  - `STUDENT` loads & patches `/api/v1/student/preferences` (never `/api/v1/teacher/preferences`).
  - `TEACHER` continues to use `/api/v1/teacher/preferences`.
- **Forbidden Client Overrides:** Never send `schoolId`, `studentId`, or `userId` in headers, query params, or request bodies (`403 CLIENT_TENANT_OVERRIDE` or `400 VALIDATION_ERROR`).

---

## 2. Page-by-Page API Integration Matrix

| Student Page / Route | API Client Module | Backend Endpoint(s) Consumed | Primary TypeScript Types (`shared/types/api.ts`) | Empty / Unavailable Handling |
|---|---|---|---|---|
| **Shell Header & Sidebar** (`StudentLayout.tsx`) | `student-notifications.api.ts`<br>`student-profile.api.ts` | `GET /student/notifications/unread-count`<br>`GET /student/notifications`<br>`POST /student/notifications/:id/read`<br>`POST /student/notifications/read-all`<br>`GET /student/profile`<br>`WS /ws/notifications` | `NotificationItem`<br>`StudentProfileResponse` | Silently falls back to initials avatar and cached badge count when transient failures occur; WebSocket reconnect degrades gracefully. |
| **Dashboard** (`/student/dashboard`, `StudentDashboardPage.tsx`) | `student-dashboard.api.ts` | `GET /student/dashboard?upcomingDays=7` | `StudentDashboardData` | Handles `accessStatus === "NO_ACTIVE_ENROLLMENT"`, per-widget `sources.<domain> === "UNAVAILABLE"` with Retry, and explicit `OFFICIAL_ATTENDANCE_OUT_OF_SCOPE` unavailable notice. |
| **My Learning** (`/student/learning`, `MyLearningPage.tsx`) | `student-learning.api.ts` | `GET /student/learning/subjects?learningScope=...`<br>`GET /student/learning/lessons?subjectId&topicId&learningScope&status&search&page&limit` | `StudentSubjectSummary`<br>`StudentLessonSummaryItem`<br>`PaginationMeta` | `learningScope=UNLOCKED` renders honest MVP empty state; search & status reset button when filtered empty. |
| **Subject Detail** (`/student/learning/subjects/:subjectId`, `SubjectDetailPage.tsx`) | `student-learning.api.ts` | `GET /student/learning/subjects/:subjectId/chapters`<br>`GET /student/learning/lessons?subjectId&limit=100` | `StudentChapterItem`<br>`StudentTopicItem`<br>`StudentLessonSummaryItem` | Shows accessible error banner on `403 SUBJECT_ACCESS_DENIED` or `404`. |
| **Lesson Player** (`/student/lessons/:lessonId`, `LessonPlayerPage.tsx`) | `student-learning.api.ts` | `GET /student/learning/lessons/:lessonId`<br>`POST /student/learning/lessons/:lessonId/progress` | `StudentLessonDetailResponse`<br>`StudentLessonStage`<br>`StudentLessonBlock` | Renders sanitized student blocks only (`TEACHER` blocks, hidden slides, speaker notes, and answer keys are excluded server-side). Sends deterministic `clientEventId` on `STARTED` / `STAGE_COMPLETED` / `COMPLETED`. |
| **Assessments List & Detail** (`/student/assessments`, `/student/assessments/:assignmentId`) | `student-assessments.api.ts` | `GET /student/assessments`<br>`GET /student/assessments/:assignmentId`<br>`POST /student/assessments/:assignmentId/attempts` | `StudentAssessmentListItem`<br>`StudentAssignmentDetailResponse` | Respects `attemptLimit`, active window (`ACTIVE` vs `SCHEDULED`/`CLOSED`), and open-attempt resume state. |
| **Assessment Attempt & Summary** (`/student/attempts/:attemptId`) | `student-assessments.api.ts` | `GET /student/attempts/:attemptId/resume`<br>`PUT /student/attempts/:attemptId/responses`<br>`POST /student/attempts/:attemptId/submit`<br>`GET /student/attempts/:attemptId/summary` | `StudentAttemptDetailResponse`<br>`StudentAttemptQuestionItem` | Handles `403 RESULTS_NOT_RELEASED` with a dedicated submitted-pending-release card instead of exposing scores or keys. Uses `Idempotency-Key` on submit. |
| **Timetable** (`/student/timetable`, `StudentTimetablePage.tsx`) | `student-timetable.api.ts` | `GET /student/timetable/day`<br>`GET /student/timetable/week`<br>`GET /student/timetable/month`<br>`GET /student/timetable/occurrences/:occurrenceId`<br>`GET /student/timetable/events/:eventId` | `StudentTimetableOccurrence`<br>`StudentCalendarEvent` | Displays school-timezone schedules, exception badges (`ROOM_CHANGED`, `CANCELLED`, `SUBSTITUTED`, `RESCHEDULED`, `HOLIDAY_CLOSURE`), and responsive mobile agenda cards. |
| **Live Classes** (`/student/live-classroom`, `StudentLiveClassroomPage.tsx`) | `student-live-classes.api.ts` | `GET /student/live-classroom/sessions`<br>`POST /student/live-classroom/sessions/:id/join`<br>`GET /student/live-classroom/sessions/:id/summary`<br>`/live-classroom/sessions/:id/{snapshot,reconnect,leave,activities,questions,messages}`<br>`WS /ws/live-classroom` | `StudentLiveSessionItem`<br>`LiveClassroomSnapshot` | Only exposes join button on open statuses (`CREATED`, `WAITING`, `LIVE`, `RECONNECTING`); shows waiting room notice when `participantStatus === "WAITING"`. |
| **My Progress** (`/student/progress`, `StudentProgressPage.tsx`) | `student-progress.api.ts` | `GET /student/progress/overview`<br>`GET /student/progress/subjects`<br>`GET /student/progress/topics/:topicId` | `StudentProgressOverviewResponse`<br>`StudentSubjectProgressItem`<br>`StudentMetricEnvelope` | Displays `"Not assessed"` for `NOT_ASSESSED` (`sampleSize === 0`) and explicit `UnavailableNotice` for `officialAttendanceRate`. |
| **Notifications** (`/student/notifications`, `StudentNotificationsPage.tsx`) | `student-notifications.api.ts` | `GET /student/notifications`<br>`POST /student/notifications/:id/read`<br>`POST /student/notifications/read-all`<br>`GET /student/announcements`<br>`POST /student/announcements/:id/acknowledge`<br>`GET/PATCH /student/notification-preferences` | `NotificationItem`<br>`AnnouncementItem`<br>`StudentNotificationPreferences` | Preserves unread state on API failure; locks mandatory `IN_APP` & `SYSTEM` preferences. |
| **Profile & Settings** (`/student/profile`, `StudentProfilePage.tsx`) | `student-profile.api.ts` | `GET/PATCH /student/profile`<br>`GET /student/profile/privacy-summary`<br>`POST /student/profile/image/{upload-request,complete}`<br>`DELETE /student/profile/image`<br>`GET/PATCH /student/preferences`<br>`GET/POST /student/account/{security-summary,security/change-password,sessions}` | `StudentProfileResponse`<br>`StudentPrivacySummary`<br>`StudentPreferencesMap`<br>`StudentSessionItem` | Keeps institutional/enrollment fields read-only, uses optimistic locking (`expectedVersion`), omits guardian/emergency data, and validates password confirmation client-side. |

---

## 3. Deferred Integration (Policy-Gated)
- **Student Messaging (`M11` / `SE-DEC-07`):** Backend `/api/v1/student/conversations*` endpoints are intentionally unmounted pending safeguarding approval. No messaging route or non-functional send control is rendered in the Student Portal.
