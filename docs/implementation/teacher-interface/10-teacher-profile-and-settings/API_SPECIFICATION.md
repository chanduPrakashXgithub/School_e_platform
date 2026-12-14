# Module 10 — Teacher Profile & Settings: API Specification (Planned)

> **Status**: **All endpoints PLANNED (`Not Started`)** per `SCHOOL LEARNING PLATFORM.docx` Sec 13 (`Lines 26499–26655`). Base prefix `/api/v1/teacher`.

---

## 1. Planned Endpoint Inventory (`PS-01`–`PS-09`)

| Area | Method & Endpoint | Feature(s) | Purpose |
| :--- | :--- | :--- | :--- |
| **Profile & Assignments** | `GET /api/v1/teacher/profile`, `PATCH /api/v1/teacher/profile`, `GET /profile/assignments`, `GET /profile/privacy-summary` | `PS-01`–`PS-03` | Retrieve combined profile, update allowlisted fields only, view read-only assignments & privacy/ownership matrix |
| **Profile Avatar** | `POST /api/v1/teacher/profile/image/upload-request`, `POST .../complete`, `DELETE /api/v1/teacher/profile/image` | `PS-04` | Manage private avatar via Shared `media_assets` pipeline (`DOQ-013`) |
| **Preferences (`TD-08`)** | `GET` / `PATCH /api/v1/teacher/preferences` | `PS-05`, `TD-08` | Read/update allowlisted UI, accessibility & Dashboard preferences |
| **Notification Settings** | `GET` / `PATCH /api/v1/teacher/notification-preferences` | `PS-06` (`CN-04`) | Proxy/manage channel & category opt-ins via Shared Notification Service |
| **Account & Security** | `GET /api/v1/teacher/account/security-summary`, `POST .../security/change-password`, `GET /api/v1/teacher/account/sessions` | `PS-07`, `PS-08` | Session/security metadata & password change (`Mod 00` auth extension `DOQ-018`) |

---

## 2. Error Codes
- `400 VALIDATION_ERROR`: unrecognized field in `.strict()` PATCH schema (protects against injecting `role`, `schoolId`, `is_active`), invalid preference key, weak new password, or invalid image MIME
- `401 INVALID_CREDENTIALS`: wrong `currentPassword` on password change
- `403 IMMUTABLE_FIELD` / `ROLE_ACCESS_DENIED`: attempted mutation of institutionally owned field
- `409 PASSWORD_REUSE_NOT_ALLOWED` *(if enabled by policy)*
