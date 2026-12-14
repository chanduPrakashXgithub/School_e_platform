# Module 06 — Assessment Management: Security, Validation & Data Integrity

- **Tenant & Assignment Isolation**: Assessments, versions, bank items, assignments, attempts, grades, and results strictly bind `school_id = req.context.schoolId`. Assigning or grading an assessment requires active `teacher_assignments` / `teacher_subject_assignments` for `section_id`.
- **Answer-Key & Result Protection (`AM-14`, `AM-15`)**:
  - Student endpoints (`GET /student/assessments*`, `POST .../attempts`) MUST serialize sanitized question DTOs stripping `answerKey` JSON, grader notes, and unreleased marks.
  - Student result reads check `assessment_results.is_released = 1` (else `403` / hidden).
- **Published Snapshot & Attempt Integrity**: Reject draft edits on `PUBLISHED` `assessment_versions` (`409`); reject late `PUT .../responses` after attempt expiry or submission (`409 ATTEMPT_CLOSED`); enforce server-calculated attempt countdowns (`UTC DATETIME(3)`) rather than client clocks.
- **Anti-Tamper Grading**: Objective auto-grading runs strictly server-side from pinned `assessment_question_versions`; negative marking & tolerance evaluated server-side; manual regrades log previous/new scores in `assessment_audit_logs`.
