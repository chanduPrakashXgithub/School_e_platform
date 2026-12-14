# Module 05 — Live Classroom: Security, Validation & Realtime Isolation

- **Host Ownership (`LC-01`, `LC-05`)**: Only the teacher actively assigned to `section_id` within `req.context.schoolId` can create, open, start, navigate slides, launch/close polls, moderate questions/chat, or end a session (`403` for students or unassigned teachers).
- **Student Section Gating (`LC-03`)**: `POST /join` checks active `student_enrollments` matching `(school_id, student_id, session.section_id)`. Removed participants are blocked from re-entering and evicted immediately from WebSocket rooms.
- **WebSocket Tenant Room Isolation (`LC-11`)**: Socket handshake MUST verify HS256 JWT + active MySQL `is_active = 1` + room membership before joining `school:<schoolId>:session:<sessionId>`; deactivate/kick terminates active socket subscription.
- **Presentation Content Boundaries**: Targets (`stageId`/`blockId`/`slideId`) validated against the **pinned published `lesson_version_id`**, rejecting cross-lesson pointers and keeping teacher notes invisible to `STUDENT` sockets/snapshots.
- **Abuse Controls**: Rate limit `classroom_chat_messages`, validate string lengths/XSS sanitization cleanly, and enforce `submissionIdempotencyKey` against poll flooding (`LC-06`).
