# Module 00 — Testing & Acceptance Criteria

> **Test Runner**: Node.js Native Test Runner (`node:test`, `node:assert/strict`)  
> **Latest Observed Run**: `npm test` executed cleanly (`exit 0`, `57` cumulative tests passing across Module 00 & Module 01: `57 pass, 0 fail, 0 skipped`).

---

## 1. Verified Module 00 Automated Test & Script Suites

| Suite / Command | File | Scope Covered (Verified in Audit & Execution) |
| :--- | :--- | :--- |
| Security Unit Tests (`6` tests) | [`test/security.test.js`](../../../../backend/test/security.test.js) | `tenantContext` schoolId locking & `CLIENT_TENANT_OVERRIDE` 403 rejection, `authorizeRole` denying `STUDENT`, `requireTeacherSectionAssignment` allowing assigned section, blocking unassigned section (`SECTION_ASSIGNMENT_REQUIRED`), and allowing `SCHOOL_ADMIN` bypass |
| Validation Unit Tests (`2` tests) | [`test/validation.test.js`](../../../../backend/test/validation.test.js) | Parsed/trimmed `req.validated` storage and `.strict()` unknown-key `VALIDATION_ERROR` rejection |
| End-to-End HTTP API Tests (`10` tests) | [`test/api.test.js`](../../../../backend/test/api.test.js) | Ephemeral Express server boot, `/health` 200, `/api/v1/health` MySQL probe, `/auth/login` validation + teacher/admin JWT issuance, `/auth/me` 401/200, `/classes/sections/1` (200) vs `/sections/2` (403 for teacher, 200 for admin), `?schoolId=999` override rejection (403), 404 handler, malformed JSON (`400 INVALID_JSON`) |
| DB Connection & Rollback Script | [`scripts/check-db.js`](../../../../backend/scripts/check-db.js) | MySQL connectivity, parameterized `SELECT`, and `withTransaction` explicit error rollback leaving zero committed rows |
| Cross-Tenant Repository Isolation Script | [`scripts/test-tenant.js`](../../../../backend/scripts/test-tenant.js) | Confirms School B repository lookup cannot read School A's class (`null` returned) |
| Migration & Seed Commands | [`scripts/migrate.js`](../../../../backend/scripts/migrate.js), [`scripts/seed.js`](../../../../backend/scripts/seed.js) | Idempotent DDL execution, checksum recording, deterministic Pilot School seeding |

---

## 2. Module 00 Acceptance Checklist (Phase 0 Baseline)

- [x] Server boots cleanly on valid `.env` and fails fast when required secrets/DB config are missing (`F0.4`).
- [x] `/health` and `/api/v1/health` report live process & MySQL pool readiness with `X-Request-ID` correlation (`F0.2`, `F0.3`, `F0.5`).
- [x] `POST /api/v1/auth/login` issues HS256 JWTs verified against active `users` and `schools` on `/api/v1/auth/me` (`F0.8`).
- [x] `tenantContext` blocks client-supplied `schoolId` across params, query, body, and headers with `403 CLIENT_TENANT_OVERRIDE` (`F0.10`).
- [x] `authorizeRole` + `requireTeacherSectionAssignment` allow Section 1 (`200`), deny unassigned Section 2 (`403 SECTION_ASSIGNMENT_REQUIRED`), and deny `STUDENT` (`403 ROLE_ACCESS_DENIED`) (`F0.9`).
- [x] All errors serialize strictly via `{ success: false, data: null, meta: { requestId }, error: { code, message, details } }` (`F0.6`).
- [x] Migrator locks concurrency (`GET_LOCK`) and enforces SHA-256 checksum integrity (`F0.11`).
- [x] `npm test` (`18` foundation tests inside `57` cumulative tests) passes cleanly without skipped assertions (`F0.12`).

---

## 3. Acceptance Criteria for Future Foundation Extensions (`Not Started`)

Any future foundation extension (`F0.14`–`F0.17`) must satisfy:
1. New migration `NNN_*.sql` applies cleanly on empty and pre-seeded MySQL databases without altering existing `001` checksums.
2. Any new middleware or shared service has unit tests + negative cross-tenant tests verifying School B cannot access School A records.
3. Auth extensions (`change-password`, `logout-all`) invalidate previously issued JWTs cleanly on the very next request (`401`).
