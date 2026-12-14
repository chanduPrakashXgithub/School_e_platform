# Module 06 — Assessment Management: Database & Data Sources

> **Live Schema Status**: **0 Assessment tables exist in MySQL today.** Proposed 15-table normalized schema from `SCHOOL LEARNING PLATFORM.docx` Sec 8.2 (`Lines 14389–14426`).

---

## 1. Existing & Upstream Shared Entities Referenced

- Module `00`: `schools`, `academic_years`, `classes`, `sections`, `subjects`, `users`, `teacher_assignments`
- Module `02`: `student_enrollments`, `teacher_subject_assignments`
- Curriculum (`DOQ-011`) & Media Assets (`DOQ-013`)

---

## 2. Proposed 15 Assessment-Owned Tables (`Not Migrated`)

1. `assessments` — Assessment identity, `owner_teacher_id`, `subject_id`, current lifecycle pointers
2. `assessment_versions` — Version header (`DRAFT`/`READY`/`PUBLISHED`/`ARCHIVED`), config JSON, total marks
3. `assessment_version_topics` — Explicit curriculum topic mappings pinned per version
4. `assessment_questions` — Question bank item identity
5. `assessment_question_versions` — Immutable question prompt, options JSON, answer key JSON, marks, `question_type` (`12` enum values), `evaluation_mode`
6. `assessment_version_questions` — Ordered mapping linking `assessment_version_id` -> `assessment_question_version_id`
7. `assessment_assignments` — Section-level scheduled instances (`ACTIVE`/`CLOSED`/window bounds)
8. `assessment_assignment_students` — Snapshot of eligible enrolled students at assign/activate time
9. `assessment_attempts` — Student attempt records (`IN_PROGRESS`/`SUBMITTED`/`EVALUATED`/`VOID`)
10. `assessment_responses` — Per-question student answers (`UNIQUE (attempt_id, question_version_id)`)
11. `assessment_rubrics` — Reusable rubric definition identity
12. `assessment_rubric_versions` — Immutable rubric criteria snapshots
13. `assessment_grades` — Auto/manual grading records per response (`awarded_marks`, feedback, grader)
14. `assessment_results` — Final computed attempt totals & topic aggregates (`is_released` state)
15. `assessment_audit_logs` — Immutable log for publishes, force-closes, regrades, and result releases

*(Every table includes `school_id BIGINT UNSIGNED NOT NULL` + composite `(school_id, parent_id)` FKs per `ADR-002`.)*
