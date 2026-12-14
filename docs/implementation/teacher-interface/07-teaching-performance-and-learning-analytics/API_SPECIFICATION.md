# Module 07 — Teaching Performance & Learning Analytics: API Specification (Planned)

> **Status**: **All endpoints PLANNED (`Not Started`)** per `SCHOOL LEARNING PLATFORM.docx` Sec 9 (`Lines 18515–18845`). Base prefix `/api/v1`.

---

## 1. Planned Endpoint Inventory (`TA-01`–`TA-09`)

| Method & Path | Feature(s) | Purpose |
| :--- | :--- | :--- |
| `GET /api/v1/teacher/analytics/overview` | `TA-01` | Teacher-scoped summary across `[from, to]`, KPIs + sufficiency indicators |
| `GET /api/v1/teacher/analytics/classes` | `TA-02` | Section/class rollups for teacher's authorized classes |
| `GET /api/v1/teacher/analytics/classes/:classId/sections/:sectionId` | `TA-02`, `TA-05` | Deep section performance breakdown |
| `GET /api/v1/teacher/analytics/classes/:classId/sections/:sectionId/students` | `TA-03` | Paginated per-student analytics table inside authorized section |
| `GET /api/v1/teacher/analytics/students/:studentId` | `TA-03`, `TA-07`, `TA-08` | Detailed evidence-backed student learning profile |
| `GET /api/v1/teacher/analytics/topics` & `.../:topicId` | `TA-04` | Topic mastery rollups & concept performance drill-down |
| `GET /api/v1/teacher/analytics/assessments` & `.../:assignmentId` | `TA-05` | Formal assessment distributions & question analytics |
| `GET /api/v1/teacher/analytics/review-queue` | `TA-04`, `TA-06` | Prioritized students/topics marked `Needs review` |
| `GET /api/v1/teacher/analytics/trends` | `TA-09` | Period-over-period progression series |
| `GET /api/v1/teacher/analytics/metric-definitions` & `.../data-status` | `TA-01` | Transparent formula docs, thresholds & upstream source freshness |
| `POST` / `GET` `/api/v1/teacher/analytics/exports/:exportId?` | *(P1 Deferred)* | Asynchronous teacher analytics exports |
| `GET /api/v1/admin/subject-analytics/*` | *(P1 Out of Teacher UI)* | Content/Subject Admin rollups (`DOQ-011`) |

---

## 2. Common Query Parameters & Degradation Semantics

- **Filters**: `from`, `to` (`YYYY-MM-DD`, bounded max horizon), `academicYearId`, `classId`, `sectionId`, `subjectId`, `topicId`.
- **Degraded Availability**: Never returns HTTP `500` simply because Attendance (`DOQ-012`) or Live Classroom (`Mod 05`) lacks records — returns `200 OK` with `sufficiencyStatus: "UNAVAILABLE"` / `"NOT_ASSESSED"`.
