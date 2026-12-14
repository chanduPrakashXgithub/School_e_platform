# Module 01 — Teacher Dashboard: Detailed Feature Breakdown (`TD-01`–`TD-10`)

> **ID Authority**: [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx) (`TD-01`–`TD-10`).  
> **Code Reality Check**: All core Teacher Dashboard endpoints, validators, repository queries, `002_schools_timezone.sql`, pure helpers (`dashboard.helpers.js`), and `BUG-TD-01`–`BUG-TD-08` fixes are implemented and verified. Upstream domain modules (`03`, `04`, `05`, `06`, `08`) remain unbuilt (`"UNAVAILABLE"` adapters), and preference persistence (`TD-08`) remains `"DEFERRED"` to Module `10`.

---

### `TD-01` — Dashboard Overview
- **Description**: Aggregate institutional context (teacher, school timezone, current academic year, active section assignments) and top-level KPI summary cards (`todayClasses`, `completedClasses`, `upcomingClasses`, `pendingTasks`, `unreadNotifications`, `draftLessons`, `pendingGrading`) plus per-source health indicators.
- **User Workflow**: Teacher logs in -> frontend loads `/dashboard` -> backend returns institutional metadata, KPI metrics (`null` if source offline), preview slices, and source health flags.
- **Backend Responsibilities**: Validate optional `date` & `upcomingDays`; load active `teacher_assignments`; orchestrate adapter metric calls via `Promise.allSettled`.
- **Database Operations**: Read `users`, `schools`, `academic_years`, `teacher_assignments`, `sections`, `classes` (`WHERE school_id = ? AND teacher_id = ?`).
- **API Operations**: `GET /api/v1/teacher/dashboard`.
- **Authorization / Validation**: `TEACHER` role only; strict Zod query schema.
- **Dependencies**: Module `00` (live), `TD-02`–`TD-05` adapters (upstream).
- **Edge Cases**: Teacher with `0` active assignments (`200 OK`, empty assigned sections); no current `academic_years` row (`academicYear: null`); partial upstream timeout.
- **Acceptance Criteria**: Single request completes with live `teacher`, `academicYear`, `schoolTimezone`, accurate numeric/null metrics distinguishing `0` from `UNAVAILABLE`, zero tenant leakage; missing teacher throws `404 NotFoundError`.
- **Status**: `Verified Complete (Core Context)` / `Blocked on Upstream Counts` (`completedClasses` via `classroom.adapter.js`; KPI counts return `null` until Modules `03`/`04`/`05`/`06`/`08` wire adapters).

### `TD-02` — Today's Classes
- **Description**: Return the teacher's assigned sections and scheduled teaching sessions for the target date (defaulting to current date in school timezone), plus live session completion counts.
- **User Workflow**: Teacher checks today's schedule card or opens "Today" view to launch Studio prep or Live Classroom.
- **Backend Responsibilities**: Compute school-local date via `schools.timezone`; fetch active sections (`dashboard.repository.js`); merge `timetable.adapter.getDailySchedule` + `getTodayMetrics` + `classroom.adapter.getTodaySessionMetrics`; exclude `CANCELLED`/`isActive: false` items and sort chronologically (`normalizeScheduleItems`).
- **Database Operations**: Base repository context + Module `03` timetable/exception read + Module `05` `classroom_sessions` count.
- **API Operations**: `GET /api/v1/teacher/dashboard/today`.
- **Authorization / Validation**: `TEACHER` role; strict `?date=YYYY-MM-DD` validation rejecting invalid calendar dates like `2026-02-30`.
- **Dependencies**: `Module 03` (Timetable), `Module 05` (Live Classroom for `completedClasses`), `schools.timezone` (`002_schools_timezone.sql` applied).
- **Edge Cases**: Holiday/exception cancellations; school TZ crossing UTC midnight; substitute teacher time-bounded assignment (`start_date`/`end_date`).
- **Acceptance Criteria**: Real schedule occurrences ordered chronologically by period/start time in school TZ; accurate `sourceStatus`; unassigned sections & cancelled slots excluded.
- **Status**: `Blocked` on Module `03` & `Module 05` (Timezone, `classroom.adapter.js`, filtering, sorting & `assignedSections` complete and verified).

