# Module 10 — Teacher Profile & Settings: Feature Breakdown (`PS-01`–`PS-10`)

> **ID Authority**: [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx) (`PS-01`–`PS-10`). **All Statuses**: `Not Started`.

---

### `PS-01` — Profile Overview
- Aggregate authenticated teacher's identity (`users`), institutional details (`schools`), avatar asset link, professional bio, and active assignments (`GET /api/v1/teacher/profile`, `/profile/assignments`).
### `PS-02` — Personal Information
- Explicitly expose read-only vs editable field metadata & ownership hints (`GET /api/v1/teacher/profile/privacy-summary`) so the UI clearly explains read-only attributes without confusing failed edits.
### `PS-03` — Profile Editing
- Update only allowlisted personal profile fields (`PATCH /api/v1/teacher/profile`, e.g., professional biography) while strictly rejecting immutable identity/assignment/school fields (`VALIDATION_ERROR` / `403`).
### `PS-04` — Profile Image
- Pre-signed private avatar upload, completion check, and deletion (`POST /profile/image/upload-request`, `/complete`, `DELETE /profile/image`) backed by Shared `media_assets` (`DOQ-013`).
### `PS-05` — Preferences *(Includes Deferred `TD-08`)*
- Read and patch allowlisted preference keys (`GET`/`PATCH /api/v1/teacher/preferences`) for UI theme, language, date/time formats, accessibility flags, UI timezone display, and **Dashboard widget configuration (`TD-08`)** stored in `user_preferences`.
### `PS-06` — Notification Settings
- Manage notification channels & alert categories via Shared Notification Service (`GET`/`PATCH /api/v1/teacher/notification-preferences`, aligned with `Mod 08` `CN-04`).
### `PS-07` — Account Settings
- Expose account status, last login timestamp (`users.last_login_at`), email status, and active authentication session metadata (`GET /api/v1/teacher/account/security-summary`, `/account/sessions`).
### `PS-08` — Security Settings
- Authenticated self-service password change (`POST /api/v1/teacher/account/security/change-password`) & session/token revocation delegating to Shared Auth (`Mod 00` extension `DOQ-018`).
### `PS-09` — Profile History
- Record non-sensitive audit metadata for profile updates, preference changes, avatar changes, and password resets in `teacher_profile_audit` (never storing plaintext passwords or tokens).
### `PS-10` — Acceptance Testing
- Verify strict self-only ownership, mass-assignment block on `role`/`school_id`/`is_active`, JWT invalidation after password change, personal TZ not altering timetable, and avatar MIME checks (`TP-AC01`–`18`).
