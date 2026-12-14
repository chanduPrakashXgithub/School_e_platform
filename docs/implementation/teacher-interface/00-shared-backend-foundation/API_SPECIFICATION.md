# Module 00 — Shared Foundation API Specification

> **Status**: All endpoints documented in Sections 1–4 are **Verified Existing Implemented** against live runtime code and HTTP checks.  
> **Global Response Envelope**: `{ success: boolean, data: object|null, meta: { requestId: string }, error: { code, message, details }|null }`

---

## 1. Process Liveness & Health Checks (`F0.2`, `F0.3`)

### 1.1 `GET /health`
- **Auth**: Public
- **Purpose**: Lightweight HTTP process liveness probe (no MySQL dependency).
- **Verified Response (`200 OK`)**: Returns `{ success: true, data: { status: "healthy", ... }, meta: { requestId }, error: null }`.

### 1.2 `GET /api/v1/health`
- **Auth**: Public | **Validation**: `healthQuerySchema` (`src/modules/health/health.validator.js`)
- **Purpose**: Application + MySQL readiness probe.
- **Verified Live Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "service": "school-learning-platform",
    "application": "healthy",
    "database": "connected"
  },
  "meta": { "requestId": "<uuid>" },
  "error": null
}
```
- **Error Response (`503 Service Unavailable`)**: `error.code = "DATABASE_UNAVAILABLE"` when MySQL pool check fails.

---

## 2. Authentication (`F0.8` — `src/modules/auth/`)

### 2.1 `POST /api/v1/auth/login`
- **Auth**: Public | **Validation**: `loginSchema` (`{ schoolCode, email, password }` strict)
- **Purpose**: Authenticate teacher or school admin within an institution and issue an HS256 JWT (`expiresIn: env.JWT_EXPIRES_IN`, default `15m`).
- **Verified Live Data Keys**:
  - `data`: `accessToken`, `tokenType`, `expiresIn`, `user`
  - `data.user`: `id`, `schoolId`, `schoolCode`, `name`, `email`, `role`
- **Error Responses**:
  - `400 INVALID_JSON` — malformed JSON body
  - `400 VALIDATION_ERROR` — missing/invalid `schoolCode`, `email`, `password`, or unexpected body keys
  - `401 INVALID_CREDENTIALS` — unknown user or wrong password
  - `401 AUTH_ACCOUNT_INACTIVE` — user or school has `is_active = 0`

### 2.2 `GET /api/v1/auth/me`
- **Auth**: Bearer JWT -> `authenticate` -> `tenantContext`
- **Purpose**: Resolve authenticated identity (`req.user`) and locked server-side school tenant (`req.context.schoolId`).
- **Verified Live Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "user": {
      "userId": "3",
      "schoolId": "1",
      "role": "TEACHER",
      "teacherId": "3"
    },
    "tenant": {
      "schoolId": "1"
    }
  },
  "meta": { "requestId": "<uuid>" },
  "error": null
}
```
- **Errors**: `401 AUTH_TOKEN_MISSING`, `401 AUTH_TOKEN_INVALID`, `401 AUTH_TOKEN_EXPIRED`, `401 AUTH_ACCOUNT_INACTIVE`, `403 CLIENT_TENANT_OVERRIDE` (if `?schoolId=` or `x-school-id` header supplied).

---

## 3. Shared Section Access Verification Probe (`F0.9` — `src/modules/classes/`)

### 3.1 `GET /api/v1/classes/sections/:sectionId`
- **Middleware Chain**: `authenticate` -> `tenantContext` -> `authorizeRole("SCHOOL_ADMIN", "TEACHER")` -> `validate(sectionParamsSchema)` -> `requireTeacherSectionAssignment`
- **Purpose**: Reference proof endpoint for RBAC + ABAC teacher section assignment verification + school isolation. (Preserved alongside future Module `02` `/api/v1/teacher/classes/*` routes.)
- **Params**: `sectionId` (positive integer string `/^[1-9]\d*$/`)
- **Verified Live Response (`200 OK` for Section 1 assigned to Teacher 3)**:
```json
{
  "success": true,
  "data": {
    "id": "1",
    "classId": "1",
    "academicYearId": "1",
    "name": "A"
  },
  "meta": { "requestId": "<uuid>" },
  "error": null
}
```
- **Errors**:
  - `403 ROLE_ACCESS_DENIED` (`STUDENT` role)
  - `403 SECTION_ASSIGNMENT_REQUIRED` (teacher not actively assigned to section, e.g. Section 2)
  - `403 CLIENT_TENANT_OVERRIDE` (client passed `schoolId`)
  - `404 NOT_FOUND` (cross-school or missing sectionId for `SCHOOL_ADMIN`)

---

## 4. Planned Foundation Auth Endpoints (`DOQ-018` — Not Implemented)

When Module 10 (`PS-07`/`PS-08`) is reached, `src/modules/auth/` is planned to extend with:
- `POST /api/v1/auth/change-password` (authenticated self-service password change + `token_version` bump)
- `POST /api/v1/auth/logout-all` (invalidate active JWTs via `token_version` increment)
- Optional `POST /api/v1/auth/refresh` (only if short-lived refresh token rotation is approved)
