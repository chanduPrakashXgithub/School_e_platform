# Module 07 — Teaching Performance & Learning Analytics: Database & Data Sources

> **Live Schema Status**: **0 Analytics tables exist in MySQL today.** Initial architecture prioritizes direct read queries over optional materialized tables.

---

## 1. Authoritative Upstream Data Sources (Read-Only Consumers)

| Source Domain | Tables Read | Usage in Analytics |
| :--- | :--- | :--- |
| **Module `00` & `02`** | `academic_years`, `classes`, `sections`, `subjects`, `users`, `teacher_assignments`, `teacher_subject_assignments`, `student_enrollments` | Cohort denominators, active/historical teacher scope |
| **Module `04`** | `lessons`, `lesson_versions`, `lesson_schedules` | Scheduled vs delivered content context (`TA-06`) |
| **Module `05`** | `classroom_sessions`, `classroom_session_participants`, `classroom_activity_instances`, `classroom_activity_responses` | Poll & live classroom participation (`TA-08`) |
| **Module `06`** | `assessments`, `assessment_versions`, `assessment_version_topics`, `assessment_assignments`, `assessment_attempts`, `assessment_grades`, `assessment_results` | Formal mastery scores, completion rates, topic mastery (`TA-01`–`TA-05`) |
| **External Curriculum (`DOQ-011`) & Attendance (`DOQ-012`)** | `curriculum_topics`, `attendance_records` | Topic labels & official attendance rate (`TA-04`, `TA-07`) |

---

## 2. Optional Derived Tables (Create Only When Profiling Justifies — `Not Migrated`)

1. `analytics_metric_definitions` — Registry of metric formulas (`metric_key`, `version`, `definition_json`, `status`)
2. `analytics_metric_snapshots` — Cached section/topic/student aggregates tagged with freshness & sample size
3. `analytics_refresh_jobs` — Async recomputation queue status
4. `analytics_audit_logs` — Access/export audit records

**Strict Prohibition**: NEVER create duplicate `student_scores`, `analytics_grades`, or `analytics_attendance` tables holding mutable copies of upstream truth.
