# Module 02 — My Classes & Students

> **Module Code**: `02-my-classes-and-students` (`MC-01`–`MC-10`)  
> **Implementation Status**: `Not Started` (**Recommended Next Feature Module** after Module `01` remediation)  
> **Reconciled Plan Reference**: [`module-02-my-classes-and-students.md`](../../../../backend/docs/modules/module-02-my-classes-and-students.md)  
> **Design Baseline**: [`My_Classes_and_Students_Complete_Design_Document_v1.0.docx`](../../../../My_Classes_and_Students_Complete_Design_Document_v1.0.docx)

---

## 1. Module Overview (Section A)

My Classes & Students provides authenticated teachers with **read-only visibility** into the academic classes, sections, subjects, student rosters, and privacy-filtered student profiles they are actively authorized to teach.

### Why It Is Build Priority Next (After Module 01 Fixes)
In live MySQL `school_learning_platform`, `users` currently has **`0` `STUDENT` records**, no `student_profiles` or `student_enrollments` tables exist, and `teacher_assignments` has **no `subject_id` binding**. Modules `03` (Timetable), `05` (Live Classroom), `06` (Assessments), `07` (Analytics), and `08` (Communication) all depend on real student enrollments and subject-scoped teacher assignments.

### Strict Scope Boundaries
- **In Scope**: Listing assigned classes & sections, class summary metrics, paginated/filtered section student rosters, scoped student search, privacy-filtered student profiles, subject assignments, and read-only student academic context adapters.
- **Out of Scope / Read-Only**: Teachers **never** enroll, transfer, withdraw, or edit official student master records, attendance records, or teacher assignments (those belong to School Administration / Enrollment & Official Attendance owners).

---

## 2. Existing Repository Analysis (Section B)

| Asset / Gap | Repository Location | Verified Status |
| :--- | :--- | :--- |
| Section probe endpoint (`F0.9`) | `GET /api/v1/classes/sections/:sectionId` in [`classes.routes.js`](../../../../backend/src/modules/classes/classes.routes.js) | **Implemented** — validates `TEACHER`/`SCHOOL_ADMIN`, section assignment, and school isolation; keep as shared probe or integrate alongside `/teacher/classes/*`. |
| Core structural tables | `schools`, `academic_years`, `classes`, `sections`, `subjects`, `users`, `teacher_assignments` in `001_core_foundation.sql` | **Live in MySQL** — seeded for `PILOT-001` (Classes `1`–`10`, Sections `A`/`B`, 5 subjects, 1 active assignment for Teacher 3 -> Section 1). |
| Missing student & subject tables | `student_profiles`, `student_enrollments`, `teacher_subject_assignments` | **Not Implemented** — proposed in `002_students_and_enrollments.sql` inside [`module-02-my-classes-and-students.md`](../../../../backend/docs/modules/module-02-my-classes-and-students.md). |
| Guardian PII & route conflict (`DOQ-014`) | Design Doc vs Backend Plan | **Requires Decision** — Design Doc uses `/my-classes`, `/roster`, `/students/search`; Backend Plan uses `/classes`, `/sections/:sectionId/students`, `/students/:studentId`. |

---

## 3. Navigation Within Module 02 Documentation

| File | Coverage |
| :--- | :--- |
| [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) | Layer design, Design Doc vs Backend Plan reconciliation, academic adapter degradation, learning notes |
| [`FEATURES.md`](./FEATURES.md) | Complete breakdown of `MC-01` through `MC-10` |
| [`API_SPECIFICATION.md`](./API_SPECIFICATION.md) | Planned endpoints (`/teacher/classes*`, `/teacher/sections/:sectionId/students`, `/teacher/students*`) + reconciliation table |
| [`DATABASE_AND_DATA_SOURCES.md`](./DATABASE_AND_DATA_SOURCES.md) | Live `001` tables + planned `002_students_and_enrollments.sql` (`student_profiles`, `student_enrollments`, `teacher_subject_assignments`) |
| [`SECURITY_AND_VALIDATION.md`](./SECURITY_AND_VALIDATION.md) | Teacher section/subject ABAC, `403` vs `404` policy, search anti-enumeration, student PII safeguarding |
| [`TESTING_AND_ACCEPTANCE.md`](./TESTING_AND_ACCEPTANCE.md) | Roster accuracy, expired assignments, cross-tenant, and acceptance checklist |
| [`TASK_BREAKDOWN.md`](./TASK_BREAKDOWN.md) | Sequential build tasks from `002` migration -> `MC-01`..`MC-10` |
| [`DEVELOPMENT_STATUS.md`](./DEVELOPMENT_STATUS.md) | Pre-implementation gate & honest `Not Started` ledger |
