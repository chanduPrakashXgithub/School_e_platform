# School Learning Platform — Unified API Documentation

> **Base Path:** `/api/v1` (plus root health probe `GET /health`)  
> **Response Envelope:** `{ "success": boolean, "data": T | null, "meta": { "requestId": string }, "error": { "code": string, "message": string, "details": unknown } | null }`  
> **Total Mounted HTTP Routes:** `298` unique endpoints verified (`0` duplicates across Express `app.router.stack`).  
> **Detailed Student Contracts:** [API_SPECIFICATION.md](../backend/docs/modules/STUDENT_EXPERIENCE/API_SPECIFICATION.md)

---

## 1. Shared Endpoints

| Method | Path | Auth / Role | Purpose |
|---|---|---|---|
| `GET` | `/health`, `/api/v1/health` | Public | Server and MySQL database liveness checks |
| `POST` | `/api/v1/auth/login` | Public | Institutional login (`{ schoolCode, email, password }`) issuing HS256 JWT |
| `GET` | `/api/v1/auth/me` | Authenticated | Revalidate JWT and return user + tenant identity |
| `POST` | `/api/v1/auth/change-password` | Authenticated | Change password & revoke other active sessions |
| `POST` | `/api/v1/auth/logout-all` | Authenticated | Revoke all active `auth_sessions` & increment `token_version` |
| `GET` | `/api/v1/auth/sessions` | Authenticated | List active sessions for authenticated user |
| `GET` | `/api/v1/classes/sections/:sectionId` | Authenticated (`TEACHER` section-assigned / `SCHOOL_ADMIN`) | Section verification check |
| `GET/POST/DELETE` | `/api/v1/teacher/media/*` | Signed token / Authenticated | Upload intents, completion, and HMAC-signed private media download streaming |
| `GET/POST/PATCH` | `/api/v1/live-classroom/sessions/:sessionId/*` | `TEACHER` / `STUDENT` (per action) | Shared live-room snapshot, reconnect, leave, polls/activities, Q&A, chat (`WS /ws/live-classroom`) |

---

## 2. Student Portal Endpoints (`/api/v1/student/*` — Requires `STUDENT` Role)

### Identity, Enrollment & Dashboard
- `GET /api/v1/student/enrollment` — Student identity, school metadata, active enrollment, historical enrollments, `accessStatus`.
- `GET /api/v1/student/dashboard?date=&upcomingDays=` — Consolidated dashboard (`enrolledSubjects`, `todayClasses`, `upcomingClasses`, `continueLearning`, `upcomingAssessments`, `liveSessions`, `recentNotifications`, `unreadNotificationsCount`, `progressSummary`, `sources`).

### My Learning & Lesson Progress
- `GET /api/v1/student/learning/subjects?learningScope=CURRENT|REVISION|ALL`
- `GET /api/v1/student/learning/subjects/:subjectId/chapters?learningScope=`
- `GET /api/v1/student/learning/subjects/:subjectId/topics?learningScope=`
- `GET /api/v1/student/learning/lessons?subjectId=&topicId=&learningScope=&status=&search=&page=&limit=`
- `GET /api/v1/student/learning/lessons/:lessonId` *(published-only, sanitized, signed media URLs)*
- `POST /api/v1/student/learning/lessons/:lessonId/progress` *(idempotent stage/lesson completion)*
- `GET /api/v1/student/learning/resume`

### Assessments (Mounted in `student-assessment.routes.js`)
- `GET /api/v1/student/assessments?status=&subjectId=&page=&limit=`
- `GET /api/v1/student/assessments/:assignmentId`
- `POST /api/v1/student/assessments/:assignmentId/attempts`
- `GET /api/v1/student/attempts/:attemptId/resume`
- `PUT /api/v1/student/attempts/:attemptId/responses`
- `POST /api/v1/student/attempts/:attemptId/submit` *(supports `Idempotency-Key`)*
- `GET /api/v1/student/attempts/:attemptId/summary` *(returns `403 RESULTS_NOT_RELEASED` until released)*

### Timetable & Live Classes
- `GET /api/v1/student/timetable/day`, `/week`, `/month`
- `GET /api/v1/student/timetable/occurrences/:occurrenceId`
- `GET /api/v1/student/timetable/events/:eventId`
- `GET /api/v1/student/live-classroom/sessions?status=&page=&limit=`
- `POST /api/v1/student/live-classroom/sessions/:sessionId/join`
- `GET /api/v1/student/live-classroom/sessions/:sessionId/summary`

### My Progress
- `GET /api/v1/student/progress/overview?from=&to=&subjectId=`
- `GET /api/v1/student/progress/subjects?from=&to=`
- `GET /api/v1/student/progress/topics/:topicId?from=&to=`

### Notifications, Announcements & Profile Settings
- `GET /api/v1/student/notifications`, `/unread-count`, `/:notificationId`
- `POST /api/v1/student/notifications/:notificationId/read`, `/read-all`
- `GET /api/v1/student/announcements`, `/:announcementId`, `POST .../acknowledge`
- `GET/PATCH /api/v1/student/notification-preferences`
- `GET/PATCH /api/v1/student/profile`, `GET /profile/privacy-summary`, `POST/DELETE /profile/image*`
- `GET/PATCH /api/v1/student/preferences`
- `GET /api/v1/student/account/security-summary`, `GET /account/sessions`, `POST /account/security/change-password`

---

## 3. Teacher Portal Endpoints (`/api/v1/teacher/*` — Requires `TEACHER` Role)

