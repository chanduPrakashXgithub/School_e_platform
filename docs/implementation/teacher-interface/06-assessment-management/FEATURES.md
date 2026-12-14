# Module 06 — Assessment Management: Feature Breakdown (`AM-01`–`AM-15`)

> **ID Authority**: [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx) (`AM-01`–`AM-15`). **All Statuses**: `Not Started`.

---

### `AM-01` — Assessment Listing
- Retrieve paginated/filtered teacher-owned assessments (status, subject, class/year, search); supplies `assessment.adapter.js` counts.
### `AM-02` — Create Assessment
- Create assessment identity (`assessments`) + initial `DRAFT` version (`assessment_versions`) bound to `school_id`, `owner_teacher_id`, and `subject_id`.
### `AM-03` — Assessment Configuration
- Configure assessment category (Quiz, Chapter Test, Practice, Exam), instructions, duration, total marks, passing criteria, shuffle policy, and attempt allowance inside draft versions.
### `AM-04` — Question Management
- Create, edit, reorder, assign marks/negative marks, map topics/rubrics (`assessment_rubrics`), and attach questions inside a draft `assessment_version`.
### `AM-05` — Question Types (`12` Supported Types)
- Schema validation & answer-key/evaluator support for all 12 approved question types:
  1. `MCQ` (Auto)
  2. `MULTI_SELECT` (Auto)
  3. `TRUE_FALSE` (Auto)
  4. `FILL_BLANKS` (Auto/Manual)
  5. `MATCHING` (Auto)
  6. `SHORT_ANSWER` (Manual/Controlled Auto)
  7. `LONG_ANSWER` (Manual)
  8. `NUMERICAL` (Auto with tolerance)
  9. `IMAGE_BASED` (Depends on response)
  10. `AUDIO_BASED` (Depends on response)
  11. `ORDERING` (Auto)
  12. `INTERACTIVE` (Structured interactive response)
### `AM-06` — Question Bank
- Search/create reusable questions (`assessment_questions`, `assessment_question_versions`) and import immutable question versions into assessments without mutating bank originals.
### `AM-07` — Assessment Versioning
- Maintain separate draft vs published immutable `assessment_versions` and `assessment_version_topics` snapshots.
### `AM-08` — Publishing
- Validate question completeness, non-zero marks parity, rubric validity, and seal `PUBLISHED` version cleanly (`READY -> PUBLISHED`).
### `AM-09` — Assignments
- Assign an immutable `published` `assessment_version_id` to an authorized section (`assessment_assignments`) with open/due timestamps and activation controls (`activate`/`close`/`cancel`).
### `AM-10` — Student Assignment
- Snapshot eligible students (`assessment_assignment_students`) from Module `02` `student_enrollments` when assigning/activating so later roster transfers do not silently orphan open exams.
### `AM-11` — Submissions
- Teacher submission queue (`GET /teacher/assessment-assignments/:assignmentId/submissions` & `GET /teacher/assessment-attempts/:attemptId`) + student attempt lifecycle (`start`, `save response`, `submit`, `resume`).
### `AM-12` — Grading
- Execute objective auto-grading at submit time plus teacher manual/rubric grading (`PUT /teacher/assessment-responses/:responseId/grade`, `POST .../finalize-grade`) and audited `regrade`.
### `AM-13` — Results
- Calculate total marks, percentage, question/topic breakdown (`assessment_results`) excluding voided attempts cleanly.
### `AM-14` — Result Release
- Explicit teacher action (`POST /teacher/assessment-assignments/:assignmentId/release-results`) transitioning results to student-visible `RESULTS_RELEASED`.
### `AM-15` — Acceptance Testing
- Verify version immutability, student answer-key redaction, grading arithmetic accuracy, regrade auditing, section isolation, and negative deadline bounds.
