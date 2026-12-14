# Module 02 — My Classes & Students: Testing & Acceptance Criteria

> **Test Suite Status**: Not Implemented (`0` Module 02 tests exist today). Follow `node:test` integration patterns in [`backend/test/`](../../../../backend/test/).

---

## 1. Planned Test Coverage Categories

1. **Migration & Composite FK Tests**: Verify `002_students_and_enrollments.sql` applies cleanly, blocks cross-school enrollment links at MySQL level, and seeds both `PILOT-001` and `TEST-002` safely.
2. **Authorization & Anti-Enumeration**:
   - Teacher 3 reads assigned Section 1 roster (`200`), denied unassigned Section 2 (`403 SECTION_ASSIGNMENT_REQUIRED`).
   - Teacher 3 cannot view student enrolled only in Section 2 or School B (`403`/`404`).
   - Expired (`end_date < today`) or inactive (`is_active = 0`) assignments revoke roster/student access immediately.
   - `STUDENT` role rejected (`403 ROLE_ACCESS_DENIED`).
3. **Search & Filtering (`MC-04`–`MC-06`)**: Verify `%` / `_` literal search safety, inactive/withdrawn student filtering, multi-page totals, and zero leakage across sections.
4. **Resilient Academic Context (`MC-08`)**: Confirm `/students/:studentId/academic-summary` degrades cleanly with `"UNAVAILABLE"` flags while Assessments/Attendance are unimplemented.

---

## 2. Module 02 Acceptance Checklist (`MC-01`–`MC-10`)

- [ ] Migration `002_students_and_enrollments.sql` executed cleanly via `npm run migrate` with verified composite tenant FKs.
- [ ] Teacher sees only assigned classes, sections, and subjects (`MC-01`, `MC-02`, `MC-03`, `MC-09`).
- [ ] Roster & global student search never leak unassigned-section or cross-school students (`MC-04`, `MC-05`, `MC-06`).
- [ ] Student profile omits prohibited credentials/secrets and obeys guardian contact policy (`MC-07`).
- [ ] Academic summary integrates downstream adapters without duplicating assessment or attendance tables (`MC-08`).
- [ ] Automated unit, DB isolation, and HTTP tests added and passing cleanly (`MC-10`).
