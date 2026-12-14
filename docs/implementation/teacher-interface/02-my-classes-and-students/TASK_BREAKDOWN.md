# Module 02 — My Classes & Students: Sequential Task Breakdown

> **Rule**: Execute one task at a time per [`IMPLEMENTATION_WORKFLOW.md`](../IMPLEMENTATION_WORKFLOW.md) after resolving `DOQ-014` & `DOQ-008`. Provisional file paths under `src/modules/teacher-classes/` *(subject to Task B inspection)*.

| Task ID | Features Covered | Description | Dependencies | Provisional Files | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `T02-01` | Foundation Prep | Confirm `DOQ-008`, `DOQ-010`, `DOQ-014` decisions; verify live `001` tables | Mod `01` remediation | None (Plan Approval) | Decision log updated |
| `T02-02` | Schema (`002`) | Author `002_students_and_enrollments.sql` (`student_profiles`, `student_enrollments`, `teacher_subject_assignments`) & deterministic pilot student seed | `T02-01` | `src/database/migrations/002_students_and_enrollments.sql`, `src/database/seeds/002_pilot_students_seed.sql` | `npm run migrate`, `npm run seed`, composite FK check |
| `T02-03` | `MC-01`, `MC-02`, `MC-03`, `MC-09` | Implement Assigned Classes, Class Overview, Assigned Sections & Subject Context endpoints | `T02-02` | `src/modules/teacher-classes/{routes,validator,controller,service,repository}.js`, `src/routes/v1/index.js` *(provisional)* | HTTP tests for Section 1 vs unassigned Section 2 |
| `T02-04` | `MC-04`, `MC-05`, `MC-06` | Implement Section Student Roster + Scoped Global Student Search + Filters | `T02-03` | `src/modules/teacher-classes/*` | Wildcard escape, pagination & anti-enumeration tests |
| `T02-05` | `MC-07`, `MC-08` | Implement Privacy-Filtered Student Profile & Fault-Tolerant Academic Context adapters | `T02-04` | `src/modules/teacher-classes/*`, `adapters/*` | PII allowlist & `UNAVAILABLE` upstream tests |
| `T02-06` | `MC-10` | Complete comprehensive security, expired-assignment, cross-tenant & regression suite | `T02-05` | `backend/test/teacher-classes/*.test.js` *(provisional)* | All Module `00` + `01` + `02` tests pass cleanly |
