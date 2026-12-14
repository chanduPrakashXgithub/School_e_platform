# Module 09 — Teaching Resources: Security, Validation & Visibility Rules

- **Visibility Scoping**: Teacher `GET /resources*` strictly filters to `(school_id = req.context.schoolId OR ownership_scope = 'PLATFORM')` AND approved status — OR `ownership_scope IN ('TEACHER_PRIVATE', 'TEACHER_SHARED')` where `TEACHER_PRIVATE` enforces `owner_teacher_id = req.user.teacherId` and `TEACHER_SHARED` matches `school_id = req.context.schoolId`.
- **Ownership Mutation Checks**: Only the creating teacher can edit metadata, change sharing visibility (`TR-07`), archive, or submit a personal resource for review (`403 NOT_RESOURCE_OWNER`). Teachers can never mutate `SUBJECT`/`PLATFORM`/`SCHOOL`-approved records.
- **Signed Preview & Storage Isolation (`TR-04`)**: Preview downloads issue short-lived signed GET URLs after validating access; uploads enforce strict MIME/extension/size limits (`DOQ-013`).
- **Collection/Favorite Integrity**: Adding an item to `teacher_resource_collections` or `teacher_resource_favorites` MUST verify read access first so users cannot attach unauthorized IDs.
