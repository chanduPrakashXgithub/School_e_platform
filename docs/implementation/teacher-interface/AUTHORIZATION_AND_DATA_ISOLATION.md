# Authorization, Authentication & Data Isolation Model

> **Verified Implementation**: [`authenticate.middleware.js`](../../../backend/src/middlewares/authenticate.middleware.js), [`tenant-context.middleware.js`](../../../backend/src/middlewares/tenant-context.middleware.js), [`authorize.middleware.js`](../../../backend/src/middlewares/authorize.middleware.js), [`teacher-assignment.middleware.js`](../../../backend/src/middlewares/teacher-assignment.middleware.js), [`auth.service.js`](../../../backend/src/modules/auth/auth.service.js)

---

## 1. Authentication Contract (Existing Implemented)

The backend uses **stateless JWT access tokens paired with live MySQL status checks** (`ADR-003`):

1. **Login (`POST /api/v1/auth/login`)**:
   - Accepts `{ schoolCode, email, password }` validated by [`auth.validator.js`](../../../backend/src/modules/auth/auth.validator.js).
   - Queries `users` joined with `schools` on `schools.code = ?` and `LOWER(users.email) = LOWER(?)`.
   - Verifies active school & active user (`is_active = 1`) and `bcrypt.compare(password, user.password_hash)`.
   - Signs HS256 JWT via `jsonwebtoken` with claims `{ userId, schoolId, role, teacherId }` (where `teacherId = role === 'TEACHER' ? String(user.id) : null`), `issuer: "school-learning-platform"`, `audience: "school-learning-platform-api"`, `expiresIn: env.JWT_EXPIRES_IN` (default `15m`).
   - Updates `users.last_login_at`.
2. **Request Verification (`authenticate` middleware)**:
   - Parses `Authorization: Bearer <token>`. Missing header -> `401 AUTH_TOKEN_MISSING`; invalid/tampered -> `401 AUTH_TOKEN_INVALID`; expired -> `401 AUTH_TOKEN_EXPIRED`.
   - Executes live query against `users INNER JOIN schools` ensuring both `users.is_active = 1` and `schools.is_active = 1` (`401 AUTH_ACCOUNT_INACTIVE`), plus exact role parity (`token.role === db.role`, else `401 AUTH_TOKEN_INVALID`).
   - Freezes `req.user`:
     ```javascript
     req.user = Object.freeze({
         userId: String(user.id),
         schoolId: String(user.school_id),
         role: user.role,
         teacherId: user.role === USER_ROLES.TEACHER ? String(user.id) : null
     });
     ```

### Planned Shared Auth Gaps Needed by Later Modules
- **Refresh Tokens / Logout Revocation / Password Change** (`Module 10` `PS-07`/`PS-08`): Not implemented yet in `auth/`.
- **WebSocket Handshake Auth** (`Module 05` `LC-11`, `Module 08` `CN-09`): Must reuse the exact same JWT verification + active DB status lookup during WebSocket upgrade, storing verified `{ userId, schoolId, role }` on socket state (and enforcing `teacher_assignments` / `student_enrollments`).
- **`CONTENT_ADMIN` Role** (`Module 04`/`09`): Not yet in `USER_ROLES` or `users.role` ENUM.

---

## 2. Server-Authoritative Multi-Tenancy (`tenantContext`)

Implemented in [`tenant-context.middleware.js`](../../../backend/src/middlewares/tenant-context.middleware.js):

1. Confirms `req.user` and `req.user.schoolId` exist (else `401 AUTH_REQUIRED`).
2. Recursively scans `req.params`, `req.query`, `req.body`, and HTTP headers (`x-school-id`, `school-id`, `school_id`, `schoolid`) for **any client-supplied tenant key** matching `schoolid` / `school_id`.
3. If present, immediately aborts with **`403 FORBIDDEN` (`CLIENT_TENANT_OVERRIDE`)** — even if the value matches the user's own school.
4. Sets immutable `req.context = Object.freeze({ schoolId: req.user.schoolId })`.

**Mandatory Downstream Rule**: Every controller/service/repository across Modules `01`–`10` MUST pass `req.context.schoolId` (never `req.body.schoolId` or `req.params.schoolId`) into SQL `WHERE school_id = ?` clauses.

---

## 3. Role-Based & Attribute-Based Access Control (RBAC & ABAC)

