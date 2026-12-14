# Module 00 — Security, Validation & Error Handling

> **Cross-Reference**: See [`AUTHORIZATION_AND_DATA_ISOLATION.md`](../AUTHORIZATION_AND_DATA_ISOLATION.md) for the complete RBAC/ABAC and multi-tenancy reference.

---

## 1. Environment & HTTP Hardening

1. **Fail-Fast Config (`src/config/env.js`)**: Validates `PORT`, `NODE_ENV`, `CORS_ORIGINS`, `DB_*`, `JWT_SECRET` (minimum `32` chars), and `JWT_EXPIRES_IN` via Zod at startup before listening.
2. **HTTP Headers (`helmet()`) & Origin Whitelist (`cors`)**: Rejects disallowed origins while preserving security headers on every response.
3. **Body Caps**: `express.json({ limit: "1mb" })` and `express.urlencoded({ extended: true, limit: "1mb" })` block oversized payload attacks; malformed JSON triggers `400 INVALID_JSON` cleanly in [`error-handler.middleware.js`](../../../../backend/src/middlewares/error-handler.middleware.js).

---

## 2. Request Validation Pipeline (`validate.middleware.js`)

Every route validator defines a strict Zod schema over `{ body, query, params }`:
- Normalizes missing GET/DELETE body via `body: req.body ?? {}`, `query: req.query ?? {}`, `params: req.params ?? {}` (Audit Issue 1 fix).
- Uses `.strict()` so unexpected/injected keys (`schoolId`, `role`, mass-assignment fields) fail immediately with `400 VALIDATION_ERROR`.
- Stores parsed, trimmed values on `req.validated` — controllers read `req.validated`, never raw unvalidated `req.body`/`req.query`.

---

## 3. Authentication, Tenant Isolation & Authorization Guards

| Middleware | Responsibility | Verified Failure Behavior |
| :--- | :--- | :--- |
| `authenticate` | Verifies HS256 JWT (`issuer`, `audience`, `exp`) + live SQL `users INNER JOIN schools` active & role check | `401 AUTH_TOKEN_MISSING` / `AUTH_TOKEN_INVALID` / `AUTH_TOKEN_EXPIRED` / `AUTH_ACCOUNT_INACTIVE` |
| `tenantContext` | Sets immutable `req.context.schoolId = req.user.schoolId`; recursively rejects any client `schoolId`/`x-school-id`/`school_id` | `401 AUTH_REQUIRED`, `403 CLIENT_TENANT_OVERRIDE` |
| `authorizeRole(...roles)` | Checks `req.user.role` against allowed `USER_ROLES` | `403 ROLE_ACCESS_DENIED` |
| `requireTeacherSectionAssignment` | Queries active `teacher_assignments` in `req.context.schoolId`; `SCHOOL_ADMIN` bypasses | `403 SECTION_ASSIGNMENT_REQUIRED` |

---

## 4. Operational Error Handling vs Unhandled Crashes

- Operational errors extend [`AppError`](../../../../backend/src/core/errors/app-error.js) (`ValidationError` 400, `UnauthorizedError` 401, `ForbiddenError` 403, `NotFoundError` 404, `ConflictError` 409) and serialize safely with `error.code`, `error.message`, `error.details`, and `meta.requestId`.
- Unexpected runtime/SQL errors log with `requestId` server-side and return generic `500 INTERNAL_SERVER_ERROR` without exposing SQL text, connection strings, or stack traces to clients.

---

## 5. Security Hardening Backlog (Pending Trigger Phases)

1. **`express-rate-limit` on `POST /api/v1/auth/login`**: Not yet installed (`MODULE_0_ISSUES_AND_RECOMMENDATIONS.md`); required before production / Module 10 `PS-08`.
2. **Structured JSON Logging (`pino`)**: Currently uses `console.log`/`warn`/`error` with `requestId`.
3. **Password Change & Token Version Revocation**: Required for Module 10 `PS-07`/`PS-08` (`DOQ-018`).
4. **Malware Scanning / Signed Media URLs**: Required before enabling binary uploads in Modules 04/09/10 (`DOQ-013`).
