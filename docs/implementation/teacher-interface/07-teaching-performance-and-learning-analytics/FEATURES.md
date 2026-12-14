# Module 07 — Teaching Performance & Learning Analytics: Feature Breakdown (`TA-01`–`TA-10`)

> **ID Authority**: [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx) (`TA-01`–`TA-10`). **All Statuses**: `Not Started`.

---

### `TA-01` — Analytics Overview
- Teacher-level performance & engagement summary across assigned sections/subjects for filtered date ranges (`[from, to]`), surfacing review queues and data freshness (`/teacher/analytics/overview`, `/metric-definitions`, `/data-status`).
### `TA-02` — Class Performance
- Class & section-level comparative distributions, completion ratios, pass/score bands, and intervention flags (`/classes`, `/classes/:classId/sections/:sectionId`).
### `TA-03` — Student Progress
- Individual student learning trajectory (`Demonstrated` / `Developing` / `Needs review`), assessment history, and participation/attendance context (`/sections/:sectionId/students`, `/students/:studentId`).
### `TA-04` — Topic Performance
- Curriculum topic/concept mastery breakdown & prioritized **concept-gap review queue** (`/topics`, `/topics/:topicId`, `/review-queue`) using attempt-pinned topic tags (`DOQ-011`).
### `TA-05` — Assessment Analytics
- Assignment-level item difficulty, score spread, response completion breakdown (`/assessments`, `/assessments/:assignmentId`). Consumes Module `06` directly.
### `TA-06` — Completion Analytics
- Track scheduled vs delivered Teaching Studio lessons and student assignment completion counts without treating mere file opens as conceptual mastery.
### `TA-07` — Attendance Analytics
- Integrate official student attendance metrics from the External Attendance domain (`DOQ-012`); degrades cleanly to `UNAVAILABLE` / `PARTIAL` until Attendance owner exists.
### `TA-08` — Participation Analytics
- Aggregate live classroom poll/activity participation ratios from Module `05` (`classroom_activity_responses`), deduplicated across reconnects.
### `TA-09` — Trend Analysis
- Multi-period longitudinal performance comparisons (`GET /teacher/analytics/trends`) preserving historical student enrollments & section membership at each historical period.
### `TA-10` — Acceptance Testing
- Automated tests validating metric formulas, `INSUFFICIENT_DATA` vs `NOT_ASSESSED` states, small-cohort rules, historical enrollment scoping, and cross-school/unassigned denial.
