# Module 10 — Teacher Profile & Settings: Testing & Acceptance Criteria

> **Test Status**: Not Implemented (`0` Module 10 tests exist). Master Spec defines `TP-AC01`–`TP-AC18`.

## Planned Verification Suites (`PS-10`)
1. **Mass-Assignment Rejection (`PS-03`)**: `PATCH /teacher/profile` attempting to alter `role`, `schoolId`, `isActive`, `name`, or `email` fails (`400 VALIDATION_ERROR`).
2. **Preferences & `TD-08` Isolation (`PS-05`)**: Unknown preference keys rejected; updating `dashboard.widgets` persists across requests and shows up in Module `01` preference adapter cleanly.
3. **Password Change & Token Revocation (`PS-08`)**: Wrong `currentPassword` returns `401`; valid change bumps `token_version` and causes existing active JWTs to fail `401` on `GET /api/v1/auth/me`.
4. **Notification Preferences Sync (`PS-06`)**: Updating channel opt-ins reflects identically in Module `08` (`CN-04`).
5. **Audit Hygiene (`PS-09`)**: `teacher_profile_audit` records action metadata cleanly with zero credential leakage.

## Acceptance Checklist
- [ ] Editable vs Read-Only field matrix (`DOQ-018` + `Sec 6`) verified against strict Zod schemas.
- [ ] Zero duplicate tables (`teacher_users`, `teacher_passwords`, etc.) created.
- [ ] `TD-08` closed and linked cleanly via `user_preferences`.
