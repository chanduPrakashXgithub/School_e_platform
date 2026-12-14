# Module 02 — My Classes & Students: Implementation Plan

> **Architecture Reference**: Follows Module 01's Modular Monolith slice ([`ARCHITECTURE.md`](../ARCHITECTURE.md)) under `backend/src/modules/teacher-classes/` *(provisional module folder; existing `src/modules/classes/` houses only the F0.9 foundation probe)*.

---

## 1. Reconciling Design Doc vs. Backend Plan (`DOQ-014`)

Before writing `MC-01`, resolve and honor the consolidated plan in [`module-02-my-classes-and-students.md`](../../../../backend/docs/modules/module-02-my-classes-and-students.md), which was authored **after inspecting the live MySQL schema**:

1. **Database Gap Resolution**: Unlike the earlier Word Design Doc (which assumed existing student tables and proposed "0 new Phase 1 tables"), `001_core_foundation.sql` lacks students, enrollments, and subject-scoped teacher assignments. Migration `002_students_and_enrollments.sql` MUST create `student_profiles`, `student_enrollments`, and `teacher_subject_assignments` plus deterministic pilot student seeds.
2. **Canonical API Path Alignment**: Prefer the resource-oriented paths from [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx) & `module-02-my-classes-and-students.md` (`/api/v1/teacher/classes`, `/classes/:classId/sections`, `/sections/:sectionId/students`, `/students/:studentId`), noting the Word Design Doc's alternate aliases (`/my-classes`, `/roster`) as explicitly superseded unless frontend aliases are requested.

---

## 2. Execution Flow & Layer Design (Section D & M)

```text
GET /api/v1/teacher/sections/:sectionId/students
   │
   ▼
[authenticate -> tenantContext -> authorizeRole("TEACHER","SCHOOL_ADMIN") -> validate]
   │
   ▼
[requireTeacherSectionAssignment] (checks teacher_assignments for active section & dates)
   │
   ▼
[myClasses.controller.js] ── Extracts schoolId, teacherId, sectionId, filters, pagination
   │
   ▼
[myClasses.service.js]
   ├── Queries section roster via myClasses.repository.js (JOIN student_enrollments + student_profiles + users)
   └── Optionally decorates student summary via adapters (Module 06 assessments / Attendance) with graceful null fallback
```

### Key Pedagogical & Engineering Concepts (`Section M`)
- **Single-Row Multi-Subject Problem**: In `001_core_foundation.sql`, `UNIQUE uq_teacher_section (school_id, teacher_id, section_id)` allows at most **one** row per `(teacher, section)`. Trying to add `subject_id` without dropping/rebuilding that unique constraint would fail if a primary-school teacher teaches both Math and Science to Class 5A. Introducing `teacher_subject_assignments` with `UNIQUE (school_id, teacher_id, section_id, subject_id, academic_year_id)` solves multi-subject assignment cleanly **without breaking Module 0's `requireTeacherSectionAssignment` middleware**.
- **Anti-Enumeration Search**: Searching `GET /api/v1/teacher/students?search=...` MUST join `teacher_assignments` internally inside SQL so a student enrolled in Section 1B never leaks into results for a teacher only assigned to Section 1A.
- **Privacy Minimization**: Student profiles expose academic identifiers (`roll_number`, `admission_number`, enrollment status) and only approved contact fields (`DOQ-014`). Never create free-text `teacher_student_notes` in P0 (`My_Classes_and_Students_Complete_Design_Document_v1.0.docx` Sec 9.2 explicit exclusion).

---

## 3. Dependency Integration Strategy (`Section H`)

- **Consumes**: `schools`, `academic_years`, `classes`, `sections`, `subjects`, `users`, `teacher_assignments` (Module `00`).
- **Produces for Downstream**: Authoritative teacher-section-subject context & active enrollment roster consumed by Modules `03`, `05`, `06`, `07`, `08`.
- **`MC-08` Academic Context Adapters**: Because Assessment Management (`Module 06`), Analytics (`Module 07`), and Official Attendance (`DOQ-012`) are not built yet, `MC-08` must wrap downstream reads in safe port adapters returning explicit `"UNAVAILABLE"` / `null` flags cleanly instead of stubbing fake grades or attendance percentages.