- **Dashboard:** `GET /api/v1/teacher/dashboard`, `/summary`, `/today`, `/upcoming`, `/pending-work`, `/alerts`
- **Classes & Students:** `GET /api/v1/teacher/classes`, `/classes/:classId`, `/sections/:sectionId/students`, `/students`, `/students/:studentId`, `/students/:studentId/academic-summary`
- **Timetable & Calendar:** `/api/v1/teacher/timetable/{day,week,month,filters,exceptions,entries}`, `/api/v1/teacher/calendar/events*`
- **Teaching Studio & Resources:** `/api/v1/teacher/teaching-context`, `/teacher/curriculum/*`, `/teacher/lessons*` (draft locks, stages, blocks, presentations, slides, publish, clone, schedules), `/teacher/resources*`, `/teacher/my-resources*`, `/content-items*`
- **Assessments & Grading:** `/api/v1/teacher/assessments`, `/assessments/:assessmentId*`, `/question-bank*`, `/teacher/assessment-rubrics`, `/teacher/assessment-assignments*`, `/teacher/assessment-attempts/:attemptId*`, `/teacher/assessment-responses/:responseId/grade`
- **Live Classroom Host:** `/api/v1/teacher/live-classroom/{launch-options,sessions,sessions/history}` + host actions on `/live-classroom/sessions/:sessionId/*`
- **Analytics, Communication, Notifications & Profile:** `/api/v1/teacher/analytics/*`, `/teacher/communication/*`, `/teacher/conversations*`, `/teacher/notifications*`, `/teacher/profile*`, `/teacher/preferences`, `/teacher/account/*`

---

## 3B. Course Admin Portal Endpoints (`/api/v1/course-admin/*` — Requires `CONTENT_ADMIN` Role)

- **Dashboard, Analytics & Audit:** `GET /dashboard`, `GET /reference-data`, `GET /analytics`, `GET /audit-logs`
- **Courses:** `GET /courses`, `POST /courses`, `GET /courses/:courseId`, `PATCH /courses/:courseId`, `POST /courses/:courseId/{publish,unpublish,archive}`
- **Curriculum Hierarchy:** `GET /courses/:courseId/curriculum`, `POST /courses/:courseId/units`, `PATCH/DELETE /units/:unitId`, `POST /units/:unitId/chapters`, `PATCH/DELETE /chapters/:chapterId`, `POST /chapters/:chapterId/topics`, `PATCH/DELETE /topics/:topicId`, `POST /topics/:topicId/objectives`, `DELETE /objectives/:objectiveId`
- **Lessons:** `GET /lessons`, `POST /lessons`, `GET /lessons/:lessonId`, `PATCH /lessons/:lessonId`, `POST /lessons/:lessonId/stages`, `POST /lessons/:lessonId/stages/:stageId/blocks`, `POST /lessons/:lessonId/{publish,archive}`
- **Resources & Reviews:** `GET /resources`, `POST /resources`, `PATCH /resources/:contentItemId`, `POST /resources/:contentItemId/archive`, `GET /resource-reviews`, `POST /resource-reviews/:reviewRequestId/{approve,reject}`
- **Teacher Assignments:** `GET /teacher-assignments`, `POST /teacher-assignments`, `PATCH /teacher-assignments/:assignmentId`, `DELETE /teacher-assignments/:assignmentId`
- **Student Enrollments:** `GET /enrollments`, `POST /enrollments`, `PATCH /enrollments/:enrollmentId`
- **Announcements:** `GET /announcements`, `POST /announcements`, `POST /announcements/:announcementId/archive`
- **Profile, Preferences & Security:** `GET/PATCH /profile`, `GET/PATCH /preferences`, `GET /account/sessions`, `POST /account/security/change-password`

*(Full details: [COURSE_ADMIN_MODULE.md](./COURSE_ADMIN_MODULE.md))*

---

## 4. Standard Error Format & Codes

| HTTP Status | Error Code(s) | Meaning |
|---|---|---|
| `400` | `VALIDATION_ERROR`, `INVALID_JSON` | Strict Zod validation failure or malformed JSON body |
| `401` | `AUTH_TOKEN_MISSING`, `AUTH_TOKEN_INVALID`, `AUTH_TOKEN_EXPIRED`, `AUTH_ACCOUNT_INACTIVE` | Missing, expired, revoked, or inactive authentication |
| `403` | `ROLE_ACCESS_DENIED`, `CLIENT_TENANT_OVERRIDE`, `LESSON_ACCESS_DENIED`, `RESULTS_NOT_RELEASED`, `STUDENT_NOT_ENROLLED`, `PARTICIPANT_NOT_ADMITTED`, `PARTICIPANT_REMOVED` | Authorization, tenancy, or visibility policy violation |
| `404` | `NOT_FOUND`, `RESOURCE_NOT_FOUND` | Missing resource, cross-school record, or another student's private resource |
| `409` | `CONFLICT`, `ATTEMPT_ALREADY_IN_PROGRESS`, `PROGRESS_VERSION_CONFLICT`, `PROFILE_VERSION_CONFLICT`, `IDEMPOTENCY_CONFLICT` | State conflict or optimistic concurrency mismatch |
| `422` | `UNPROCESSABLE_ENTITY`, `INVALID_PROGRESS_TARGET`, `MANDATORY_NOTIFICATION_CATEGORY` | Domain semantic rejection |
| `429` | `RATE_LIMIT_EXCEEDED` | Rate limiter threshold reached |
