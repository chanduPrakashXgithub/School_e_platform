# Backend Architecture Specification

> **Status**: Verified Existing Implementation (`backend/src/`) + Approved Evolution Guidelines (`ADR-001`–`ADR-005`)  
> **Primary References**: [`BACKEND_TECHNICAL_DECISIONS.md`](../../../backend/docs/BACKEND_TECHNICAL_DECISIONS.md), [`BACKEND_DEVELOPMENT_MASTER_PLAN.md`](../../../backend/docs/BACKEND_DEVELOPMENT_MASTER_PLAN.md), [`src/app.js`](../../../backend/src/app.js)

---

## 1. Architectural Pattern: Modular Monolith (`ADR-001`)

The backend is implemented as a **single deployable Node.js ES Module monolith** (`"type": "module"` in [`backend/package.json`](../../../backend/package.json)) running on Express `^5.3.0` and MySQL `8.4`.

### Core Architectural Principles
1. **Strict Module Encapsulation**: Domain logic lives inside `backend/src/modules/<module-name>/`. Modules expose explicit service/adapter interfaces to other modules and **never** mutate tables owned by another domain module directly.
2. **Authoritative Read Projections**: Read-heavy modules (Module 01 Teacher Dashboard, Module 07 Performance & Learning Analytics) consume data through service adapters or read queries without duplicating master records.
3. **Just-In-Time Technology Introduction**: Per [`Teacher_Interface_implementation_plan.docx`](../../../Teacher_Interface_implementation_plan.docx), only Node.js + Express + MySQL are active in Phases 0–3. Additional infrastructure is deferred until genuinely required:
   - **WebSockets (`ws` or `Socket.IO`)**: Deferred until Module 05 (Live Classroom) and optional Module 08 real-time alert delivery.
   - **Private Object Storage (S3/GCS)**: Deferred until Modules 04/09/10 media uploads (`TS-07`, `TR-04`, `PS-04`).
   - **Background Job Queues**: Deferred until async media scanning, snapshot aggregation (`TA`), or scheduled delivery warrants them.

---

## 2. Verified Directory Architecture (`backend/src/`)

```text
backend/src/
├── app.js                            # Express 5 app assembly, global security middleware, /health, /api/v1 mount, 404 & errorHandler
├── server.js                         # HTTP listener bootstrap & graceful SIGINT/SIGTERM shutdown + DB pool close
├── config/
│   ├── constants.js                  # USER_ROLES (SCHOOL_ADMIN, TEACHER, STUDENT), HTTP status codes, domain enums
│   ├── database.js                   # MySQL pool configuration derived from env.js
│   └── env.js                        # Fail-fast Zod validation of process.env
├── core/
│   ├── database/
│   │   ├── pool.js                   # mysql2/promise pool (10 connections), checkDatabaseConnection, closeDatabasePool
│   │   ├── query.js                  # executeQuery & executeMutation parameterized helpers
│   │   ├── transaction.js            # withTransaction (BEGIN / COMMIT / ROLLBACK wrapper)
│   │   └── base.repository.js        # Tenant-scoped helper (ALLOWED_TABLES allowlist, WHERE school_id = ?)
│   ├── errors/                       # AppError hierarchy (ValidationError 400, UnauthorizedError 401, ForbiddenError 403, NotFoundError 404, ConflictError 409)
│   └── http/
│       └── response.js               # ApiResponse.success deterministic envelope helper
├── database/
│   ├── migrator.js                   # GET_LOCK('school_learning_platform_migrations', 10) + SHA-256 checksum runner
│   ├── migrations/                   # Versioned raw SQL DDL scripts (currently 001_core_foundation.sql)
│   └── seeds/                        # Idempotent seed SQL scripts (001_pilot_school_seed.sql)
├── middlewares/
│   ├── request-id.middleware.js      # Injects UUIDv4 res.locals.requestId & X-Request-ID header
│   ├── authenticate.middleware.js    # HS256 JWT verify + live DB active user/school/role verification
│   ├── tenant-context.middleware.js  # Locks req.context.schoolId & blocks CLIENT_TENANT_OVERRIDE
│   ├── authorize.middleware.js       # authorizeRole(...allowedRoles)
│   ├── teacher-assignment.middleware.js # requireTeacherSectionAssignment (active teacher_assignments check, SCHOOL_ADMIN bypass)
│   ├── validate.middleware.js        # Zod validation over { body: req.body ?? {}, query: req.query ?? {}, params: req.params ?? {} }
│   └── error-handler.middleware.js   # Maps INVALID_JSON SyntaxError & AppError subclasses; hides non-operational stacks
├── modules/
│   ├── health/                       # Readiness probe (/api/v1/health)
│   ├── auth/                         # POST /api/v1/auth/login & GET /api/v1/auth/me
│   ├── classes/                      # Minimal section probe GET /api/v1/classes/sections/:sectionId
│   └── teacher-dashboard/            # Module 01 REST controller, service, repository, validator & 4 upstream adapters
└── routes/
    └── v1/index.js                   # Master /api/v1 router
```