### `TD-03` — Upcoming Lessons
- **Description**: Paginated horizontal look-ahead (`days` `1..30`, default `7`) of upcoming teaching commitments and their lesson preparation/publishing status.
- **User Workflow**: Teacher reviews next 7–30 days to spot scheduled slots missing a published `lesson_version`.
- **Backend Responsibilities**: Resolve lightweight TZ via `getTeacherDateContext()`, compute inclusive `[fromDate, toDate]`, query `timetable.adapter.getUpcomingSchedule` + `studio.adapter`, exclude cancelled/inactive slots, sort, and paginate.
- **Database Operations**: Minimal school timezone query + Module `03` timetable occurrences + Module `04` `lesson_schedules`/`lessons`.
- **API Operations**: `GET /api/v1/teacher/dashboard/upcoming`.
- **Validation**: `fromDate` (`YYYY-MM-DD`), `days` (`1..30`), `page` (`>= 1`), `limit` (`1..50`).
- **Dependencies**: `Module 03` (Timetable), `Module 04` (Teaching Studio).
- **Edge Cases**: Multi-month/year boundaries (`2026-12-30` + `7 days`), empty future horizon during school break, page beyond `totalPages`.
- **Acceptance Criteria**: Exact `[fromDate, toDate]` range bounding, stable chronological pagination metadata (`total`, `totalPages`, `hasNextPage`, `hasPreviousPage`), accurate prep badges.
- **Status**: `Blocked` on Module `03` & `Module 04` (Core endpoint, `toDate`, cancelled filtering, `getTeacherDateContext` & pagination verified).

### `TD-04` — Pending Work
- **Description**: Normalized operational queue aggregating unfinished lesson drafts (`LESSON_PREPARATION`) and ungraded/pending assessments (`ASSESSMENT_GRADING`) prioritized by urgency.
- **User Workflow**: Teacher inspects pending tasks widget or full queue, filtering by `category` (`ASSESSMENT_GRADING` | `LESSON_PREPARATION`) or `priority` (`HIGH` | `MEDIUM` | `LOW`).
- **Backend Responsibilities**: Fetch studio drafts + assessment grading tasks; normalize (`normalizeDraftTasks`, `normalizeGradingTasks`), deduplicate (`deduplicateAndSortTasks`), sanitize internal `actionPath` & strip student PII; filter by `category`/`priority` **before** pagination slicing (`BUG-TD-03` resolved).
- **Database Operations**: Module `04` (`lessons` `DRAFT`) + Module `06` (`assessment_submissions` pending grading).
- **API Operations**: `GET /api/v1/teacher/dashboard/pending-work`.
- **Dependencies**: `Module 04`, `Module 06`.
- **Edge Cases**: Tested with >50 lesson drafts + grading tasks; safe handling when external/unsafe `actionPath` or PII fields appear in upstream payloads; partial availability (`studio` OK + `assessment` UNAVAILABLE -> `DEGRADED`).
- **Acceptance Criteria**: Filtering by `category=ASSESSMENT_GRADING` returns true grading tasks even when >50 lesson drafts exist; exact metric counts (`draftLessons`, `pendingGrading`) independent of current page slice.
- **Status**: `Blocked` on Module `04` & `Module 06` (`BUG-TD-03`, deduplication, sanitization & pagination verified).

