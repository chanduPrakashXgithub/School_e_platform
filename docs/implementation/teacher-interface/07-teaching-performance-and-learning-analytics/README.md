# Module 07 — Teaching Performance & Learning Analytics

> **Module Code**: `07-teaching-performance-and-learning-analytics` (`TA-01`–`TA-10`)  
> **Implementation Status**: `Not Started`  
> **Design Baseline**: [`SCHOOL LEARNING PLATFORM.docx`](../../../../SCHOOL%20LEARNING%20PLATFORM.docx) (`Lines 16681–19616`) & [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx)

---

## 1. Module Overview (Section A)

Teaching Performance & Learning Analytics fulfills the platform's core educational mission by converting raw teaching, classroom participation, assessment, and attendance evidence into **transparent, explainable learning intelligence**. Rather than hiding students behind an unexplained percentage, every metric declares its exact formula, sample size (`denominator`), freshness timestamp, and **explicit sufficiency state** (`AVAILABLE`, `INSUFFICIENT_DATA`, `NOT_ASSESSED`, `PARTIAL`, `UNAVAILABLE`, `STALE`).

### Strict Anti-Duplication & Ownership Rules
- **Pure Read-Oriented Engine**: Reads authoritative records from Module `02` (enrollments/assignments), Module `04` (lesson schedules & topic mappings), Module `05` (live polls & activities), Module `06` (finalized `assessment_results`/`grades`/`responses`), and External Official Attendance (`DOQ-012`).
- **Never** copies raw grades, raw student submissions, or official attendance logs into analytics-owned master tables.
- Optional snapshot/metric registry tables (`analytics_metric_definitions`, `analytics_metric_snapshots`, `analytics_refresh_jobs`, `analytics_audit_logs`) are created **only if query profiling justifies cached read models**.

---

## 2. Existing Repository Analysis (Section B)

| Dependency / Requirement | Current State in Repo | Impact on Module 07 |
| :--- | :--- | :--- |
| Analytics Files & Tables | **0 files & 0 tables** exist | Entire module `Not Started` |
| Formal Assessment Grades (`Mod 06`) | `Not Started` | Blocks `TA-01`–`TA-05`, `TA-09` real mastery data |
| Live Poll Participation (`Mod 05`) | `Not Started` | Blocks `TA-08` participation signals |
| Official Attendance (`DOQ-012`) | **No Attendance owner in repo** | `TA-07` MUST return explicit `UNAVAILABLE` sufficiency cleanly until Attendance owner exists |
| Curriculum Topics (`DOQ-011`) | **Absent from `001` DB** | Required for `TA-04` Topic Performance heatmaps & gap queues |

---

## 3. Navigation Within Module 07 Documentation

| File | Coverage |
| :--- | :--- |
| [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) | 5 evidence categories, 7 metric definitions, sufficiency state engine, direct SQL vs optional snapshots |
| [`FEATURES.md`](./FEATURES.md) | Complete breakdown of `TA-01` through `TA-10` |
| [`API_SPECIFICATION.md`](./API_SPECIFICATION.md) | Planned endpoints (`/teacher/analytics/*`, `/metric-definitions`, `/data-status`, `/review-queue`, P1 `/exports`) |
| [`DATABASE_AND_DATA_SOURCES.md`](./DATABASE_AND_DATA_SOURCES.md) | Authoritative upstream reads vs optional `analytics_*` tables & historical membership queries |
| [`SECURITY_AND_VALIDATION.md`](./SECURITY_AND_VALIDATION.md) | Active/historical teacher scoping, unreleased result masking, small-N cohort privacy |
| [`TESTING_AND_ACCEPTANCE.md`](./TESTING_AND_ACCEPTANCE.md) | Sufficiency threshold tests, historical enrollment parity, zero un-evidenced scores (`TPLA-AT-01`–`25`) |
| [`TASK_BREAKDOWN.md`](./TASK_BREAKDOWN.md) | Incremental vertical implementation order from direct overview/class queries -> topic/trend/snapshots |
| [`DEVELOPMENT_STATUS.md`](./DEVELOPMENT_STATUS.md) | `Not Started` tracker & upstream gates (`Mod 02`, `Mod 06`, `DOQ-011`, `DOQ-012`) |
