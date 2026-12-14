# Module 01 — Teacher Dashboard: Testing & Acceptance Criteria

> **Current Verified Test Count**: `81` cumulative automated tests passing (`0` failures, `0` skipped in `npm test`), plus `npm run db:check`, `npm run migrate`, and `npm run test:tenant` passing against live MySQL 8.4.  
> **Scope Note**: Core repository queries, `002_schools_timezone.sql`, Zod validation, DI HTTP endpoints (with realistic multi-module datasets & error injection), security isolation, and `BUG-TD-01`–`BUG-TD-08` regressions are fully verified. Live MySQL queries against upstream tables (`Modules 03/04/05/06/08`) cannot run until those modules exist.

---

## 1. Automated Test Suites

| Test File | Suite Scope | Verified Status | Upstream Dependency Note |
| :--- | :--- | :--- | :--- |
| [`test/teacher-dashboard/dashboard.validator.test.js`](../../../../backend/test/teacher-dashboard/dashboard.validator.test.js) | Strict Zod schemas (`/`, `/summary`, `/today`, `/upcoming`, `/pending-work`, `/alerts`), leap dates, enum/bounds, SQLi string rejection | Verified (`npm test`) | Complete |
| [`test/teacher-dashboard/adapters.test.js`](../../../../backend/test/teacher-dashboard/adapters.test.js) | All 11 decoupled adapter operations (`timetable`, `classroom`, `studio`, `assessment`, `notification`, `preferences`) + `validateDashboardPreferences` | Verified (`npm test`) | Add live integration assertions as Modules `03`–`10` wire in |
| [`test/teacher-dashboard/dashboard.service.test.js`](../../../../backend/test/teacher-dashboard/dashboard.service.test.js) | `Promise.allSettled` degradation, `NotFoundError` missing teacher, TZ/DST boundaries, cancelled exclusion, dedup, `unreadOnly=false`, count-only `/summary` | Verified (`npm test`) | Mocked upstream adapters |
| [`test/teacher-dashboard/dashboard.repository.test.js`](../../../../backend/test/teacher-dashboard/dashboard.repository.test.js) | Live MySQL `getTeacherProfileAndSchool` (`schools.timezone`, `dateStrings` `YYYY-MM-DD`), cross-school SQL rejection, assignment date windows, non-IST TZ | Verified (`npm test`) | Live MySQL `001` + `002` tables |
| [`test/teacher-dashboard/dashboard.controller.test.js`](../../../../backend/test/teacher-dashboard/dashboard.controller.test.js) | Full DI Express HTTP tests (`GET /`, `/summary`, `/today`, `/upcoming`, `/pending-work`, `/alerts`), realistic datasets, >50 drafts + `ASSESSMENT_GRADING`, `?limit=50&page=2`, `unreadOnly=false`, `isRead` non-mutation, `401`/`403` RBAC (`STUDENT`/`SCHOOL_ADMIN`), `404` missing teacher, `CLIENT_TENANT_OVERRIDE`, `500` DB outage non-leakage | Verified (`npm test`) | Stubbed / DI-injected service for multi-module datasets |
| [`test/dashboard.test.js`](../../../../backend/test/dashboard.test.js) | Full-app live HTTP integration over all 6 routes, RBAC, client `schoolId`/`x-school-id` rejection, `400` validation, non-stub field assertions | Verified (`npm test`) | Live Express + MySQL core (`UNAVAILABLE` upstream adapters) |

---

## 2. Feature-by-Feature Acceptance Criteria (`TD-01`–`TD-10`)

### Core & Remediation Acceptance (Completed)
- [x] **`BUG-TD-01` (`TD-05`)**: `GET /api/v1/teacher/dashboard/alerts?unreadOnly=false` returns both read and unread alerts in unit & HTTP tests without mutating `isRead`.
- [x] **`BUG-TD-02` (`TD-05`)**: `GET /api/v1/teacher/dashboard/alerts?limit=50&page=2` and paginated sets >20 return exact slices (`total`, `totalPages`, `hasNextPage`).
- [x] **`BUG-TD-03` (`TD-04`)**: `GET /api/v1/teacher/dashboard/pending-work?category=ASSESSMENT_GRADING` returns grading tasks accurately even when >50 `LESSON_PREPARATION` drafts exist; duplicates removed and student PII / unsafe `actionPath` values stripped.
- [x] **`BUG-TD-04` (`TD-01`/`TD-05`)**: `assembleDashboard`, `getDashboardSummary`, and `getAlerts` receive explicit `userId` (`req.user.id`), distinct from `teacherId`.
- [x] **`BUG-TD-05` (`TD-02`/`DOQ-007`)**: [`002_schools_timezone.sql`](../../../../backend/src/database/migrations/002_schools_timezone.sql) + `dateStrings: ["DATE"]` + `classroom.adapter.js` implemented and verified against MySQL.
- [x] **`TD-06`, `TD-07`, `TD-08` (Validation/Defaults), `TD-09` (Core)** & **Security (`401`/`403`/IDOR/`404`/`500` non-leakage)**: `quickActions`, `/summary` lightweight endpoint, Zod preferences schema, deterministic `academic_years` sort, `NotFoundError`, and non-leaking DB error handling all verified.

### Full End-to-End Live Acceptance (Post-Upstream Module Gates)
- [ ] **`TD-01` & `TD-07`**: Overview returns real numeric KPI counts matching `/today`, `/upcoming`, `/pending-work`, and `/alerts` with `sources.* = "OK"` (never stubbed `null` when upstream is enabled).
- [ ] **`TD-02`**: `/today` reflects `schools.timezone` midnight boundaries (`DOQ-007`), `timetable_exceptions`, and live `completedClasses` count from Module `05`.
- [ ] **`TD-03`**: `/upcoming` returns exact `[fromDate, fromDate + days - 1]` slots paired with Studio `lesson_schedules` prep states.
- [ ] **`TD-04` & `TD-05`**: `/pending-work` and `/alerts` query real Studio drafts, Assessment pending submissions, and Shared `notifications` scoped strictly by `school_id`, `teacher_id`, and `user_id`.
- [ ] **`TD-09`**: Indexed SQL queries execute under load without N+1 per-section loops or full-table Node memory loads.
- [ ] **`TD-08`**: Resolved via Module `10` (`PS-05` `user_preferences`).
