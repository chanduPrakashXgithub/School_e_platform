# Module 02 — My Classes & Students: API Specification (Planned)

> **Status**: **All Teacher Class/Student endpoints below are PLANNED (`Not Started`)**. Only the Module `00` foundation probe `GET /api/v1/classes/sections/:sectionId` currently exists in code.

---

## 1. Planned Endpoint Inventory (`module-02-my-classes-and-students.md`)

| Method & Canonical Path | Feature | Purpose | Design Doc Alias (`DOQ-014` Note) |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/teacher/classes` | `MC-01` | List distinct classes assigned to teacher with section/student counts | Design Doc used `/my-classes` |
| `GET /api/v1/teacher/classes/:classId` | `MC-03` | Class overview (sections, total enrolled students, subjects) | Part of `MCS-02` |
| `GET /api/v1/teacher/classes/:classId/sections` | `MC-02` | List assigned sections under `:classId` | Embedded in `/my-classes` |
| `GET /api/v1/teacher/classes/:classId/sections/:sectionId/subjects` | `MC-09` | Subjects teacher teaches in section (`teacher_subject_assignments`) | Extension |
| `GET /api/v1/teacher/sections/:sectionId/students` | `MC-04`, `MC-05`, `MC-06` | Paginated, searchable, filterable section student roster | Design Doc used `/sections/:sectionId/roster` |
| `GET /api/v1/teacher/students` | `MC-05`, `MC-06` | Global search across all teacher-authorized sections | Design Doc used `/students/search` |
| `GET /api/v1/teacher/students/:studentId` | `MC-07` | Privacy-filtered student profile (active section intersection check) | Matches Design Doc |
| `GET /api/v1/teacher/students/:studentId/academic-summary` | `MC-08` | Enrollment history + fault-tolerant summary from Assessments/Analytics/Attendance | Implementation Plan spec |

---

## 2. Authentication, Validation & Query Contracts

- **Middleware Chain**: `authenticate` -> `tenantContext` -> `authorizeRole("TEACHER")` *(confirm `SCHOOL_ADMIN` under `DOQ-014`)* -> `validate(...)` -> `requireTeacherSectionAssignment` (for `:sectionId` routes) or service-layer scope verification (for `:classId` / `:studentId` routes).
- **Common Query Filters (`validate`)**:
  - Pagination: `page` (int `>= 1`, default `1`), `limit` (int `1..100`, default `20`).
  - Academic Filter: `academicYearId`, `subjectId`, `classId` (positive integer strings `/^[1-9]\d*$/`).
  - Roster Filter: `enrollmentStatus` (`ACTIVE`, etc.), `search` (trimmed string max length bounded), `sortBy` (`rollNumber` | `name`).

---

## 3. Planned Error Codes

| HTTP | Code | Cause |
| :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Invalid ID param, unknown filter param, `limit > 100` |
| `401` | `AUTH_*` | Missing/expired token or inactive account/school |
| `403` | `CLIENT_TENANT_OVERRIDE` | Client sent `schoolId` |
| `403` | `SECTION_ASSIGNMENT_REQUIRED` | Teacher lacks active assignment to requested section |
| `404` | `NOT_FOUND` | Cross-school resource ID or nonexistent class/student outside school |
