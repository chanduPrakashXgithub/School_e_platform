# Module 00 — Shared Backend Foundation

> **Implementation Status**: `Completed` (Phase 0 Baseline verified; incremental shared extensions planned for future modules)  
> **Code Location**: [`backend/src/`](../../../../backend/src/) (`config/`, `core/`, `database/`, `middlewares/`, `routes/`, `modules/{health,auth,classes}/`)  
> **Existing Backend Docs**: [`MODULE_0_OVERVIEW.md`](../../../../backend/docs/modules/MODULE_0_SHARED_BACKEND_FOUNDATION/MODULE_0_OVERVIEW.md), [`audit/MODULE_0_IMPLEMENTATION_AUDIT.md`](../../../../backend/docs/modules/MODULE_0_SHARED_BACKEND_FOUNDATION/audit/MODULE_0_IMPLEMENTATION_AUDIT.md)

---

## 1. Module Overview (Section A)

Module 00 establishes the minimum viable, production-hardened runtime, database, security, multi-tenancy, validation, and testing foundation required before implementing any Teacher Interface module. Per [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx), it intentionally avoids building unrelated platform-wide services (WebSockets, object storage, queues, full admin CRUD) until later modules trigger genuine requirements.

### Responsibilities
- Boot Express `^5.3.0` on Node.js ESM (`"type": "module"`) with graceful `SIGINT`/`SIGTERM` shutdown.
- Validate environment configuration at startup via fail-fast Zod schemas.
- Manage pooled MySQL 8.4 connections (`mysql2/promise`), raw SQL execution helpers, and explicit ACID transactions (`withTransaction`).
- Enforce server-authoritative multi-tenancy (`req.context.schoolId`), JWT authentication (`HS256` + DB active check), RBAC (`authorizeRole`), and teacher section ABAC (`requireTeacherSectionAssignment`).
- Provide standardized JSON envelopes (`ApiResponse.success`) and operational error mapping (`AppError`).
- Manage deterministic SQL schema migrations (`GET_LOCK` + SHA-256 checksums) and idempotent pilot seeding.

### Out of Scope for Phase 0 Foundation
- School Admin CRUD endpoints for schools/classes/sections/teachers (`DOQ-015`).
- Refresh tokens, password reset, and session revocation (`DOQ-018` — deferred until Module 10).
- WebSocket gateway (`Module 05` `LC-11`), Object Storage (`Module 04`/`09`), Rate Limiting & Pino structured logs (`MODULE_0_ISSUES_AND_RECOMMENDATIONS.md`).

---

## 2. Existing Repository Analysis (Section B)

| Category | Verified Existing Implementation | Notes & Remaining Shared Gaps |
| :--- | :--- | :--- |
| **Routes** | `/health`, `/api/v1/health`, `/api/v1/auth/login`, `/api/v1/auth/me`, `/api/v1/classes/sections/:sectionId` | All verified against live MySQL (`200`, `400`, `401`, `403`, `404` covered) |
| **Middlewares** | `request-id`, `authenticate`, `tenant-context`, `authorize`, `teacher-assignment`, `validate`, `error-handler` | Reused unchanged across Modules `01`–`10` |
| **Database Layer** | `pool.js`, `query.js`, `transaction.js`, `base.repository.js`, `migrator.js`, `001_core_foundation.sql`, `001_pilot_school_seed.sql` | `BaseRepository.ALLOWED_TABLES` excludes `schools` & future tables (`DOQ-010`) |
| **Auth / Constants** | `constants.js`, `env.js`, `database.js`, `modules/auth/*` | Missing `CONTENT_ADMIN` role (`DOQ-011`) and password-change endpoints (`DOQ-018`) |
| **Tests & Scripts** | `test/{security,validation,api}.test.js`, `scripts/{check-db,migrate,seed,create-admin,test-tenant}.js` | `18` foundation tests + DB/tenant scripts verified passing |

---

## 3. Navigation Within Module 00 Documentation

| File | Coverage |
| :--- | :--- |
| [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) | Architecture, request pipeline, future shared extensions strategy, learning concepts |
| [`FEATURES.md`](./FEATURES.md) | Complete breakdown of `F0.1`–`F0.13` plus planned shared extensions |
| [`API_SPECIFICATION.md`](./API_SPECIFICATION.md) | Verified endpoints (`/health`, `/auth/*`, `/classes/sections/:sectionId`), envelopes, error codes |
| [`DATABASE_DESIGN.md`](./DATABASE_DESIGN.md) | Live 8-table schema, `migrator.js`, `withTransaction`, `BaseRepository`, planned core extensions |
| [`SECURITY_AND_VALIDATION.md`](./SECURITY_AND_VALIDATION.md) | JWT + DB check, `CLIENT_TENANT_OVERRIDE`, RBAC/ABAC, Zod strict schemas, hardening backlog |
| [`TESTING_AND_ACCEPTANCE.md`](./TESTING_AND_ACCEPTANCE.md) | Verified `18` foundation tests, CLI checks, and acceptance criteria |
| [`TASK_BREAKDOWN.md`](./TASK_BREAKDOWN.md) | Completed baseline checklist & sequential extension tasks triggered by later modules |
