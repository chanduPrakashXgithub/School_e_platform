# Module 02 — My Classes & Students: Database & Data Sources

> **Live Schema Gap**: Currently **none** of the student enrollment or subject assignment tables below exist in MySQL `school_learning_platform`. All proposed tables live in [`module-02-my-classes-and-students.md`](../../../../backend/docs/modules/module-02-my-classes-and-students.md) as planned Migration `002_students_and_enrollments.sql`.

---

## 1. Existing Authoritative Core Tables Reused (Do Not Duplicate)

- `schools`, `academic_years`, `classes`, `sections`, `subjects`, `users` (`role = 'STUDENT'` currently `0` rows), `teacher_assignments` (from [`001_core_foundation.sql`](../../../../backend/src/database/migrations/001_core_foundation.sql)).

---

## 2. Planned Migration `002_students_and_enrollments.sql` (`Not Migrated`)

1. **`student_profiles`**: Extends `users` (`role = 'STUDENT'`) with student-specific attributes (e.g., `user_id`, `admission_number`, institutional profile metadata), strictly scoped by `school_id` (`UNIQUE (school_id, id)`, `UNIQUE (school_id, user_id)`, composite FK `(school_id, user_id) -> users(school_id, id)`).
   - *Ownership Note*: Shared Student Management domain owns canonical writes; Module `02` only reads.
2. **`student_enrollments`**: Maps student (`student_id`) to `section_id` and `academic_year_id` within `school_id` with enrollment lifecycle (`ACTIVE`, transfers/withdrawals), `roll_number`, and composite FKs `(school_id, section_id) -> sections(school_id, id)`, `(school_id, academic_year_id) -> academic_years(school_id, id)`.
   - *Crucial Invariant*: Prevents storing student class/section as mutable column on `users`; preserves historical enrollment across years.
3. **`teacher_subject_assignments`**: Resolves the `001` `teacher_assignments` single-row `(school_id, teacher_id, section_id)` limit by associating `(school_id, teacher_id, section_id, subject_id, academic_year_id)` with active/date windows and composite FKs.

---

## 3. Forbidden Duplicate Tables (Anti-Duplication Rules)

Do **NOT** create: `teacher_classes`, `teacher_students`, `student_attendance`, `student_assessments`, `my_classes_preferences`, or free-text `teacher_student_notes` without explicit privacy/governance review (`My_Classes_and_Students_Complete_Design_Document_v1.0.docx` Sec 9.2).

---

## 4. Seed Prerequisite

Pilot school database (`PILOT-001`) currently contains **`0` student users**. Implementing Module `02` requires adding an idempotent `002_*` seed script populating sample `STUDENT` `users`, `student_profiles`, `student_enrollments` (e.g., Section 1 & Section 2), and `teacher_subject_assignments` for Pilot Teacher (`id=3`), plus Test School B student data for isolation tests.
