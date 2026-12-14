# Module 04 — Teaching Studio: Security, Validation & Ownership Rules

- **Strict Ownership & Tenant Isolation**: Teachers may edit drafts ONLY for lessons owned by them (`lessons.owner_teacher_id = req.user.teacherId`) inside `req.context.schoolId` (`AND school_id = ?`). Other teachers' private drafts return `403` / `404`.
- **Immutable Published Snapshots**: APIs must reject ANY `PUT`/`PATCH`/`DELETE` targeting a `PUBLISHED` `lesson_versions` row (`409 PUBLISHED_VERSION_IMMUTABLE`).
- **Single-Editor Lock & Concurrency**: Concurrent tab/editor writes without matching active lock (`lesson_edit_locks`) or matching `revision` fail safely (`409 EDIT_LOCK_HELD` / `VERSION_CONFLICT`).
- **Student Preview Sanitization (`TS-09`)**: `GET /preview?mode=student` must strip teacher-only speaker notes, teaching prompts, and draft-only internal hints so client preview matches Live Classroom delivery.
- **Media & Resource Security (`TS-07`)**: Enforce MIME/size allowlists, block SVGs/executables unless sanitized, validate checksum & private bucket ownership, and reject attaching un-scanned/pending media at `publish` time (`TS-11`).
- **Schedule Authorization (`TS-12`)**: Scheduling a lesson onto `sectionId` runs `requireTeacherSectionAssignment` + verifies `subjectId` compatibility and confirmed `PUBLISHED` `lesson_version_id`.
