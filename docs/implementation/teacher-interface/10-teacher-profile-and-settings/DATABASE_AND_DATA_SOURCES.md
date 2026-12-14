# Module 10 — Teacher Profile & Settings: Database & Data Sources

> **Live Schema Status**: Reuses existing live `users`, `schools`, `teacher_assignments` (`001_core_foundation.sql`); **optional preference/audit tables below (`Not Migrated`)**.

---

## 1. Existing Live Entities Reused (Do Not Duplicate)

- `users` (`001`): `id`, `school_id`, `name`, `email`, `password_hash`, `role`, `is_active`, `last_login_at` *(pending `token_version` `DOQ-018`)*
- `schools` (`001`): institution display metadata *(never overwritten by user timezone preference)*
- `teacher_assignments` (`001`) & `teacher_subject_assignments` *(planned `002`)*: read-only assignment summary
- Shared `media_assets` *(Mod `04` `DOQ-013`)* & Shared `notification_preferences` *(Mod `08` `DOQ-019`)*

## 2. Explicitly Prohibited Duplicate Tables (`Sec 12.5`)

NEVER create: `teacher_users`, `teacher_accounts`, `teacher_schools`, `teacher_subjects`, `teacher_sections`, `teacher_assignments`, `teacher_notification_preferences`, `teacher_media`, or `teacher_passwords`.

## 3. Proposed Tables (`Sec 12.3`–`12.4` — `Not Migrated`)

1. **`user_preferences`**: Shared preference table (`id`, `school_id`, `user_id`, `preference_key`, `preference_value` JSON/scalar, timestamps; `UNIQUE (school_id, user_id, preference_key)`) — persists theme, language, formatting, accessibility, and **`TD-08` Dashboard widget config** using strict allowlisted keys.
2. **`teacher_profiles`** *(Optional / Only if professional bio & avatar FK cannot cleanly extend user profile without altering `users`)*: `school_id`, `user_id` (`UNIQUE (school_id, user_id)`), `biography`, `profile_media_asset_id`.
3. **`teacher_profile_audit`** *(Optional if no global audit table exists)*: `id`, `school_id`, `user_id`, `actor_user_id`, `action`, `change_metadata` (sanitized keys only, zero passwords/secrets), `occurred_at`.
4. **`auth_sessions` / `users.token_version`** *(Shared Auth extension `DOQ-018`)*: Supports `PS-07`/`PS-08` active session visibility and password-change token revocation.
