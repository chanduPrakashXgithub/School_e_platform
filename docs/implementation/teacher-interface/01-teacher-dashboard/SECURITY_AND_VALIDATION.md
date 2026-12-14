# Module 01 — Teacher Dashboard: Security, Validation & Error Handling

> **Middleware Chain ([`dashboard.routes.js`](../../../../backend/src/modules/teacher-dashboard/dashboard.routes.js))**: `authenticate` -> `tenantContext` -> `authorizeRole(USER_ROLES.TEACHER)` -> `validate(zodSchema)` -> Controller.

---

## 1. Authentication & Role Authorization (`RBAC`)

- **Authentication**: All 6 endpoints (`/`, `/summary`, `/today`, `/upcoming`, `/pending-work`, `/alerts`) require a valid Bearer HS256 JWT verified against live `users` and `schools` (`is_active = 1`).
- **Role Scoping**: `authorizeRole("TEACHER")` **explicitly denies** `STUDENT` and `SCHOOL_ADMIN` with `403 ROLE_ACCESS_DENIED`. (Confirm under `DOQ-017` whether `SCHOOL_ADMIN` exclusion remains intentional).
- **Identity Binding (`teacherId` vs `userId`)**:
  - Domain teaching queries (`assignedSections`, timetable schedules, lesson drafts, grading tasks) scope by `teacherId = req.user.teacherId` (`teacher_assignments.teacher_id`).
  - Notification/alert queries (`getRecentAlerts`, `getUnreadCount`) explicitly scope by `userId = req.user.id` (`BUG-TD-04` resolved across `dashboard.controller.js`, `assembleDashboard`, `getDashboardSummary`, and `getAlerts`).
  - `GET /alerts` is strictly read-only and never mutates notification `isRead` state.

---

## 2. School-Level Tenant Isolation & Anti-Override

1. `tenantContext` sets frozen `req.context.schoolId = req.user.schoolId`.
2. Any attempt to pass `?schoolId=...`, headers `x-school-id` / `school_id`, or body `schoolId` aborts with `403 CLIENT_TENANT_OVERRIDE`.
3. Upstream adapters MUST always accept `{ schoolId, teacherId / userId }` from server-verified context and filter every SQL table by `school_id = ?`.
4. `dashboard.helpers.js` enforces safe internal navigation paths via `isSafeInternalActionPath()` and strips unmapped raw upstream fields / student PII (`studentName`, `email`, `phone`, `rawRecord`, etc.) via normalizers (`normalizeScheduleItems`, `normalizeDraftTasks`, `normalizeGradingTasks`, `normalizeAlertItems`).
5. `preferences.adapter.js` enforces `dashboardPreferencesSchema` (Zod `.strict()`) so arbitrary JSON payloads are rejected.

---

## 3. Input Validation Rules (`dashboard.validator.js`)

| Endpoint | Validated Query Parameters (`.strict()` rejects unknown keys) | Status |
| :--- | :--- | :--- |
| `GET /` | `date` (`YYYY-MM-DD`, calendar valid), `upcomingDays` (`1..30`, def `7`), `taskLimit` (`1..50`, def `10`), `notificationLimit` (`1..20`, def `5`) | Aligned & verified |
| `GET /summary` | `date` (`YYYY-MM-DD`, calendar valid) | Aligned & verified (`summaryQuerySchema`) |
| `GET /today` | `date` (`YYYY-MM-DD`, calendar valid) | Aligned & verified |
| `GET /upcoming` | `fromDate` (`YYYY-MM-DD`), `days` (`1..30`, def `7`), `page` (`>= 1`, def `1`), `limit` (`1..50`, def `20`) | Aligned & verified |
| `GET /pending-work` | `category` (`ASSESSMENT_GRADING` \| `LESSON_PREPARATION`), `priority` (`HIGH` \| `MEDIUM` \| `LOW`), `page`, `limit` (`1..50`, def `20`) | `BUG-TD-03` fixed (filters before pagination) |
| `GET /alerts` | `unreadOnly` (`"true"` \| `"false"`, def `"true"`), `page`, `limit` (`1..50`, def `20`) | `BUG-TD-01` & `BUG-TD-02` fixed (`unreadOnly === "true"`, no `limit: 20` cap) |

---

## 4. Error Handling & Safe Degradation Policy

- **Validation Failure**: Invalid date (`2026-02-30`), out-of-range integer (`page=0`), or unrecognized query key triggers `400 VALIDATION_ERROR` with field-level `details`.
- **Single-Source Adapter Failure**: `Promise.allSettled` isolates adapter rejections; never leaks stack traces or SQL errors into the dashboard payload (`data.sources.<module> = "UNAVAILABLE"` or `"DEGRADED"`), returning `200 OK` with remaining live widgets.
- **Unassigned Teacher (`0` sections)**: Treated as a valid empty dashboard (`200 OK`, `assignedSections: []`), never `403` or `500`.
