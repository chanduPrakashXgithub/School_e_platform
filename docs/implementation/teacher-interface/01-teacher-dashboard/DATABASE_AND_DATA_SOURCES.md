# Module 01 — Teacher Dashboard: Database & Authoritative Data Sources

> **Rule**: Module 01 introduces **ZERO domain master tables**. It reads directly from Module 00 core tables (`dashboard.repository.js`) and projects read models from peer modules via adapters.

---

## 1. Live MySQL Tables Queried Directly (`dashboard.repository.js`)

| Table | Verified Live Columns Used | Constraints & Indexes Supporting Dashboard |
| :--- | :--- | :--- |
| `users` | `id`, `school_id`, `name`, `email`, `role`, `is_active` | `PRIMARY KEY (id)`, `UNIQUE (school_id, id)`, `idx_users_school_active` |
| `schools` | `id`, `name`, `code`, `timezone`, `is_active` *(Added `timezone` in `002_schools_timezone.sql` -> resolves `DOQ-007`)* | `PRIMARY KEY (id)` |
| `academic_years` | `id`, `school_id`, `name`, `start_date`, `end_date`, `is_current` | `UNIQUE uq_academic_year_school_id (school_id, id)` |
| `teacher_assignments` | `id`, `school_id`, `teacher_id`, `section_id`, `is_active`, `start_date`, `end_date` | `idx_teacher_assignment_lookup (school_id, teacher_id, section_id, is_active)`, composite FKs |
| `sections` | `id`, `school_id`, `class_id`, `academic_year_id`, `name` | `UNIQUE uq_sections_school_id (school_id, id)`, composite FKs |
| `classes` | `id`, `school_id`, `name`, `display_order` | `UNIQUE uq_classes_school_id (school_id, id)` |

### Tenant & Teacher Scoping Invariant
Every query in `dashboard.repository.js` binds:
- `school_id = req.context.schoolId` (never from request parameters)
- `teacher_id = req.user.teacherId` (strictly `users.id` verified via JWT + active DB check)
- `is_active = 1` + date window `(start_date IS NULL OR start_date <= ?) AND (end_date IS NULL OR end_date >= ?)`

---

## 2. Authoritative Upstream Data Sources (Adapter Mapping)

| Upstream Module | Adapter File | Adapter Methods (Verified Names) | Future Authoritative Tables Read (Owned Elsewhere) |
| :--- | :--- | :--- | :--- |
| **Module 03: Timetable & Calendar** | `adapters/timetable.adapter.js` | `getDailySchedule`, `getUpcomingSchedule`, `getTodayMetrics` | `timetable_entries`, `timetable_exceptions`, `calendar_events` |
| **Module 04: Teaching Studio** | `adapters/studio.adapter.js` | `getLessonMetrics`, `getRecentDrafts` | `lessons`, `lesson_versions`, `lesson_schedules` |
| **Module 05: Live Classroom** | [`classroom.adapter.js`](../../../../backend/src/modules/teacher-dashboard/adapters/classroom.adapter.js) | `getTodaySessionMetrics()` (returns `UNAVAILABLE` until Module 05 is built) | `classroom_sessions` (`status = 'COMPLETED'`) |
| **Module 10: Profile & Settings** | [`preferences.adapter.js`](../../../../backend/src/modules/teacher-dashboard/adapters/preferences.adapter.js) | `validateDashboardPreferences()` + `resolveDashboardPreferences()` (`DEFERRED` default fallback) | `user_preferences` (deferred to Module 10; validated in-memory against `dashboardPreferencesSchema`) |
| **Module 06: Assessment Mgmt** | `adapters/assessment.adapter.js` | `getGradingMetrics`, `getPendingGradingTasks` | `assessments`, `assessment_assignments`, `assessment_submissions`, `assessment_grades` |
| **Module 08 / Notification Core** | `adapters/notification.adapter.js` | `getUnreadCount`, `getRecentAlerts` | `notifications` (`recipient_user_id = req.user.userId AND school_id = ?`) |

---

## 3. Query Optimization Guidelines (`TD-09`)

1. **No Per-Section N+1 Queries**: Always batch across `assignedSections` using `INNER JOIN teacher_assignments` on `section_id` + `school_id` (`WHERE ta.school_id = ? AND ta.teacher_id = ? AND ta.is_active = 1`), rather than looping queries per `sectionId`.
2. **Database-Side Counts & Slicing**: When wiring Modules `03`/`04`/`06`/`08`, compute `COUNT(*)` aggregates and sorted `LIMIT`/`OFFSET` windows directly in MySQL instead of fetching full lists and slicing at `limit: 20` or `50` in Node memory (`BUG-TD-02`, `BUG-TD-03`).
3. **Zero Premature Caching**: Only add in-memory or Redis short-TTL dashboard summary caching if live SQL EXPLAIN benchmarks exceed latency budgets under concurrency.

---

## 4. Applied Core Dependency Migration & Connection Hardening

- **`DOQ-007` Resolved**: Applied [`002_schools_timezone.sql`](../../../../backend/src/database/migrations/002_schools_timezone.sql) (`ALTER TABLE schools ADD COLUMN timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata' AFTER address`) and updated [`pool.js`](../../../../backend/src/core/database/pool.js) with `dateStrings: ["DATE"]` so SQL `DATE` columns (`academic_years`, `teacher_assignments`) serialize without host-timezone drift.
- No Teacher Dashboard-owned domain tables are created; authoritative entities remain with Modules `03`/`04`/`05`/`06`/`08`/`10`.
