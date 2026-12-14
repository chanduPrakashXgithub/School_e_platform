# Module 06 — Assessment Management: Implementation Plan

---

## 1. Core Architectural Patterns (Section D & M)

### 1.1 Seven-State Assessment Lifecycle
`DRAFT` -> `READY` (validated) -> `PUBLISHED` (immutable snapshot) -> `ACTIVE` (assigned section window open) -> `CLOSED` (window ended) -> `EVALUATED` (all required responses graded) -> `RESULTS_RELEASED` (student-visible scores/feedback).

### 1.2 Dual Immutability: `assessment_versions` & `assessment_question_versions`
Why version BOTH assessments AND questions independently?
If a question in the question bank is later edited or clarified for next semester, existing historical attempts MUST continue evaluating against the exact wording, options, answer key, marks, negative-marking flag, and topic mapping pinned at attempt time. Thus:
- Drafts edit freely inside `DRAFT` `assessment_versions`.
- Publishing freezes `assessment_version_questions` pointing to immutable `assessment_question_versions`.

### 1.3 Grading Engine Architecture (`AM-12`, `AM-13`)
```text
Student Submits Attempt (POST /student/assessment-attempts/:attemptId/submit)
   │
   ▼
[withTransaction]
   ├── 1. Lock attempt row FOR UPDATE; validate IN_PROGRESS & window (plus grace checks)
   ├── 2. Persist final snapshot state -> mark attempt SUBMITTED
   ├── 3. Run deterministic Auto-Grader for objective questions (MCQ, MULTI_SELECT, TRUE_FALSE, MATCHING, NUMERICAL, ORDERING)
   ├── 4. Write initial assessment_grades + mark manual/hybrid responses PENDING_REVIEW
   └── 5. If 100% auto-gradable -> compute assessment_results -> status EVALUATED (else queued for Teacher AM-11/AM-12)
```
Regrading after `EVALUATED`/`RESULTS_RELEASED` (`POST .../regrade`) runs inside `withTransaction` and records previous vs new marks, actor, and reason in `assessment_audit_logs` rather than silently overwriting history.

---

## 2. Dependency Integration (`Section H`)
- **Consumes**: Module `00` core, Module `02` (`student_enrollments`, `teacher_subject_assignments`), Curriculum topics (`DOQ-011`), optional Module `04` lessons.
- **Feeds**:
  - Module `01` (`assessment.adapter.js` `getGradingMetrics` & `getPendingGradingTasks`)
  - Module `05` (in-session assessment launch adapter)
  - Module `07` (authoritative topic-linked marks, completion rates, and attempt evidence for analytics).
