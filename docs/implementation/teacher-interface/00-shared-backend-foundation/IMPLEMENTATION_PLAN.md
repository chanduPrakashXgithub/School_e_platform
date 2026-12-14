# Module 00 — Shared Backend Foundation: Implementation Plan

> **Primary References**: [`ARCHITECTURE.md`](../ARCHITECTURE.md), [`BACKEND_DEVELOPMENT_MASTER_PLAN.md`](../../../../backend/docs/BACKEND_DEVELOPMENT_MASTER_PLAN.md), [`MODULE_0_OVERVIEW.md`](../../../../backend/docs/modules/MODULE_0_SHARED_BACKEND_FOUNDATION/MODULE_0_OVERVIEW.md)

---

## 1. Established Architecture & Execution Flow (Section D & M)

Module 00 implements a strict layered flow inside every `/api/v1` request:

1. **Startup Phase (`src/server.js`)**:
   - Imports [`env.js`](../../../../backend/src/config/env.js), which parses `process.env` through Zod and aborts immediately if `DB_*`, `PORT`, `CORS_ORIGINS`, or `JWT_SECRET` (<32 chars) fail validation.
   - Calls `checkDatabaseConnection()` before opening the Express listener.
   - Registers `SIGINT`/`SIGTERM` handlers to stop accepting connections and call `closeDatabasePool()`.
2. **Global Express Pipeline (`src/app.js`)**:
   - `requestIdMiddleware`: assigns UUIDv4 `X-Request-ID` header and `res.locals.requestId`.
   - `helmet()`: configures hardened HTTP security headers.
   - `cors(corsOptions)`: enforces strict origin whitelist parsed from `CORS_ORIGINS`.
   - `express.json({ limit: "1mb" })` & `express.urlencoded({ extended: true, limit: "1mb" })`: bounds payload size and triggers JSON `SyntaxError` on corrupt JSON.
   - `GET /health`: database-free liveness check.
   - `app.use("/api/v1", v1Router)`: mounts modular domain routers.
   - Trailing middleware converts unknown routes into `NotFoundError` (`404 NOT_FOUND`) and passes all errors into `errorHandler`.
3. **Domain Route Pipeline (`src/modules/*`)**:
   - `authenticate` -> `tenantContext` -> `authorizeRole(...)` -> `validate(zodSchema)` -> optional `requireTeacherSectionAssignment` -> controller -> service -> repository (`executeQuery` / `withTransaction`).

---

## 2. How Core Subsystems Work (Learning Reference — Section M)

### Why Stateless JWT + Database Active Check? (`ADR-003`)
Pure stateless JWTs cannot revoke a deactivated teacher or deactivated school before `exp` (`15m`). Rather than introducing Redis in Phase 0, [`authenticate.middleware.js`](../../../../backend/src/middlewares/authenticate.middleware.js) verifies the cryptographic HS256 token and runs a single primary-key/composite-index lookup joining `users` and `schools` to check `users.is_active = 1`, `schools.is_active = 1`, and exact `role` parity (`AUTH_ACCOUNT_INACTIVE` / `AUTH_TOKEN_INVALID`).

### Why Composite Foreign Keys + `tenantContext`? (`ADR-002`)
Single-layer application `WHERE` clauses can be forgotten by a developer. Enforcing **both** layers ensures defense in depth:
- **HTTP Layer (`tenantContext`)**: Recursively inspects `params`, `query`, `body`, and headers (`x-school-id`, `school-id`, etc.) and throws `403 CLIENT_TENANT_OVERRIDE` if a client attempts to pass any tenant identifier, locking `req.context.schoolId = req.user.schoolId`.
- **SQL Layer**: Composite `UNIQUE (school_id, id)` on parent tables + `FOREIGN KEY (school_id, parent_id) REFERENCES parent(school_id, id)` on child tables guarantees MySQL InnoDB rejects any cross-school association even if buggy application SQL tries to link two schools.

### Why Custom Raw-SQL Migrator + `GET_LOCK`? (`ADR-005`)
[`migrator.js`](../../../../backend/src/database/migrator.js) acquires MySQL named lock `GET_LOCK('school_learning_platform_migrations', 10)`, hashes each `.sql` file with SHA-256, rejects historical edits (`checksum` mismatch), runs pending migrations in numeric filename order, and logs them in `schema_migrations` — keeping zero ORM lock-in and full visibility over MySQL DDL.

---

## 3. Incremental Shared Extension Strategy (Do Not Overbuild Early)

Module 00 must **only** be extended when an active feature module reaches that dependency gate:

| Trigger Module | Shared Extension Needed | Tracking Decision |
| :--- | :--- | :--- |
| **Module 01 (Completed Core TZ)** | Applied `002_schools_timezone.sql` + `pool.js` `dateStrings: ["DATE"]` | `DOQ-007` (Resolved) |
| **Module 02** | Update `BaseRepository.ALLOWED_TABLES` (if used) + approve `003_students_and_enrollments.sql` *(shifted from `002`)* (`teacher_subject_assignments`) | `DOQ-008`, `DOQ-010` |
| **Module 03** | Verify UTC MySQL session / assignment date-window checks against `schools.timezone` | `DOQ-006`, `DOQ-009` |
| **Module 04 / 09** | Decide `CONTENT_ADMIN` role + minimal Curriculum hierarchy tables + Private Object Storage service (`StorageService`) | `DOQ-011`, `DOQ-013` |
| **Module 05 / 08** | Shared WebSocket authentication adapter + Shared Notification Delivery core (`notifications`) | `DOQ-002`, `DOQ-019` |
| **Module 10 & Production Hardening** | `POST /api/v1/auth/change-password`, session/token revocation (`token_version`), `express-rate-limit` on `/auth/login`, structured logger (`pino`) | `DOQ-018`, `MODULE_0_ISSUES_AND_RECOMMENDATIONS.md` |
