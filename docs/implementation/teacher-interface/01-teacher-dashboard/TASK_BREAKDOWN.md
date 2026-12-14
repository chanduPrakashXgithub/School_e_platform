# Module 01 — Teacher Dashboard: Sequential Task Breakdown

> **Workflow Rule**: Follow the 21-step workflow in [`IMPLEMENTATION_WORKFLOW.md`](../IMPLEMENTATION_WORKFLOW.md) for every task below. Wait for approval before editing code.

---

## Phase A — Immediate Defect Remediation & Baseline Hardening (**Completed**)

| Task ID | Feature(s) | Description | Status | Target Files | Verification & Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TD-FIX-01` | `TD-05` (`BUG-TD-01`, `BUG-TD-02`) | Parse `unreadOnly === "true"` strictly as boolean; forward `{ unreadOnly, page, limit }` cleanly instead of capping `limit: 20` | **Completed** | `dashboard.controller.js`, `dashboard.service.js`, `test/teacher-dashboard/dashboard.{controller,service}.test.js` | Verified `?unreadOnly=false` & `?limit=50` / `?page=2` HTTP + service tests pass |
| `TD-FIX-02` | `TD-04` (`BUG-TD-03`) | Remove premature `limit: 50` pre-slicing; normalize, deduplicate, sanitize `actionPath`/PII, filter `category`/`priority`, then paginate with accurate metrics | **Completed** | `dashboard.controller.js`, `dashboard.service.js`, `dashboard.helpers.js`, `test/teacher-dashboard/*` | Verified >50 drafts + `category=ASSESSMENT_GRADING` returns all grading tasks |
| `TD-FIX-03` | `TD-01`, `TD-05`–`TD-09` (`BUG-TD-04`, `06`–`08`) | Pass explicit `userId` (`req.user.id`), throw `NotFoundError` when teacher missing, exclude cancelled/inactive slots, add `/summary`, `quickActions`, `classroom.adapter`, `preferences.adapter`, DI factories | **Completed** | `dashboard.{routes,controller,service,validator,helpers,repository}.js`, `adapters/{classroom,preferences}.adapter.js` | Verified across `npm test` (`81/81` passing) |

---

## Phase B — Institutional Timezone Support (`BUG-TD-05` — **Completed**)

| Task ID | Feature(s) | Description | Status | Files Modified / Created | Verification & Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TD-TZ-01` | `TD-01`, `TD-02`, `TD-03` | Applied `002_schools_timezone.sql` (`schools.timezone`), `dateStrings: ["DATE"]` in `pool.js`, deterministic `ORDER BY end_date DESC, id DESC` on `academic_years`, and `resolveSafeTimezone` / `getSchoolDate` / `addDaysIsoDate` in `dashboard.helpers.js` | **Completed** | `src/database/migrations/002_schools_timezone.sql`, `src/core/database/pool.js`, `dashboard.repository.js`, `dashboard.helpers.js`, `test/teacher-dashboard/dashboard.repository.test.js` | Live MySQL verification + non-IST/DST/invalid TZ tests pass |

---

## Phase C — Progressive Live Upstream Adapter Wiring (**Blocked on Modules 03–10**)

Implement each wiring task **only after the corresponding upstream module completes**:

| Task ID | Feature(s) | Description | Trigger Module Completed | Target Files | Verification & Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TD-WIRE-01` | `TD-02`, `TD-03` | Replace `timetable.adapter.js` stubs with live Module `03` timetable & exception service calls | Module `03` (`TC-01`–`TC-05`) | `adapters/timetable.adapter.js`, `test/teacher-dashboard/adapters.test.js`, `test/dashboard.test.js` | `sources.timetable = "OK"`, live scheduled classes & counts returned |
| `TD-WIRE-02` | `TD-03`, `TD-04` | Replace `studio.adapter.js` stubs with live Module `04` draft count, draft task feed, and upcoming `lesson_schedules` readiness | Module `04` (`TS-01`, `TS-12`) | `adapters/studio.adapter.js`, tests | `sources.teachingStudio = "OK"`, `draftLessons` count & `LESSON_PREPARATION` tasks populated |
| `TD-WIRE-03` | `TD-02`, `TD-01` | Replace `classroom.adapter.js` stub with live Module `05` `classroom_sessions` completed count | Module `05` (`LC-02`, `LC-10`) | `adapters/classroom.adapter.js`, tests | `completedClasses` switches from `null` to real count (`0+`) |
| `TD-WIRE-04` | `TD-04`, `TD-01` | Replace `assessment.adapter.js` stubs with live Module `06` pending grading submissions/evaluations | Module `06` (`AM-11`, `AM-12`) | `adapters/assessment.adapter.js`, tests | `sources.assessment = "OK"`, `pendingGrading` & `ASSESSMENT_GRADING` feed live |
| `TD-WIRE-05` | `TD-05`, `TD-01` | Replace `notification.adapter.js` stubs with live Shared `notifications` unread count & inbox queries | Module `08` (`CN-01`) / Notification Core | `adapters/notification.adapter.js`, tests | `sources.notifications = "OK"`, live unread counts & alerts returned |
| `TD-DEFER-01` | `TD-08` | Wire `preferences.adapter.js#resolveDashboardPreferences` to `user_preferences` once Module `10` (`PS-05`) exists | Module `10` (`PS-05`) | `adapters/preferences.adapter.js`, `src/modules/profile/*` *(provisional)* | Widget configuration persists across logins |