### Standard Module Layout Convention
Every domain module implemented in Phases 02–10 should follow the verified vertical-slice pattern established in `teacher-dashboard/` and `auth/`:

```text
backend/src/modules/<module-name>/
├── <module>.routes.js        # Middleware pipeline + Zod validate() + controller binding
├── <module>.validator.js     # Strict Zod schemas ({ body, query, params })
├── <module>.controller.js    # Reads req.context / req.user / req.validated, calls service, returns ApiResponse.success
├── <module>.service.js       # Business rules, transactions, orchestration, cross-module adapter calls
├── <module>.repository.js    # Parameterized SQL queries always scoped by school_id
└── adapters/                 # Optional outbound read/write interfaces to peer domain modules
```

---

## 3. Verified Request Lifecycle Pipeline

Every HTTP request enters [`src/app.js`](../../../backend/src/app.js) and passes through an ordered, deterministic chain:

```text
Incoming HTTP Request
   │
   ▼
[requestIdMiddleware]      ── Generates UUIDv4 X-Request-ID & sets res.locals.requestId
   │
   ▼
[helmet() & cors(corsOptions)] ── Security headers + CORS origin whitelist from env.CORS_ORIGINS
   │
   ▼
[express.json({limit:"1mb"}) & urlencoded] ── Malformed JSON caught later as 400 INVALID_JSON
   │
   ├── GET /health ─────────▶ Process liveness JSON ({ status: "healthy", requestId })
   │
   ▼
[/api/v1 Router (src/routes/v1/index.js)]
   │
   ├── Route Middleware Chain (per endpoint):
   │     1. authenticate                   ── HS256 JWT + live MySQL users JOIN schools check -> req.user (frozen)
   │     2. tenantContext                  ── Sets req.context.schoolId -> throws 403 CLIENT_TENANT_OVERRIDE on client schoolId
   │     3. authorizeRole(...)             ── Verifies req.user.role in allowlist -> 403 ROLE_ACCESS_DENIED
   │     4. validate(zodSchema)            ── Strict Zod parse -> populates req.validated -> 400 VALIDATION_ERROR
   │     5. requireTeacherSectionAssignment── (When route has section scope) -> 403 SECTION_ASSIGNMENT_REQUIRED
   │     6. Controller ─▶ Service ─▶ Repository ─▶ MySQL Pool / withTransaction
   │     7. ApiResponse.success(...)       ── Standard JSON envelope
   │
   ├── Unmatched Route ────▶ Throws NotFoundError (404 NOT_FOUND)
   │
   ▼
[errorHandler]             ── Normalizes SyntaxError (400), AppError (4xx), or unexpected Error (500)
```

---

## 4. Standard Response & Error Envelopes (`ADR-004`)

### Success Envelope (`src/core/http/response.js`)
```json
{
  "success": true,
  "data": {},
  "meta": {
    "requestId": "uuid-v4"
  },
  "error": null
}
```

