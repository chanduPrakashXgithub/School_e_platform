# Module 10 — Teacher Profile & Settings: Security, Validation & Privacy

- **Strict Self-Only Identity Binding**: All `/profile*`, `/preferences`, and `/account/*` endpoints derive target user strictly from `req.user.userId` + `req.context.schoolId` — never accepting `:userId` from request body or params.
- **Mass-Assignment Defense**: `.strict()` Zod validators permit only explicitly approved fields (`biography`, allowed preference keys). Submitting `role`, `schoolId`, `is_active`, `email`, `assignments`, or arbitrary preference keys triggers `400 VALIDATION_ERROR`.
- **Credential & Audit Protection (`PS-08`, `PS-09`)**:
  - Password change verifies `currentPassword` via `bcrypt.compare`, enforces strong complexity, hashes with `12` salt rounds, bumps `token_version` atomically inside `withTransaction`, and invalidates stale JWTs.
  - `password_hash`, reset tokens, and old/new password strings NEVER appear in responses or `teacher_profile_audit` logs.
- **Private Avatar Safeguards (`PS-04`)**: Allow strictly raster images (`png`/`jpeg`/`webp`), verify magic/size bounds, serve via signed GET URLs.
- **Timezone Isolation**: Personal UI timezone never mutates institutional `schools.timezone` or `Module 03` schedules.
