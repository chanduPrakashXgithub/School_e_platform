# Module 00 — Task Breakdown (Baseline Ledger & Future Shared Extensions)

---

## 1. Completed Baseline Tasks (`F0.1`–`F0.13` — Verified Implemented)

| Task ID | Outcome Delivered | Primary Files | Verification |
| :--- | :--- | :--- | :--- |
| `T00-01` (`F0.1`) | Repository & domain model mapping completed | `backend/docs/modules/MODULE_0_*` | Audit complete |
| `T00-02` (`F0.2`, `F0.4`, `F0.5`) | ESM Express 5 app, Zod env config, graceful shutdown, `/api/v1` router | `src/{app,server}.js`, `src/config/*`, `src/routes/v1/index.js` | `api.test.js` |
| `T00-03` (`F0.3`, `F0.11`) | MySQL pool, `executeQuery`/`executeMutation`, `withTransaction`, `migrator.js`, `001_core_foundation.sql`, `001_pilot_school_seed.sql` | `src/core/database/*`, `src/database/*`, `scripts/*` | `db:check`, `migrate`, `seed` |
| `T00-04` (`F0.6`, `F0.7`) | `ApiResponse.success`, `AppError` hierarchy, `INVALID_JSON` 400 handler, Zod `validate` (`body ?? {}`) | `src/core/{errors,http}/*`, `src/middlewares/{request-id,validate,error-handler}.middleware.js` | `validation.test.js`, `api.test.js` |
| `T00-05` (`F0.8`, `F0.9`, `F0.10`) | JWT + DB active auth (`/auth/login`, `/auth/me`), `tenantContext`, `authorizeRole`, `requireTeacherSectionAssignment`, `/classes/sections/:sectionId` | `src/middlewares/{authenticate,tenant-context,authorize,teacher-assignment}.middleware.js`, `src/modules/{auth,classes}/*` | `security.test.js`, `api.test.js`, `test:tenant` |
| `T00-06` (`F0.12`, `F0.13`) | `node:test` test suite + foundation documentation | `backend/test/*`, `backend/docs/*`, `docs/implementation/teacher-interface/` | `npm test` (`81/81` cumulative) |

---

## 2. Sequenced Shared Extension Backlog (`Not Started` — Triggered JIT)

Do **not** implement these ahead of their triggering module. Execute via the 21-step workflow in [`IMPLEMENTATION_WORKFLOW.md`](../IMPLEMENTATION_WORKFLOW.md):

| Task ID | Description | Trigger Dependency | Provisional Target Files | Verification Steps |
| :--- | :--- | :--- | :--- | :--- |
| `T00-EXT-01` | Decide `BaseRepository.ALLOWED_TABLES` policy (`DOQ-010`) and UTC MySQL session / `public_id` convention (`DOQ-005`, `DOQ-006`) *(Note: migrations for Mod 02+ start at `003_*` because `002_schools_timezone.sql` was applied)* | Before Module `02` / `04` | `src/core/database/{base.repository,pool}.js` *(provisional)* | Tenant test + existing tests remain passing |
| `T00-EXT-02` *(Completed)* | Added `schools.timezone` column (`002_schools_timezone.sql`), `dateStrings: ["DATE"]` in `pool.js`, and IANA date helpers (`resolveSafeTimezone`, `getSchoolDate`, `addDaysIsoDate`) in `dashboard.helpers.js` (`F0.14`, `DOQ-007`) | Completed for Module `01` | `src/database/migrations/002_schools_timezone.sql`, `src/core/database/pool.js`, `src/modules/teacher-dashboard/dashboard.helpers.js` | `npm run migrate`, midnight TZ rollover tests (`dashboard.service.test.js`, `dashboard.repository.test.js`) |
| `T00-EXT-03` | Decide & provision Curriculum core (`units`/`chapters`/`topics`/`objectives` + `CONTENT_ADMIN` role) (`DOQ-011`) | Module `04` (`TS-02`) | `src/config/constants.js`, migration SQL *(provisional)* | Seed + foreign key integrity checks |
| `T00-EXT-04` | Shared Private Media `StorageService` port + `media_assets` contract (`F0.15`, `DOQ-013`) | Module `04` (`TS-07`) / `09` (`TR-04`) | `src/core/storage/*` *(provisional)* | Signed URL generation, MIME/size validation, tenant isolation tests |
| `T00-EXT-05` | Shared WebSocket authentication & room gateway (`F0.16`, `DOQ-002`) | Module `05` (`LC-11`) | `src/core/realtime/*`, `src/server.js` *(provisional)* | WS handshake 401/403 tests + multi-room isolation |
| `T00-EXT-06` | Shared `notifications` delivery port (`F0.15`, `DOQ-019`) | Module `08` (`CN-01`, `CN-08`) / `01` (`TD-05`) | Shared notification service/tables *(provisional)* | Unread count & alert delivery integration tests |
| `T00-EXT-07` | Auth security extensions (`POST /auth/change-password`, `logout-all`, `token_version`, `express-rate-limit`, `pino` logging) (`F0.17`, `DOQ-018`) | Module `10` (`PS-07`/`PS-08`) / Prod hardening | `src/modules/auth/*`, `src/middlewares/authenticate.middleware.js`, `src/app.js` *(provisional)* | Old token immediately rejected `401` after password change / logout-all |
