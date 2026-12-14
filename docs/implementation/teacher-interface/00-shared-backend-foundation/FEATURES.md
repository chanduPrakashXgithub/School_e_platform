# Module 00 — Features & Shared Capabilities Breakdown

> **Status Summary**: `F0.1`–`F0.13` are **Completed and Verified** ([`MODULE_0_IMPLEMENTATION_AUDIT.md`](../../../../backend/docs/modules/MODULE_0_SHARED_BACKEND_FOUNDATION/audit/MODULE_0_IMPLEMENTATION_AUDIT.md)). Shared extensions `F0.14`–`F0.17` represent **Proposed Incremental Extensions** triggered only by later modules.

---

## 1. Completed Baseline Features (`F0.1`–`F0.13`)

| Feature ID | Feature Name | Backend Responsibilities & Files | Status | Acceptance Evidence |
| :--- | :--- | :--- | :--- | :--- |
| `F0.1` | Inspect Project & Source Documents | Map domain hierarchy, personas, and Teacher Interface boundaries against repo design specs | `Completed` | Audited specs & live MySQL schema |
| `F0.2` | Node.js & Express Application Setup | Boot Express 5.3 ESM app (`app.js`, `server.js`), `/health`, Helmet, CORS, `1mb` JSON parser, graceful shutdown | `Completed` | `api.test.js` boot & `/health` tests |
| `F0.3` | MySQL Connection & Pooling | `mysql2/promise` pool (10 connections), `executeQuery`/`executeMutation`, `withTransaction` rollback (`core/database/*`) | `Completed` | `npm run db:check` (4 checks pass) |
| `F0.4` | Environment Configuration | Zod fail-fast config (`config/env.js`, `config/database.js`, `config/constants.js`) | `Completed` | App startup & `.env.example` parity |
| `F0.5` | API Routing & Versioning | Modular `/api/v1` router (`routes/v1/index.js`) mounting `health`, `auth`, `classes`, `teacher-dashboard` | `Completed` | `api.test.js` route & 404 tests |
| `F0.6` | Common Response & Error Handling | `ApiResponse.success` (`core/http/response.js`), `AppError` hierarchy (`core/errors/*`), `INVALID_JSON` & centralized handler (`error-handler.middleware.js`) | `Completed` | 400/401/403/404/500 tests pass |
| `F0.7` | Request Validation | `validate(schema)` middleware parsing `{ body: req.body ?? {}, query, params }` -> `req.validated` | `Completed` | `validation.test.js` (2 unit tests) + HTTP 400 checks |
| `F0.8` | Authentication Integration | `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, bcrypt compare, HS256 JWT + DB active user/school/role verification | `Completed` | `api.test.js` valid/invalid/inactive checks |
| `F0.9` | Teacher Authorization | `authorizeRole(...roles)` RBAC + `requireTeacherSectionAssignment` ABAC (with `SCHOOL_ADMIN` bypass) + `GET /api/v1/classes/sections/:sectionId` | `Completed` | `security.test.js` + `api.test.js` Section 1 vs Section 2 |
| `F0.10` | School-Level Data Isolation | `tenantContext` locking `req.context.schoolId`, rejecting client `schoolId` overrides (`CLIENT_TENANT_OVERRIDE`), `BaseRepository` scoping | `Completed` | `npm run test:tenant` + `security.test.js` |
| `F0.11` | Database Migration & Seed Strategy | `migrator.js` (`GET_LOCK`, SHA-256 checksums), `001_core_foundation.sql`, `001_pilot_school_seed.sql`, `scripts/{migrate,seed,create-admin}.js` | `Completed` | `migrate` & `seed` verified on MySQL 8.4 |
| `F0.12` | Automated Testing Infrastructure | Native `node:test` + `node:assert/strict` integration/unit suite (`backend/test/*.test.js`) | `Completed` | `npm test` (`81/81` passing cumulative) |
| `F0.13` | API & Technical Documentation | Module 0–2 backend docs (`backend/docs/`) + unified architecture knowledge system (`docs/implementation/teacher-interface/`) | `Completed` | Audited markdown specs |

---

## 2. Foundation Extensions (`F0.14` Completed; Remaining Trigger-Gated)

These capabilities should **not** be built prematurely; implement each remaining extension strictly when its triggering module reaches `Planning`:

| Extension ID | Capability | Trigger Module | Status / Key Details |
| :--- | :--- | :--- | :--- |
| `F0.14` | Institutional Timezone Column & Date Helpers | Module `01` (`DOQ-007` Resolved) | **Completed**: Applied `002_schools_timezone.sql` (`schools.timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata'`), enabled `dateStrings: ["DATE"]` in `pool.js`, and implemented `resolveSafeTimezone` / `getSchoolDate` in `dashboard.helpers.js` |
| `F0.15` *(Proposed)* | Shared Notification & Media Ports | Modules `04`, `08`, `09` (`DOQ-013`, `DOQ-019`) | Abstract `StorageService` (private S3/GCS pre-signed upload tickets + MIME validation) and shared `notifications` write interface |
| `F0.16` *(Proposed)* | WebSocket Gateway & Handshake Auth | Module `05` (`LC-11`) & `08` (`CN-09`) | Mount `ws`/Socket.IO sharing JWT + DB active verification and room tenant isolation (`schoolId`) |
| `F0.17` *(Proposed)* | Auth Security & Ops Hardening | Module `10` (`PS-07`/`PS-08`) | `POST /api/v1/auth/change-password`, `token_version` / logout-all revocation (`DOQ-018`), `express-rate-limit` on `/auth/login`, structured logging (`pino`) |
