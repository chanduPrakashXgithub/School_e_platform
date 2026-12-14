# Module 01 — Teacher Dashboard: Implementation Plan & Architecture

> **Status Update**: Core remediation (`BUG-TD-01`–`BUG-TD-08`) and institutional timezone support (`002_schools_timezone.sql` + `pool.js` `dateStrings`) are **Complete**. Remaining implementation work is limited cleanly to progressive adapter wiring (`TD-WIRE-*`) as Modules `03`, `04`, `05`, `06`, `08`, and `10` are built.

---

## 1. Dashboard Data Aggregation Architecture (Section D & M)

### 1.1 Port-Adapter Isolation (`Promise.allSettled`)
Rather than issuing massive cross-domain JOIN queries or hard-importing incomplete services, `dashboard.service.js` executes:
1. **Base Teacher & Institutional Context (`dashboard.repository.js`)**: Single-round-trip relational read fetching active teacher profile (`users`), active school including `timezone` (`schools`), current `academic_years` (`ORDER BY end_date DESC, id DESC LIMIT 1`), and active assigned `sections` joined with `classes`. Missing teacher profile throws `NotFoundError`.
2. **Parallel Adapter Fan-Out (`Promise.allSettled`)**:
   - `timetable.adapter.js`: `getTodayMetrics`, `getDailySchedule`, `getUpcomingSchedule` (Module `03`)
   - `classroom.adapter.js`: `getTodaySessionMetrics` (Module `05`)
   - `studio.adapter.js`: `getLessonMetrics`, `getRecentDrafts` (Module `04`)
   - `assessment.adapter.js`: `getGradingMetrics`, `getPendingGradingTasks` (Module `06`)
   - `notification.adapter.js`: `getUnreadCount`, `getRecentAlerts` (Shared Notification Core / Module `08`)
   - `preferences.adapter.js`: `resolveDashboardPreferences`, `validateDashboardPreferences` (Schema-validated default resolver; persistence deferred to Module `10`)
3. **Graceful Degradation (`UNAVAILABLE` / `DEGRADED`)**: If any adapter is unimplemented (`reason: "UPSTREAM_MODULE_NOT_IMPLEMENTED"`) or rejects at runtime, `assembleDashboard` and `getDashboardSummary` set only that summary metric to `null`, return `[]` for that section feed, and surface explicit per-source health inside `data.sources`:
   ```json
   "sources": {
     "timetable": "UNAVAILABLE",
     "teachingStudio": "UNAVAILABLE",
     "assessment": "UNAVAILABLE",
     "notifications": "UNAVAILABLE"
   }
   ```
   **Why This Matters (Learning Note)**: Returning `null` + `"UNAVAILABLE"` is fundamentally different from returning `0` + `"OK"`. Returning `0` when Timetable or Grading is offline would mislead a teacher into thinking they have zero classes or zero ungraded exams!

---

## 2. Dashboard-Specific Technical Requirements

### 2.1 Authoritative Source Ownership Rules
| Dashboard Widget / Metric | Authoritative Owner | Current Live Source | Target Adapter Wiring |
| :--- | :--- | :--- | :--- |
| `teacher`, `academicYear`, `assignedSections` | Module `00` (`users`, `academic_years`, `teacher_assignments`, `sections`, `classes`) | Live MySQL via `dashboard.repository.js` | Already live |
| `schoolTimezone` | Module `00` (`schools.timezone` via `002_schools_timezone.sql`) | Live MySQL `schools.timezone` via `dashboard.repository.js` | Validated by `resolveSafeTimezone` (default `"Asia/Kolkata"`) |
| `todayClasses` list & count | Module `03` Timetable (`timetable_entries`, `timetable_exceptions`) | Stub `timetable.adapter.js` (`CANCELLED`/`isActive:false` filtering live) | Call Module `03` timetable service |
| `completedClasses` count | Module `05` Live Classroom (`classroom_sessions`) | Stub [`classroom.adapter.js`](../../../../backend/src/modules/teacher-dashboard/adapters/classroom.adapter.js) | Wire Module `05` session completion metrics |
| `upcomingClasses` list & count | Module `03` + Module `04` (`lesson_schedules` overlay) | Stub `timetable.adapter.js` + `studio.adapter.js` | Wire Module `03` horizon service + scheduled lesson flag |
| `draftLessons` & lesson prep tasks | Module `04` Teaching Studio (`lessons`) | Stub `studio.adapter.js` | Call Module `04` lesson draft query (`status = 'DRAFT'`) |
| `pendingGrading` & grading tasks | Module `06` Assessment Management (`assessment_submissions`/`grades`) | Stub `assessment.adapter.js` | Call Module `06` pending grading queue service |
| `unreadNotifications` & alerts feed | Shared Notification Core / Module `08` (`notifications`) | Stub `notification.adapter.js` (`unreadOnly === "true"`, explicit `userId`, non-mutating) | Call Shared Notification inbox query (`recipient_user_id = req.user.id`) |
| `quickActions` & `preferences` | Teacher Dashboard (`TD-06`) / Module `10` (`TD-08`) | Derived `buildQuickActions` live + [`preferences.adapter.js`](../../../../backend/src/modules/teacher-dashboard/adapters/preferences.adapter.js) safe defaults | Wire Module `10` `user_preferences` persistence |

