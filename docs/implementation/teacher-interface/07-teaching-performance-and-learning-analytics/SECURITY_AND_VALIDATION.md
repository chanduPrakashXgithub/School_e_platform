# Module 07 — Teaching Performance & Learning Analytics: Security, Privacy & Sufficiency Rules

- **Strict Teacher Scoping**: All overview, section, student, topic, and review-queue endpoints enforce `req.context.schoolId` and intersect against `teacher_assignments` / `teacher_subject_assignments`. Teachers can never inspect unassigned sections or cross-school cohorts (`403`/`404`).
- **Historical Cohort Accuracy (`TA-09`)**: Evaluating historical assessment averages joins `assessment_assignment_students` and historical `student_enrollments` effective during the assessment/window rather than accidentally including newly transferred students in past term averages.
- **No Premature or Un-Evidenced Rankings**: Respect minimum sample thresholds (`INSUFFICIENT_DATA`) and never expose raw answer keys or unreleased student assessment scores to students.
- **Validation**: Enforce bounded date windows `[from, to]`, valid entity IDs (`/^[1-9]\d*$/`), and reject invalid query enums (`400 VALIDATION_ERROR`).
