# Module 01 — Teacher Dashboard (Highest Documentation Priority)

> **Module Code**: `01-teacher-dashboard` (`TD-01`–`TD-10`)  
> **Implementation Status**: Core Teacher Dashboard, `BUG-TD-01`–`BUG-TD-08` remediations, `002_schools_timezone.sql`, `/summary` route, pure helpers, and DI HTTP/DB/security suites are **Implemented & Verified**. Upstream domain adapters (`timetable`, `studio`, `classroom`, `assessment`, `notification`) remain `"UNAVAILABLE"` stubs until Modules `03`/`04`/`05`/`06`/`08` exist, and `TD-08` DB persistence remains `"DEFERRED"` to Module `10`.  
> **Code Location**: [`backend/src/modules/teacher-dashboard/`](../../../../backend/src/modules/teacher-dashboard/)  
> **Existing Docs**: [`MODULE_1_OVERVIEW.md`](../../../../backend/docs/modules/MODULE_1_TEACHER_DASHBOARD/MODULE_1_OVERVIEW.md), [`Teacher_Dashboard_Complete_Design_Document_v1.0.md`](../../../../Teacher_Dashboard_Complete_Design_Document_v1.0.docx)

---

## 1. Module Overview (Section A)

Teacher Dashboard is the **central operational cockpit** for authenticated teachers upon signing in. It consolidates a teacher's immediate institutional context (assigned sections, current academic year, school timezone), daily and upcoming teaching schedule, lesson preparation work, pending assessment grading, and unread institutional alerts into fast, non-blocking endpoints.

### Strict Architectural Principle: Zero Duplicate Domain Ownership
Teacher Dashboard **MUST NEVER** create or own duplicate tables for timetable sessions, draft lessons, assessments, live classrooms, or notifications. It is a **pure read-model aggregation layer** (`0` new core database tables) that queries [`dashboard.repository.js`](../../../../backend/src/modules/teacher-dashboard/dashboard.repository.js) for Module 00 foundation context and delegates cross-domain reads through decoupled port adapters in `backend/src/modules/teacher-dashboard/adapters/`.

### Out of Scope
- Editing timetable entries, creating/publishing lessons, starting live classes, grading student submissions, or marking notifications read (owned respectively by Modules `03`, `04`, `05`, `06`, `08`).
- Admin analytics dashboards or school-wide operational reporting (`SCHOOL_ADMIN` is currently denied by `authorizeRole("TEACHER")` on all 5 routes).
- Dashboard widget customization (`TD-08`, deferred to `Module 10` `user_preferences`).

---

## 2. Existing Repository Analysis (Section B)

| Component | File Path | Verified Status | Observations |
| :--- | :--- | :--- | :--- |
| Routes | [`dashboard.routes.js`](../../../../backend/src/modules/teacher-dashboard/dashboard.routes.js) | Implemented | Mounts 6 `GET` routes (`/`, `/summary`, `/today`, `/upcoming`, `/pending-work`, `/alerts`) + `createTeacherDashboardRouter` DI seam; `TEACHER` RBAC enforced |
| Validators | [`dashboard.validator.js`](../../../../backend/src/modules/teacher-dashboard/dashboard.validator.js) | Implemented | Strict Zod validation (`/`, `/summary`, `/today`, `/upcoming`, `/pending-work`, `/alerts`); `BUG-TD-01`–`03` constraints fixed |
| Helpers | [`dashboard.helpers.js`](../../../../backend/src/modules/teacher-dashboard/dashboard.helpers.js) | Implemented | Pure TZ/calendar math, pagination, normalizers, deduplication, PII/path sanitization, derived `quickActions` |
| Controller | [`dashboard.controller.js`](../../../../backend/src/modules/teacher-dashboard/dashboard.controller.js) | Implemented | `createDashboardController(service)` DI seam; explicit `userId`, `unreadOnly === "true"`, removed premature limits, added `/summary` & `toDate` |
| Service | [`dashboard.service.js`](../../../../backend/src/modules/teacher-dashboard/dashboard.service.js) | Implemented | `Promise.allSettled` orchestrator + `getDashboardSummary` + `getTeacherDateContext`; throws `NotFoundError` for missing teacher |
| Repository | [`dashboard.repository.js`](../../../../backend/src/modules/teacher-dashboard/dashboard.repository.js) | Implemented | Queries live `schools.timezone` (`002_schools_timezone.sql`), `academic_years` (`ORDER BY end_date DESC, id DESC`), `teacher_assignments`, `sections`, `classes` |
| Adapters | [`adapters/{timetable,classroom,studio,assessment,notification,preferences}.adapter.js`](../../../../backend/src/modules/teacher-dashboard/adapters/timetable.adapter.js) | **Stubbed / Deferred** | Upstream `03`/`04`/`05`/`06`/`08` adapters return `"UNAVAILABLE"`; `preferences.adapter.js` provides validated `"DEFERRED"` defaults (`Module 10`) |
| Tests | [`dashboard.test.js`](../../../../backend/test/dashboard.test.js), [`test/teacher-dashboard/*`](../../../../backend/test/teacher-dashboard/dashboard.service.test.js) | Implemented (`81/81`) | Covers unit, validator, adapter, live MySQL repository, DI HTTP integration, `BUG-TD-01`–`08` regressions & DB outage `500` security |

---

## 3. Navigation Within Module 01 Documentation

| File | Scope |
| :--- | :--- |
| [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) | Data aggregation architecture, empty/timezone states, performance, remediation + live wiring sequence, learning explanations |
| [`FEATURES.md`](./FEATURES.md) | `TD-01`–`TD-10` feature specifications, dependencies, edge cases, acceptance criteria, and honest status |
| [`API_SPECIFICATION.md`](./API_SPECIFICATION.md) | Exact verified contracts for all 6 live endpoints vs Design Doc P1 candidates |
| [`DATABASE_AND_DATA_SOURCES.md`](./DATABASE_AND_DATA_SOURCES.md) | Authoritative SQL queries, upstream data source mapping, zero-table rule, applied `002_schools_timezone.sql` |
| [`SECURITY_AND_VALIDATION.md`](./SECURITY_AND_VALIDATION.md) | `TEACHER` RBAC, active teacher scoping, Zod schema enforcement, `CLIENT_TENANT_OVERRIDE`, failure degradation safety |
| [`TESTING_AND_ACCEPTANCE.md`](./TESTING_AND_ACCEPTANCE.md) | Verified `81/81` test suite coverage (`BUG-TD-01`–`08` regressions included) and full live upstream acceptance gates |
| [`TASK_BREAKDOWN.md`](./TASK_BREAKDOWN.md) | Completed remediation/TZ tasks (`TD-FIX-*`, `TD-TZ-01`) and pending upstream adapter wiring (`TD-WIRE-*`) |
| [`DEVELOPMENT_STATUS.md`](./DEVELOPMENT_STATUS.md) | Granular ground-truth ledger distinguishing completed core vs stubbed upstream capabilities |