### Error Envelope (`src/middlewares/error-handler.middleware.js`)
```json
{
  "success": false,
  "data": null,
  "meta": {
    "requestId": "uuid-v4"
  },
  "error": {
    "code": "ERROR_CODE_STRING",
    "message": "Human readable explanation",
    "details": null
  }
}
```

### Verified Error Code Catalog (Implemented in Module 00)
| HTTP Status | Class / Source | Verified `error.code` Values |
| :--- | :--- | :--- |
| `400` | `errorHandler` / `ValidationError` | `INVALID_JSON`, `VALIDATION_ERROR` |
| `401` | `UnauthorizedError` | `UNAUTHORIZED`, `AUTH_REQUIRED`, `AUTH_TOKEN_MISSING`, `AUTH_TOKEN_INVALID`, `AUTH_TOKEN_EXPIRED`, `AUTH_ACCOUNT_INACTIVE`, `INVALID_CREDENTIALS`, `INVALID_USER_ROLE` |
| `403` | `ForbiddenError` | `FORBIDDEN`, `ROLE_ACCESS_DENIED`, `CLIENT_TENANT_OVERRIDE`, `SECTION_ACCESS_DENIED`, `SECTION_ASSIGNMENT_REQUIRED` |
| `404` | `NotFoundError` | `NOT_FOUND` |
| `409` | `ConflictError` | `CONFLICT` |
| `503` | Health route (`health.routes.js`) | `DATABASE_UNAVAILABLE` |
| `500` | `errorHandler` fallback | `INTERNAL_SERVER_ERROR` |

---

## 5. Adapter Pattern & Graceful Degradation (Module 01 Precedent)

Because Teacher Dashboard (`Module 01`) sits ahead of upstream domain modules (`03` Timetable, `04` Studio, `05` Live Classroom, `06` Assessment Management, `08` Communication & Notifications), `backend/src/modules/teacher-dashboard/adapters/` defines explicit in-process **port adapters**:

- `timetable.adapter.js` (`getDailySchedule`, `getUpcomingSchedule`, `getTodayMetrics`)
- `studio.adapter.js` (`getLessonMetrics`, `getRecentDrafts`)
- `assessment.adapter.js` (`getGradingMetrics`, `getPendingGradingTasks`)
- `notification.adapter.js` (`getUnreadCount`, `getRecentAlerts`)

**Contract Rule**: Adapters execute via `Promise.allSettled` in `dashboard.service.js`, never import internal repositories directly across modules once upstream services exist, and return structured status metadata (`OK` vs `UNAVAILABLE` / `DEGRADED`) so a single missing or failing dependency never breaks the whole dashboard response.

---

## 6. Planned Evolution Boundaries (Modules 04–10)

| Capability | Trigger Module | Target Architectural Boundary |
| :--- | :--- | :--- |
| **Media Upload & Private Delivery** | `Module 04` (`TS-07`), `Module 09` (`TR-04`), `Module 10` (`PS-04`) | Shared Media Asset service storing metadata in MySQL (`media_assets`) and binaries in private S3-compatible object storage with signed URLs and quarantine scanning. Never store binaries in MySQL BLOBs. |
| **WebSocket Real-Time Gateway** | `Module 05` (`LC-11`), `Module 08` (`CN-09`) | Stateful real-time transport sharing the JWT authentication secret and Redis pub/sub only if multi-instance scaling is introduced; server remains sole authority over slide pointer, state transitions, and timers. |
| **Async Background Workers** | `Module 07` (`TA`), `Module 08` (`CN-08`), `Module 04` media | Asynchronous worker boundary decoupled from HTTP request latency for bulk fan-out notifications, analytics snapshots, or virus scans. |
| **AI Services** | Deferred (`_Project_Overview_.docx`) | Isolated outside synchronous classroom and assessment critical paths; not a blocker for Modules `00`–`10` core backend. |
