# Module 10 — Teacher Profile & Settings: Implementation Plan

---

## 1. Strict Editable vs. Read-Only Field Governance (`Sec 6`)

A major security invariant in Profile & Settings is rejecting silent mass-assignment while clearly communicating which institutional attributes cannot be self-edited:

| Field Group | Policy (`SCHOOL LEARNING PLATFORM.docx` Sec 6) | Authoritative Owner |
| :--- | :--- | :--- |
| **Read-Only Institutional Fields**: Legal/Display Name *(by default)*, Role, School Name, Designation, Department, Assigned Sections & Subjects | **Always Read-Only** in teacher endpoints (reject updates with `400`/`403`) | `users`, `schools`, `teacher_assignments`, `Mod 02` |
| **Verification-Gated Contact Fields**: Email address, Phone number | Changeable ONLY via verified workflow (`DOQ-018` / admin policy), never raw direct PATCH | User Mgmt / Auth (`Module 00`) |
| **Self-Editable Profile Fields**: Professional biography (`teacher_profiles` extension if approved), Profile image (`PS-04`) | Editable by `req.user.userId` with MIME/size & length validation | Module `10` + Shared `media_assets` |
| **Self-Editable Preferences (`PS-05` + `TD-08`)**: UI theme, language, date/time format, accessibility flags, **Dashboard layout (`TD-08`)**, UI-only timezone display | Stored as allowlisted `preference_key` entries inside `user_preferences` | Module `10` |
| **Notification Preferences (`PS-06`)** | Proxied directly to Shared Notification Service (`CN-04` `/notification-preferences`) | Shared Notification Core / Mod `08` |

---

## 2. Delegated Subsystems (`Section D, H & M`)

1. **Profile Image (`PS-04`)**: Uses the exact Shared `StorageService` pre-signed upload pattern (`media_assets` `DOQ-013`) scoped to strict image MIME types (`image/jpeg`, `image/png`, `image/webp` — zero executable SVGs).
2. **Security Operations (`PS-07`, `PS-08`, `DOQ-018`)**: Extending `Module 00` `auth/` adds current-password `bcrypt` verification before password update, increments `users.token_version` so leaked/old JWTs fail immediately in `authenticate.middleware.js`, and records an audit event without logging plaintext credentials (`PS-09`).
3. **Absorbing Deferred `TD-08`**: Storing `dashboard.widgets` inside `user_preferences` allows `Module 01` to read widget layout defaults cleanly via a lightweight `preferences.adapter.js` without inflating core Module `01` tables.