### 2.2 Time Zone Considerations (`BUG-TD-05` & `DOQ-007` Resolved)
- **Today (`date`) Derivation**: When client omits `?date=YYYY-MM-DD`, [`dashboard.helpers.js`](../../../../backend/src/modules/teacher-dashboard/dashboard.helpers.js) calculates "today" in the **school's IANA timezone** (`resolveSafeTimezone` + `getSchoolDate` via `Intl.DateTimeFormat('en-CA', { timeZone })`), **never** the UTC server clock (`new Date().toISOString().slice(0,10)`) and **never** a teacher's personal UI preference.
- **Database DATE Serialization**: [`pool.js`](../../../../backend/src/core/database/pool.js) enables `dateStrings: ["DATE"]`, and [`002_schools_timezone.sql`](../../../../backend/src/database/migrations/002_schools_timezone.sql) adds `schools.timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata'`, ensuring exact `YYYY-MM-DD` strings and multi-region accuracy across all MySQL queries.

### 2.3 Empty States vs Unavailable States
1. **Unassigned Teacher (0 active `teacher_assignments`)**: Returns HTTP `200 OK` (`assignedSections: []`, `hasAssignedSections: false`, section-bound `quickActions` disabled); missing `users` / inactive profile throws `NotFoundError` (`404`).
2. **Assigned Teacher on Holiday / Weekend**: Once Module `03` is wired, returns `200 OK`, `sourceStatus: "OK"`, `classes: []`, `metrics.todayClasses: 0` (distinct from `"UNAVAILABLE"` + `null`).
3. **Zero Pending Work / Zero Unread Alerts**: Once Modules `04`/`06`/`08` are wired, returns `200 OK`, `sourceStatus: "OK"`, empty arrays `[]`, numeric `0` metrics.

### 2.4 Query Optimization & Pagination Design (`BUG-TD-02` & `BUG-TD-03` Fixed)
- **Resolved Design**:
  - Removed hardcoded `limit: 20` on alerts and `limit: 50` pre-slicing on pending work.
  - `getAlerts` forwards full `{ userId, unreadOnly: unreadOnly === "true", page, limit }`; `getPendingTasks` merges `studio` + `assessment` tasks, removes duplicates via `deduplicateAndSortTasks`, validates internal `actionPath` / strips student PII, filters by `category`/`priority` **before** `paginateItems`, and computes independent `metrics`.
  - Added dedicated `getDashboardSummary` (`GET /api/v1/teacher/dashboard/summary`) returning metrics without heavy list arrays, plus lightweight `getTeacherDateContext` for `/upcoming`, deterministic `ORDER BY end_date DESC, id DESC LIMIT 1` for `academic_years`, and `dashboard.helpers.js` pure functions.

---

## 3. Feature Progression Sequence (Core Done -> Progressive Wiring Remaining)

1. **Step 1 — Remediation Patch**: **COMPLETED** (`BUG-TD-01`–`BUG-TD-08` fixed; `/summary`, `quickActions`, `preferences.adapter`, `classroom.adapter`, `dashboard.helpers`, DI factories & tests verified).
2. **Step 2 — Timezone Readiness**: **COMPLETED** (`002_schools_timezone.sql` applied; `pool.js` `dateStrings: ["DATE"]`; `dashboard.repository.js` + `dashboard.helpers.js` live & tested).
3. **Step 3 — Progressive Adapter Replacement (Pending Upstream Modules)**:
   - After `Module 03`: wire `timetable.adapter.js` -> live `TD-02` & `TD-03` schedule slots.
   - After `Module 04`: wire `studio.adapter.js` -> live `TD-03` lesson prep readiness & `TD-04` drafts.
   - After `Module 05`: wire `classroom.adapter.js` -> live `completedClasses` (`TD-02`).
   - After `Module 06`: wire `assessment.adapter.js` -> live `TD-04` pending grading tasks & `pendingGrading` badge.
   - After `Module 08`/Notification Core: wire `notification.adapter.js` -> live `TD-05` unread/read alerts.
   - After `Module 10`: wire `preferences.adapter.js` persistence -> `user_preferences` (`TD-08`).
