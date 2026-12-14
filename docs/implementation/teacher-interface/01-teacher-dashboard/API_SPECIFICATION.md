# Module 01 — Teacher Dashboard: API Specification

> **Common Requirements**: All 5 endpoints require `Authorization: Bearer <JWT>` (`role === "TEACHER"`) and reject any client-supplied `schoolId` (`403 CLIENT_TENANT_OVERRIDE`). Responses wrap payloads in `{ success, data, meta: { requestId }, error }`.

---

## 1. Endpoint Inventory & Design Alignment

| Method & Path | Repository Status | Related Feature(s) | Notes vs Design Doc (`Teacher_Dashboard_Complete_Design_Document_v1.0.docx`) |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/teacher/dashboard` | **Implemented** | `TD-01`, `TD-06`, `TD-07`, `TD-08` | Consolidated overview endpoint (`Teacher_Interface_implementation_plan.docx` canonical path). Includes `summary`, `todaySchedule`, `upcomingSchedule`, `pendingTasks`, `alerts`, `quickActions`, `preferences`, and `sources`. |
| `GET /api/v1/teacher/dashboard/today` | **Implemented** | `TD-02` | Today's assigned sections + schedule classes. |
| `GET /api/v1/teacher/dashboard/upcoming` | **Implemented** | `TD-03` | Upcoming scheduled classes & lesson prep horizon. |
| `GET /api/v1/teacher/dashboard/pending-work` | **Implemented** | `TD-04` | Aggregated draft lesson + grading task queue. |
| `GET /api/v1/teacher/dashboard/alerts` | **Implemented** | `TD-05` | Teacher notifications/alerts feed. |
| `GET /api/v1/teacher/dashboard/summary` | **Implemented** | `TD-07`, `TD-09` | Lightweight count/metric-only summary endpoint (`dashboard.service.js#getDashboardSummary`); omits schedule/task/alert arrays. |
| `GET /api/v1/teacher/dashboard/{tasks,lessons,notifications,activity,weekly-overview,class-insights}` | **Not Implemented** | Optional P1 / Aliases | Design Doc v1.0 candidates omitted in current `dashboard.routes.js` (`DOQ-017`; covered functionally via `/pending-work`, `/upcoming`, `/alerts`). |

---

## 2. Detailed Endpoint Contracts (Verified Live Behavior)

### 2.1 `GET /api/v1/teacher/dashboard`
- **Purpose**: Single-call dashboard overview combining teacher context, KPI summary counters, today's classes, upcoming classes, pending work, alerts, and upstream source health (`TD-01`, `TD-07`).
- **Verified Strict Query Params** (`unknown` params return `400 VALIDATION_ERROR`):
  - `date` *(optional)*: `YYYY-MM-DD` valid calendar date. Defaults to current date in resolved `schools.timezone`.
  - `upcomingDays` *(optional)*: integer `1..30` (default `7`).
  - `taskLimit` *(optional)*: integer `1..50` (default `10`).
  - `notificationLimit` *(optional)*: integer `1..20` (default `5`).
- **Verified Live Response Payload (`200 OK`, Upstream Unavailable)**:
```json
{
  "success": true,
  "data": {
    "teacher": { "id": "3", "name": "Pilot Teacher", "email": "teacher@pilotschool.example" },
    "schoolTimezone": "Asia/Kolkata",
    "academicYear": { "id": "1", "name": "2026-2027" },
    "summary": {
      "todayClasses": null,
      "completedClasses": null,
      "upcomingClasses": null,
      "pendingTasks": null,
      "unreadNotifications": null,
      "draftLessons": null,
      "pendingGrading": null
    },
    "todayClasses": [],
    "upcomingClasses": [],
    "tasks": [],
    "notifications": [],
    "quickActions": [
      { "id": "CREATE_LESSON", "label": "Prepare Lesson", "actionPath": "/teacher/studio/new", "enabled": false }
    ],
    "preferences": {
      "status": "DEFERRED",
      "reason": "PREFERENCES_DEFERRED_TO_MODULE_10",
      "data": { "layout": "DETAILED", "visibleWidgets": ["SUMMARY", "TODAY_SCHEDULE", "UPCOMING_CLASSES", "PENDING_TASKS", "ALERTS", "QUICK_ACTIONS"], "defaultUpcomingDays": 7 }
    },
    "generatedAt": "2026-12-09T09:07:35.859Z",
    "sources": {
      "timetable": "UNAVAILABLE",
      "teachingStudio": "UNAVAILABLE",
      "assessment": "UNAVAILABLE",
      "notifications": "UNAVAILABLE"
    }
  },
  "meta": { "requestId": "<uuid>" },
  "error": null
}
```

### 2.1b `GET /api/v1/teacher/dashboard/summary`
- **Purpose**: Lightweight count/metric-only endpoint (`TD-07`, `TD-09`) omitting schedule, task, and alert list arrays.
- **Verified Query Params**: Optional `date` (`YYYY-MM-DD`), strict `.strict()`.
- **Verified Live Data Keys**: `{ date, schoolTimezone, academicYear, hasAssignedSections, summary: { todayClasses, completedClasses, upcomingClasses, pendingTasks, unreadNotifications, draftLessons, pendingGrading }, quickActions, preferences, generatedAt, sources }`.