### `TD-05` — Alerts & Notifications
- **Description**: Retrieve teacher-targeted unread/recent operational alerts and institutional notifications for the dashboard alert drawer.
- **User Workflow**: Teacher checks unread badge count and opens recent alerts (`unreadOnly=true` by default, or `unreadOnly=false` to inspect already-read items).
- **Backend Responsibilities**: Call `notification.adapter.getUnreadCount` and `getRecentAlerts({ schoolId, userId: req.user.id, unreadOnly: unreadOnly === "true", page, limit })`. `BUG-TD-01`, `BUG-TD-02`, and `BUG-TD-04` resolved; read-only `GET` guarantees non-mutation of `isRead`.
- **Database Operations**: Shared `notifications` table (`WHERE school_id = ? AND recipient_user_id = ?`). Read-only here; marking alerts read lives in Module `08` (`CN-03`).
- **API Operations**: `GET /api/v1/teacher/dashboard/alerts`.
- **Dependencies**: Shared Notification Core / `Module 08`.
- **Edge Cases**: `unreadOnly="false"` vs `"true"`, `?limit=50&page=2` over >20 items, explicit `userId` vs `teacherId`, non-mutation of `isRead` on GET.
- **Acceptance Criteria**: `?unreadOnly=false` returns both read and unread alerts; `?limit=50&page=2` paginates cleanly; unread count stays accurate regardless of page/filter.
- **Status**: `Blocked` on Module `08` / Shared Notification Core (`BUG-TD-01`, `BUG-TD-02`, `BUG-TD-04` fixes verified).

### `TD-06` — Quick Actions
- **Description**: Derive contextual navigation shortcut eligibility (`buildQuickActions`) with strict internal path validation (`isSafeInternalActionPath`) gated on active section assignments (`hasAssignedSections`).
- **Backend Responsibilities**: Exposed inside `GET /api/v1/teacher/dashboard` and `GET /api/v1/teacher/dashboard/summary` `quickActions` field (zero standalone endpoints; RBAC enforced at targets).
- **Acceptance Criteria**: Verified across unit & HTTP tests (`hasAssignedSections = true` enables section-dependent actions; `false` disables them).
- **Status**: `Verified Complete`.

### `TD-07` — Dashboard Summary
- **Description**: Consolidated single-call overview (`GET /api/v1/teacher/dashboard`) plus dedicated lightweight metric-only path (`GET /api/v1/teacher/dashboard/summary`) orchestrating adapters via `Promise.allSettled`.
- **API Operations**: `GET /api/v1/teacher/dashboard` & `GET /api/v1/teacher/dashboard/summary`.
- **Acceptance Criteria**: Failure of 1–5 adapters yields HTTP `200`, live `teacher` + `academicYear` + `schoolTimezone`, `sources` status map, and partial data from healthy adapters; `/summary` omits list arrays completely.
- **Status**: `Verified Complete (Shell & /summary Route)` / `Full Metrics Pending Upstream`.

### `TD-08` — Dashboard Preferences
- **Description**: User-configurable dashboard widget layout/visibility preferences with strict Zod validation (`dashboardPreferencesSchema`) and safe defaults (`DEFAULT_DASHBOARD_PREFERENCES`) in [`preferences.adapter.js`](../../../../backend/src/modules/teacher-dashboard/adapters/preferences.adapter.js).
- **Status**: `Deferred` — DB persistence (`user_preferences`) deferred to Module `10` (`PS-05`); schema validator & `"DEFERRED"` default resolution live and tested.

### `TD-09` — Dashboard Performance
- **Description**: Single-query teacher context retrieval, `getTeacherDateContext` TZ lookup for `/upcoming`, count-only `/summary`, parallel `Promise.allSettled`, bounded pagination, deterministic `ORDER BY end_date DESC, id DESC`, and `pool.js` `dateStrings: ["DATE"]`.
- **Status**: `Verified Complete (Core Paths)` — multi-table SQL `EXPLAIN` benchmarks wait for live upstream tables in Modules `03`–`08`.

### `TD-10` — Acceptance Testing
- **Description**: Automated verification across validators, adapters, service degradation, live MySQL repository queries, DI HTTP endpoints, RBAC, tenant isolation, DB outage `500` non-leakage, timezone rollover, and regression suites.
- **Status**: `Verified Complete (Core & Adapter Contracts)` — `81/81` tests passing in latest `npm test` (`0` failures, `0` skipped); live cross-module tests wait for upstream wiring.
