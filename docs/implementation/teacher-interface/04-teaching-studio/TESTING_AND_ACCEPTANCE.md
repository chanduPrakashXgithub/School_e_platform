# Module 04 — Teaching Studio: Testing & Acceptance Criteria

> **Test Status**: Not Implemented (`0` Studio tests exist).

## Critical Test Suites Needed (`TS-14`)
1. **Atomic Creation & Rollback**: Failed stage/topic insert rolls back `lessons` & `lesson_versions` cleanly (`withTransaction`).
2. **Draft vs. Published Immutability**: Attempting to modify a published `lesson_version_id` returns `409`; restoring an old version creates a new `DRAFT` without touching historical rows.
3. **Locking & Concurrency**: Competing saves without active lock or stale revision fail deterministically (`409`).
4. **Publish Readiness & Idempotency (`TS-11`)**: Empty lesson or unready media fails validation (`400`/`422`); retried `publish` with same `Idempotency-Key` returns same published `versionId`.
5. **Student Preview Sanitization (`TS-09`)**: Asserts teacher-only notes are present in `teacher` mode and absent in `student` mode.
6. **Scheduling & Isolation (`TS-12`)**: Rejects cross-school sections (`404`), unassigned sections (`403`), and unpublished draft schedules (`400`/`409`).

## Acceptance Checklist
- [ ] Open decisions `DOQ-005`, `DOQ-006`, `DOQ-011`, `DOQ-013`, `DOQ-016` recorded/resolved.
- [ ] Normalized MySQL tables deployed with composite `(school_id, ...)` FKs.
- [ ] 5-stage authoring, block editors, presentation builder, versioning, publishing & section scheduling verified end-to-end.
- [ ] Module `01` `studio.adapter.js` (`TD-WIRE-02`) wired returning live drafts & scheduled readiness.