---

### 2.2 `GET /api/v1/teacher/dashboard/today`
- **Purpose**: Return today's date in school timezone, current academic year, teacher's actively assigned sections, scheduled occurrences, and daily metrics (`TD-02`).
- **Verified Query Params**: `date` *(optional, `YYYY-MM-DD`, calendar-validated; strict `.strict()` rejects other keys)*.
- **Verified Live Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "date": "2026-12-09",
    "timezone": "Asia/Kolkata",
    "academicYear": { "id": "1", "name": "2026-2027" },
    "assignedSections": [
      {
        "sectionId": "1",
        "sectionName": "A",
        "classId": "1",
        "className": "Class 1",
        "classDisplayOrder": 1,
        "academicYearId": "1",
        "assignmentId": "1",
        "assignmentStartDate": null,
        "assignmentEndDate": null
      }
    ],
    "classes": [],
    "metrics": null,
    "sourceStatus": "UNAVAILABLE"
  },
  "meta": { "requestId": "<uuid>" },
  "error": null
}
```

---

### 2.3 `GET /api/v1/teacher/dashboard/upcoming`
- **Purpose**: Paginated list of upcoming classes/lessons across the look-ahead horizon (`TD-03`). Uses lightweight `getTeacherDateContext()`.
- **Verified Query Params**:
  - `fromDate` *(optional, `YYYY-MM-DD`)* — defaults to today in resolved `schools.timezone`
  - `days` *(optional int `1..30`, default `7`)*
  - `page` *(optional int `>= 1`, default `1`)*
  - `limit` *(optional int `1..50`, default `20`)*
- **Verified Live Data Keys**: `{ fromDate, toDate, days, classes: [], pagination: { page, limit, total, totalPages, hasNextPage, hasPreviousPage }, sourceStatus }`.

---

### 2.4 `GET /api/v1/teacher/dashboard/pending-work`
- **Purpose**: Filtered and paginated teacher operational backlog (lesson drafts + pending assessment grading) (`TD-04`).
- **Verified Query Params**:
  - `category` *(optional)*: `"ASSESSMENT_GRADING"` | `"LESSON_PREPARATION"`
  - `priority` *(optional)*: `"HIGH"` | `"MEDIUM"` | `"LOW"`
  - `page` *(optional int `>= 1`, default `1`)*
  - `limit` *(optional int `1..50`, default `20`)*
- **Verified Live Data Keys**: `{ tasks: [], metrics: { draftLessons, pendingGrading }, pagination: { page, limit, total, totalPages, hasNextPage, hasPreviousPage }, sourceStatus }`.
- **Remediation Verified**: `BUG-TD-03` fixed — removes premature `limit: 50` slice, deduplicates (`deduplicateAndSortTasks`), sanitizes internal `actionPath` / strips student PII, filters by `category`/`priority` before pagination, and keeps metrics accurate across full dataset.

---

### 2.5 `GET /api/v1/teacher/dashboard/alerts`
- **Purpose**: Paginated alert/notification feed and unread counter for the dashboard bell panel (`TD-05`).
- **Verified Query Params**:
  - `unreadOnly` *(optional)*: `"true"` | `"false"` (default `"true"`)
  - `page` *(optional int `>= 1`, default `1`)*
  - `limit` *(optional int `1..50`, default `20`)*
- **Verified Live Data Keys**: `{ unreadCount, notifications: [], pagination: { page, limit, total, totalPages, hasNextPage, hasPreviousPage }, sourceStatus }`.
- **Remediation Verified**: `BUG-TD-01` (`unreadOnly === "true"` exact match), `BUG-TD-02` (removed upstream `limit: 20` cap; honors validated `limit <= 50`), and `BUG-TD-04` (passes `req.user.id` explicitly) are fixed and verified; `GET` does not mutate notification `isRead` state.

---

## 3. Common Error Responses (All 6 Routes)

| Status | Error Code | Trigger |
| :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Invalid `YYYY-MM-DD` date (`2026-02-30`), `page < 1`, invalid enum, or unexpected query param |
| `401` | `AUTH_TOKEN_MISSING` / `AUTH_TOKEN_INVALID` / `AUTH_TOKEN_EXPIRED` / `AUTH_ACCOUNT_INACTIVE` | Missing, tampered, expired JWT or deactivated user/school |
| `403` | `ROLE_ACCESS_DENIED` | Non-`TEACHER` caller (`STUDENT` or `SCHOOL_ADMIN`) |
| `403` | `CLIENT_TENANT_OVERRIDE` | Request includes `?schoolId=...`, `x-school-id` header, or `schoolId` body |
| `404` | `NOT_FOUND` | Authenticated teacher profile or school record missing/inactive (`BUG-TD-06`) |
| `500` | `INTERNAL_SERVER_ERROR` | Unexpected DB/service failure (never leaks SQL strings, credentials, or stack traces) |
