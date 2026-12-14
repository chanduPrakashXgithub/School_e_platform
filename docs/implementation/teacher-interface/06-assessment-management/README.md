# Module 06 — Assessment Management

> **Module Code**: `06-assessment-management` (`AM-01`–`AM-15`)  
> **Implementation Status**: `Not Started` (`assessment.adapter.js` in Dashboard currently stubbed `"UNAVAILABLE"`)  
> **Design Baseline**: [`SCHOOL LEARNING PLATFORM.docx`](../../../../SCHOOL%20LEARNING%20PLATFORM.docx) (`Lines 12210–16680`) & [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx)

---

## 1. Module Overview (Section A)

Assessment Management owns the **complete formal student assessment lifecycle**: authoring draft assessments across 12 structured question types, managing reusable teacher/shared question banks, sealing immutable assessment versions (`assessment_versions`), scheduling section assignments (`assessment_assignments`), recording timed student attempts & responses, executing automatic + manual rubric grading, handling controlled regrading, and releasing evaluated results.

### Strict Architectural & Ownership Rules
- **Authoritative Owner**: Owns assessments, immutable assessment/question versions, assignments, attempts, responses, rubrics, grades, and final released results.
- **No Premature Result Exposure**: Students MUST never retrieve answer keys, grading rubrics (when hidden), or un-released grades/results.
- **Historical Version Lock**: Once published or assigned to students, `assessment_versions` and `assessment_question_versions` are strictly immutable; corrections require a new assessment version or an audited regrade flow (`assessment_audit_logs`).
- **Live Classroom Boundary (`Mod 05`)**: Live Classroom only triggers activation/launch through Assessment Management contracts; actual attempt creation and grading happen inside Module `06`.

---

## 2. Existing Repository Analysis (Section B)

| Component / Prerequisite | Verified Current State | Gap / Dependency |
| :--- | :--- | :--- |
| Module Files & Tables | **0 files & 0 tables** exist (`15` proposed tables not migrated) | Entire module `Not Started` |
| Dashboard Integration | `assessment.adapter.js` returns `"UNAVAILABLE"` (`pendingGrading = null`) | Completing `AM-01`, `AM-11`, `AM-12` populates `TD-04` (`Pending Work`) |
| Enrollment & Subject Scope | Requires `student_enrollments` & `teacher_subject_assignments` | Blocked until `Module 02` `002_students_and_enrollments.sql` exists |
| Topic Tagging | Question/assessment topic links reference curriculum topics | Optional nullable fallback if Curriculum (`DOQ-011`) not built yet |

---

## 3. Navigation Within Module 06 Documentation

| File | Coverage |
| :--- | :--- |
| [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) | 7-state assessment lifecycle, version immutability, auto/manual grading engine, transaction boundaries |
| [`FEATURES.md`](./FEATURES.md) | Complete breakdown of `AM-01` through `AM-15` including all 12 question types |
| [`API_SPECIFICATION.md`](./API_SPECIFICATION.md) | Planned endpoints across `11.1`–`11.8` (`teacher`, `assessments`, `question-bank`, `student` routes) |
| [`DATABASE_AND_DATA_SOURCES.md`](./DATABASE_AND_DATA_SOURCES.md) | Proposed 15-table normalized schema, composite tenant FKs, anti-duplication rules |
| [`SECURITY_AND_VALIDATION.md`](./SECURITY_AND_VALIDATION.md) | Answer-key redaction, attempt ownership, deadline enforcement, grade/release permissions |
| [`TESTING_AND_ACCEPTANCE.md`](./TESTING_AND_ACCEPTANCE.md) | Immutability, auto-grading accuracy, regrade audit, student leakage negative tests (`AM-AT-01`–`28`) |
| [`TASK_BREAKDOWN.md`](./TASK_BREAKDOWN.md) | Incremental vertical build plan from schema -> authoring -> publishing -> attempts -> grading -> results |
| [`DEVELOPMENT_STATUS.md`](./DEVELOPMENT_STATUS.md) | `Not Started` tracker & blocking upstream gates |
