# Module 10 — Teacher Profile & Settings: Sequential Task Breakdown

> Provisional files under `src/modules/teacher-profile/` and shared `src/modules/auth/` extensions *(verify in Task B)*.

| Task ID | Feature(s) | Description | Dependencies | Provisional Files | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `T10-01` | Gate (`DOQ-013`, `018`, `019`) | Confirm editable field matrix, Shared Auth `token_version`/sessions schema, & `user_preferences` representation | Mod `00`, `02`, `08` | Schema & field policy approval | Sign-off recorded |
| `T10-02` | Schema (`010` + Auth) | Create `user_preferences`, optional `teacher_profiles`/`teacher_profile_audit`, & `users.token_version` migration | `T10-01` | `src/database/migrations/010_teacher_profile_settings.sql` | `npm run migrate`, composite FK checks |
| `T10-03` | `PS-01`, `PS-02`, `PS-03` | Implement Profile Overview, Privacy Summary, Read-only Assignments view & Allowlisted Profile Edit + audit logging (`PS-09`) | `T10-02` | `src/modules/teacher-profile/*` | Mass-assignment & field allowlist tests |
| `T10-04` | `PS-05`, `PS-06` (`TD-08`) | Implement `user_preferences` (UI settings + deferred `TD-08` widgets) & Shared Notification Settings proxy | `T10-03`, Mod `08` (`CN-04`) | `src/modules/teacher-profile/*`, `teacher-dashboard/` (`TD-DEFER-01`) | Preference key validation & `TD-08` integration test |
| `T10-05` | `PS-04` | Integrate Shared Private `media_assets` pre-signed avatar upload/complete/delete (`StorageService`) | `T10-03`, `T00-EXT-04` | `src/modules/teacher-profile/*`, `src/core/storage/*` | Image MIME validation & cleanup tests |
| `T10-06` | `PS-07`, `PS-08` | Implement Shared Auth `change-password`, `token_version` invalidation (`T00-EXT-07`) & sessions summary | `T10-02`, `T00-EXT-07` | `src/modules/auth/*`, `src/middlewares/authenticate.middleware.js`, `src/modules/teacher-profile/*` | Old JWT immediately `401` after password change |
| `T10-07` | `PS-10` | Full Profile & Settings acceptance & security test suite | `T10-06` | `test/teacher-profile/*.test.js` | Suite `0` failures |