### 3.1 Verified Role Matrix
| Role (`USER_ROLES`) | Status | Teacher Endpoints (`/api/v1/teacher/*`) | Shared Section Endpoint (`/api/v1/classes/sections/:sectionId`) | Auth Endpoints |
| :--- | :--- | :--- | :--- | :--- |
| `TEACHER` | Active | Allowed where route lists `authorizeRole(TEACHER)` AND passes ownership/section scope checks | Allowed ONLY if actively assigned in `teacher_assignments` | `login`, `me` |
| `SCHOOL_ADMIN` | Active | **Currently Denied** on `teacher-dashboard` (`authorizeRole(TEACHER)`); check per-module (`DOQ-017`) | **Bypasses** teacher section assignment check inside `teacher-assignment.middleware.js` | `login`, `me` |
| `STUDENT` | Enum Only | **Denied** (`403 ROLE_ACCESS_DENIED`) | **Denied** (`403 ROLE_ACCESS_DENIED`) | `login`, `me` |

### 3.2 Teacher Assignment Verification (`requireTeacherSectionAssignment`)
Implemented in [`teacher-assignment.middleware.js`](../../../backend/src/middlewares/teacher-assignment.middleware.js):
- Extracts `sectionId` (`req.validated.params.sectionId`, `req.params.sectionId`, or query/body `sectionId`).
- Checks `teacher_assignments`:
  ```sql
  WHERE school_id = ? AND teacher_id = ? AND section_id = ? AND is_active = 1
    AND (start_date IS NULL OR start_date <= CURRENT_DATE())
    AND (end_date IS NULL OR end_date >= CURRENT_DATE())
  ```
- Note: Time-bounded date evaluation (`start_date`/`end_date`) is supported in schema/design (`My_Classes_and_Students`, `dashboard.repository.js` checks active dates — verify exact SQL predicate in [`teacher-assignment.middleware.js`](../../../backend/src/middlewares/teacher-assignment.middleware.js) before reuse; `DOQ-009` tracks `CURRENT_DATE()` vs school timezone boundary).

### 3.3 Ownership Rules Beyond Sections (Modules 03–10)
Because not all resources are direct `:sectionId` lookups, Modules `04`–`10` must enforce resource-level ownership in services/repositories:
- **Teacher-Created Lessons (`Module 04`)**: Owned by `owner_teacher_id = req.user.teacherId` (or shared within school when explicitly shared/co-taught and permitted). Editing requires lock ownership and `DRAFT` state (published versions are immutable).
- **Live Classroom Sessions (`Module 05`)**: Host must be the owning/assigned teacher for `section_id` within `school_id`; students may only join sessions belonging to their active `student_enrollments.section_id` in the same school.
- **Assessments & Grading (`Module 06`)**: Authoring/editing/releasing belongs to the owning/assigned teacher; published assessment versions are immutable once attempts exist. Students cannot view unreleased scores, answer keys, or peer submissions.
- **Notifications, Messages & Profile (`Modules 08 & 10`)**: Notifications strictly scoped to `recipient_user_id = req.user.userId AND school_id = req.context.schoolId`; user preferences & editable profile fields strictly self-scoped (`user_id = req.user.userId`) with field allowlists blocking changes to `role`, `school_id`, `is_active`, or `teacher_assignments`.

---

## 4. `403` vs `404` & Anti-Enumeration Policy

1. **Cross-School Resource ID Access**: Queries include `AND school_id = ?` (`req.context.schoolId`). A record belonging to School B does not exist in School A's tenant slice and returns **`404 NOT_FOUND`** — preventing cross-school existence probing.
2. **Same-School Unassigned Section (`requireTeacherSectionAssignment`)**: Returns **`403 SECTION_ASSIGNMENT_REQUIRED`** when the route explicitly targets an unauthorized section within the teacher's school (verified by `test/api.test.js` & `test/security.test.js`).
3. **Student Search & Profiles (`Module 02`)**: Empty/out-of-scope searches return `200` with `[]` rather than exposing whether a student exists in an unassigned section.
4. **Student PII Safeguarding (`Modules 02, 06, 07, 08`)**: Teacher endpoints must never return password hashes, system tokens, guardian financial data, unapproved medical/welfare secrets, or full cross-school directory records. Guardian contact fields (if added in `student_profiles`) must follow explicit role/purpose gating (`DOQ-014`).
