# Module 10 — Teacher Profile & Settings

> **Module Code**: `10-teacher-profile-and-settings` (`PS-01`–`PS-10`)  
> **Implementation Status**: `Not Started` *(Also absorbs deferred Module 01 feature `TD-08` Dashboard Preferences)*  
> **Design Baseline**: [`SCHOOL LEARNING PLATFORM.docx`](../../../../SCHOOL%20LEARNING%20PLATFORM.docx) (`Lines 25095–27249`) & [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx)

---

## 1. Module Overview (Section A)

Teacher Profile & Settings manages the authenticated teacher's **professional identity view, allowlisted personal bio updates, profile avatar upload, personal UI/accessibility preferences (`PS-05` + deferred `TD-08`), notification settings proxy (`PS-06`), self-service security controls (`PS-07`/`PS-08`), and profile change audit history (`PS-09`)**.

### Strict Ownership & Anti-Duplication Boundaries (`Sec 12.5`)
- **Identity (`Module 00`)**: `users`, `schools`, `teacher_assignments` remain the single source of truth. **NEVER** create `teacher_users`, `teacher_accounts`, `teacher_schools`, `teacher_passwords`, `teacher_media`, or `teacher_notification_preferences`.
- **Time Zone Separation**: Personal display timezone preferences (if enabled) affect UI presentation ONLY and **MUST NEVER mutate `schools.timezone` or institutional timetable rules (`Module 03`)**.
- **Security Extensions (`DOQ-018`)**: Password change and session revocation delegate to extended shared Auth endpoints (`Module 00`), never a parallel credential table.

---

## 2. Existing Repository Analysis (Section B)

| Component / Prerequisite | Verified Current State | Impact |
| :--- | :--- | :--- |
| Profile/Preferences Files | **0 files & 0 preference/audit tables** exist | Entire module `Not Started` |
| `users` & `schools` (`001`) | Live (`id`, `school_id`, `name`, `email`, `password_hash`, `role`, `is_active`, `last_login_at`) | Lacks bio/avatar pointer & `token_version` / active sessions tracking (`DOQ-018`) |
| `TD-08` (Module `01`) | Deferred explicitly to Phase 10 (`BACKEND_DEVELOPMENT_PROGRESS.md` line 58) | Stored as structured preference key inside `user_preferences` (`PS-05`) |
| Media & Notifications | Shared Storage (`DOQ-013`) & Shared Notification Service (`Mod 08`) not built yet | Required for `PS-04` (avatar) & `PS-06` (notification channel settings) |

---

## 3. Navigation Within Module 10 Documentation

| File | Coverage |
| :--- | :--- |
| [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) | Editable vs Read-Only field matrix, `TD-08` integration, delegated Auth/Media/Notification ports |
| [`FEATURES.md`](./FEATURES.md) | Complete breakdown of `PS-01` through `PS-10` |
| [`API_SPECIFICATION.md`](./API_SPECIFICATION.md) | Planned endpoints across `13.2`–`13.9` (`/profile*`, `/preferences`, `/notification-preferences`, `/account/*`) |
| [`DATABASE_AND_DATA_SOURCES.md`](./DATABASE_AND_DATA_SOURCES.md) | Live `users`/`schools` reuse, optional `user_preferences` & `teacher_profile_audit`, prohibited duplicate tables |
| [`SECURITY_AND_VALIDATION.md`](./SECURITY_AND_VALIDATION.md) | Mass-assignment prevention, strict Zod field allowlists, password verification, avatar validation |
| [`TESTING_AND_ACCEPTANCE.md`](./TESTING_AND_ACCEPTANCE.md) | Mass-assignment rejection (`role`/`school_id`), old-JWT invalidation after password change, avatar isolation (`TP-AC01`–`18`) |
| [`TASK_BREAKDOWN.md`](./TASK_BREAKDOWN.md) | Incremental sequence from read-only profile -> bio/preferences/`TD-08` -> delegated security/avatar |
| [`DEVELOPMENT_STATUS.md`](./DEVELOPMENT_STATUS.md) | `Not Started` ledger & upstream gates (`DOQ-013`, `DOQ-018`, `DOQ-019`) |
