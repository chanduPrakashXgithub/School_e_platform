# Module 02 — My Classes & Students: Detailed Feature Breakdown (`MC-01`–`MC-10`)

> **ID Authority**: [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx) & [`module-02-my-classes-and-students.md`](../../../../backend/docs/modules/module-02-my-classes-and-students.md).  
> **All 10 Features Status**: `Not Started`

---

### `MC-01` — Assigned Classes
- **Description**: Retrieve distinct classes (grades) assigned to the authenticated teacher for the active (or filtered) academic year, including section count and student totals.
- **Workflow**: Teacher opens "My Classes" -> backend resolves `teacher_assignments` (`is_active = 1`, effective dates) joined to `sections`, `classes`, `teacher_subject_assignments`, and active `student_enrollments` counts -> returns paginated list.
- **Database**: `teacher_assignments`, `sections`, `classes`, `academic_years`, `student_enrollments`, `teacher_subject_assignments`.
- **API**: `GET /api/v1/teacher/classes`.
- **Authorization & Edge Cases**: `TEACHER` (`SCHOOL_ADMIN` policy confirm `DOQ-014`); `0` assignments returns `200 []`; inactive/expired assignments excluded.

### `MC-02` — Assigned Sections
- **Description**: Retrieve authorized sections within a specific `classId` for the authenticated teacher.
- **API**: `GET /api/v1/teacher/classes/:classId/sections`.
- **Authorization & Edge Cases**: Teacher not assigned to any section in `:classId` -> `403` or `404` per anti-enumeration policy (`module-02` Sec 5.1); verify `:classId` belongs to `req.context.schoolId`.

### `MC-03` — Class Overview
- **Description**: Aggregate class-level academic overview (class name, academic year, assigned section summaries, aggregate enrolled student count, and subjects taught in that class).
- **API**: `GET /api/v1/teacher/classes/:classId`.
- **Authorization**: Active assignment in at least one section of `:classId` within `school_id`.

### `MC-04` — Student Roster
- **Description**: Retrieve paginated list of enrolled students inside an authorized `:sectionId` (`roll_number`, student user identity, admission number, enrollment status).
- **API**: `GET /api/v1/teacher/sections/:sectionId/students`.
- **Authorization & Validation**: `requireTeacherSectionAssignment` enforces active `(school_id, teacher_id, section_id)`; defaults to `ACTIVE` enrollment status in current academic year.

### `MC-05` — Student Search
- **Description**: Search enrolled students across all sections assigned to the teacher (or within `:sectionId`) by name, admission number, or roll number.
- **API**: `GET /api/v1/teacher/students?search=...` and `?search=` on `GET /api/v1/teacher/sections/:sectionId/students`.
- **Edge Cases**: Sanitized SQL `LIKE` escaping (`%`, `_`); search matches outside teacher's assigned sections MUST NOT appear (`200 []`, zero existence leak).

### `MC-06` — Student Filters
- **Description**: Filter rosters and searches by `academicYearId`, `enrollmentStatus`, `classId`, `sectionId`, `subjectId`, and allowed sort orders (roll number, name).
- **Validation**: Reject unknown enum values or invalid IDs (`400 VALIDATION_ERROR`); verify filter IDs cannot widen scope beyond active teacher assignments.

### `MC-07` — Student Profile
- **Description**: Retrieve permitted educational profile details for a single `:studentId` (`users.name`, `student_profiles` fields, enrollment context in sections taught by teacher).
- **API**: `GET /api/v1/teacher/students/:studentId`.
- **Authorization & Privacy**: Must verify teacher currently holds an active assignment to at least one section containing `:studentId` (else `403` / `404`). Enforce `DOQ-014` guardian PII restriction rules.

### `MC-08` — Student Academic Context
- **Description**: Retrieve authorized academic summary across enrollments, subjects, and (via fault-tolerant adapters) attendance/assessment/mastery summaries.
- **API**: `GET /api/v1/teacher/students/:studentId/academic-summary`.
- **Dependencies**: Optional Modules `06`, `07`, and Official Attendance (`DOQ-012`). Returns `UNAVAILABLE` source indicators cleanly when upstream owners are not implemented yet.

### `MC-09` — Subject Context
- **Description**: Return subjects actively assigned to the teacher within a class/section context (`teacher_subject_assignments` joined with `subjects`).
- **API**: `GET /api/v1/teacher/classes/:classId/sections/:sectionId/subjects` *(or nested inside `MC-01`/`MC-02` responses)*.
- **Database**: Requires `teacher_subject_assignments` (`002_students_and_enrollments.sql`) because `001` `teacher_assignments` lacks `subject_id`.

### `MC-10` — Acceptance Testing
- **Description**: Comprehensive verification across roster queries, enrollment transitions (`ACTIVE`/`TRANSFERRED`/`WITHDRAWN`), expired assignment bounds, multi-school isolation, search safety, and profile privacy.
