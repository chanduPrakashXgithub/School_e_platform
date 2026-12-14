# Module 06 — Assessment Management: Testing & Acceptance Criteria

> **Test Status**: Not Implemented (`0` Assessment tests exist). Master Spec defines `AM-AT-01`–`AM-AT-28`.

## Key Verification Scenarios (`AM-15`)
1. **12-Question Schema Validation (`AM-05`)**: Valid & invalid answer configurations across `MCQ`, `MULTI_SELECT`, `TRUE_FALSE`, `FILL_BLANKS`, `MATCHING`, `SHORT_ANSWER`, `LONG_ANSWER`, `NUMERICAL` (with tolerance), `IMAGE_BASED`, `AUDIO_BASED`, `ORDERING`, and `INTERACTIVE`.
2. **Version Immutability (`AM-07`, `AM-08`)**: Editing a published assessment or question bank item never alters an in-progress or submitted historical attempt.
3. **Auto-Grading & Partial Rubric Arithmetic (`AM-12`, `AM-13`)**: Verify exact score math, negative marks, tolerance bounds (`NUMERICAL`), mixed objective/subjective status staying `SUBMITTED` until manual grading finalizes, and audited `regrade`.
4. **Student Safeguards & Isolation (`AM-10`, `AM-14`)**: Confirm answer keys never appear in student payloads, unreleased results return `403`, ineligible/transferred students cannot start attempts, and Teacher B cannot grade Teacher A's section (`403`/`404`).

## Acceptance Checklist
- [ ] Normalized 15-table DDL deployed with composite `(school_id, ...)` FKs.
- [ ] All 7 lifecycle transitions (`DRAFT->READY->PUBLISHED->ACTIVE->CLOSED->EVALUATED->RESULTS_RELEASED`) tested positively & negatively.
- [ ] Question bank cloning preserves immutable snapshots (`AM-06`).
- [ ] Module `01` `assessment.adapter.js` (`TD-WIRE-04`) wired returning live `pendingGrading` & grading tasks cleanly.
