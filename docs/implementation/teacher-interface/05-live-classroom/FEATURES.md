# Module 05 — Live Classroom: Detailed Feature Breakdown (`LC-01`–`LC-12`)

> **ID Authority**: [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx) (`LC-01`–`LC-12`). **All Statuses**: `Not Started`.

---

### `LC-01` — Create Session
- **Description**: Schedule/create a live classroom session for an authorized `(classId, sectionId, subjectId)` optionally linked to a `lessonScheduleId` / `timetableOccurrenceId` and pinning a **published `lessonVersionId`**.
- **Rules**: Reject unpublished/draft versions (`400`/`409`); assign initial `CREATED` state & `control_revision = 0`.

### `LC-02` — Session Lifecycle
- **Description**: Enforce server-side state transitions: `CREATED` -> `WAITING` (open waiting lobby) -> `LIVE` (start delivery) -> `COMPLETED` / `CANCELLED`, plus pause/reconnect states (`RECONNECTING`). Update `actual_started_at`, `actual_ended_at`, and immutable audit log entries.

### `LC-03` — Student Joining
- **Description**: Authorize student join/leave/admit/remove strictly verifying active `student_enrollments` in the session's `section_id` and `school_id` (`classroom_session_participants`). Enforce waiting room admission when configured.

### `LC-04` — Presentation Synchronization
- **Description**: Server-authoritative navigation (`next`, `previous`, `goto`, `restart`) validating target `{ stageId, blockId, slideId }` exists inside the session's pinned `lesson_version_id`, incrementing `control_revision` & `seq`, and broadcasting room deltas.

### `LC-05` — Teacher Controls
- **Description**: Host-only controls for opening lobby, starting class, pausing/resuming presentation delivery, removing disruptive participants, ending class, and launching section-level assessments (`Mod 06`). Strictly forbidden to `STUDENT` role (`403`).

### `LC-06` — Student Participation
- **Description**: Teacher launches live polls / lesson interactive activities (`classroom_activity_instances`); students submit idempotent responses (`submissionIdempotencyKey` enforcing one valid submission per policy); teacher closes activity & views real-time aggregates.

### `LC-07` — Classroom Questions
- **Description**: Structured student doubt submission (`classroom_questions`) scoped strictly inside Live Classroom (status workflow: submitted -> reviewed -> answered -> resolved -> dismissed). Never duplicated in Module `08`.

### `LC-08` — Classroom Chat
- **Description**: In-session room messaging (`classroom_chat_messages`) with rate limiting, length validation, paginated history, and teacher moderation/message removal.

### `LC-09` — Reconnection
- **Description**: REST `snapshot` / `presentation` state retrieval paired with WS reconnect catch-up so dropped teachers or students recover exact slide pointer, active poll state, and missed `seq` events cleanly.

### `LC-10` — Session History
- **Description**: Post-session teacher & sanitized student summaries plus ordered event history (`GET .../summary`, `/history`), feeding Module `01` `completedClasses` (`TD-02`), Module `03` (`TC-08`), and Module `07` (`TA-08`).

### `LC-11` — Realtime Communication
- **Description**: Introduce WebSocket gateway (`Socket.IO` or `ws` per `DOQ-002`), HS256 JWT upgrade authentication + live active user check (`ADR-003`), heartbeat monitoring, and tenant-isolated rooms.

### `LC-12` — Acceptance Testing
- **Description**: Concurrent revision race tests (`expectedRevision`), WS handshake spoofing (`401`/`403`), cross-section student join block, reconnect catch-up, and immutable version pinning checks.
