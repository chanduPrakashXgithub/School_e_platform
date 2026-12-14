# Module 06 — Assessment Management: Sequential Task Breakdown

> Provisional files under `src/modules/assessment-management/` *(verify in Task B)*.

| Task ID | Feature(s) | Description | Dependencies | Provisional Files | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `T06-01` | Gate (`DOQ-005,006,011`) | Confirm `BIGINT` vs `public_id`, `DATETIME(3)`, curriculum FK behavior & URL namespace (`/teacher/...` vs `/assessments/...`) | Mod `02` (`MC-04`, `MC-09`) | Approved checklist | Sign-off recorded |
| `T06-02` | Schema (`15` tables) | Create sequential migration (`assessments`..`assessment_audit_logs`) with composite tenant FKs | `T06-01` | `src/database/migrations/006_assessment_management.sql` | `npm run migrate`, FK checks |
| `T06-03` | `AM-01`–`AM-05` | Implement Assessment draft CRUD, configuration & Zod validators/evaluators for all `12` question types | `T06-02` | `src/modules/assessment-management/*` | Unit tests for all 12 types & validators |
| `T06-04` | `AM-06`–`AM-08` | Implement Question Bank versioning, draft->published snapshot locking (`READY -> PUBLISHED`) & validation | `T06-03` | `src/modules/assessment-management/*` | Immutability & bank isolation tests |
| `T06-05` | `AM-09`, `AM-10`, `AM-11` | Implement section assignment snapshots (`assessment_assignment_students`), student attempt start/save/submit & teacher queue | `T06-04` | `src/modules/assessment-management/*` | Window expiry, idempotency & answer-key redaction tests |
| `T06-06` | `AM-12`, `AM-13`, `AM-14`, Wire Mod `01` | Implement auto-grader, manual rubric grading, `regrade` audit, result release & wire `assessment.adapter.js` (`TD-WIRE-04`) | `T06-05` | `src/modules/assessment-management/*`, `src/modules/teacher-dashboard/adapters/assessment.adapter.js` | Grading math, release visibility & Dashboard `TD-04` test |
| `T06-07` | `AM-15` | Full Assessment Management acceptance & security test suite | `T06-06` | `test/assessment-management/*.test.js` | Complete suite `0` failures |
