# Module 05 — Live Classroom

> **Module Code**: `05-live-classroom` (`LC-01`–`LC-12`)  
> **Implementation Status**: `Not Started` (`dashboard.service.js:549` sets `completedClasses = null`)  
> **Design Baselines (`DOQ-002` Dual Spec)**: [`SCHOOL LEARNING PLATFORM.docx`](../../../../SCHOOL%20LEARNING%20PLATFORM.docx) Version A (`Lines 3865–7820`) & Version B (`Lines 7825–12150`) + [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx)

---

## 1. Module Overview (Section A)

Live Classroom is the platform's **real-time synchronous lesson delivery engine**. A teacher creates and launches a session for an authorized section by pinning an **immutable published `lesson_version_id`** from Teaching Studio (`Module 04`), controls synchronized presentation navigation over WebSockets + REST fallback, runs live polls/activities, manages student questions and moderated classroom chat, and persists authoritative session history & participation telemetry.

### Strict Architectural & Ownership Rules
1. **First Justification for WebSockets**: Per [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx), Live Classroom (`LC-11`) is the trigger introducing WebSockets on top of Express/MySQL (`ADR-001`).
2. **Server-Authoritative State**: The backend owns `session_status`, `control_revision` / monotonic event sequences (`seq`), slide pointers, and activity closures. Clients submit commands with `expectedRevision`; browsers never overwrite truth.
3. **Immutable Content Pinning**: Sessions reference `lesson_version_id` (`status = 'PUBLISHED'`), never mutable lesson drafts.
4. **Anti-Duplication Boundaries**:
   - **Questions & Chat**: `classroom_questions` and `classroom_chat_messages` stay strictly owned inside Module `05` — **never duplicated** into Module `08` Communication & Notifications.
   - **Official Attendance**: Live Classroom emits join/leave/completion signals to an Official Attendance owner (`DOQ-012`), never creating a duplicate attendance authority.
   - **Assessments**: Launching an assessment inside class delegates attempt creation/grading to Module `06`.

---

## 2. Existing Repository Analysis & Blocking Conflict (`Section B`)

| Item / Spec Difference | Verified State | Required Resolution (`DOQ-002`) |
| :--- | :--- | :--- |
| Live Classroom Files/Tables | **0 files & 0 tables** exist (`completedClasses = null` in Dashboard) | Entire module `Not Started` |
| **v1 vs. v2 Spec Conflict** | Master DOCX contains **Version A** (8 tables: `classroom_session_snapshots`, `classroom_session_interactions`, `classroom_interaction_responses`, `classroom_session_questions`; prefix `/teacher/live-classroom/sessions` + `/live-classroom/...`; actions `/open-lobby`, `/interactions`) AND **Version B** (9 tables: `classroom_session_state`, `classroom_activity_instances`, `classroom_activity_responses`, `classroom_questions`, `classroom_chat_messages`; unified prefix `/live-classroom/...`; actions `/open`, `/activities`, `/messages`) | **Reconcile in `DOQ-002` before writing code**: adopt v2's cleaner schema separation (`classroom_session_state`, `classroom_questions`, `classroom_chat_messages`) + align REST route prefix consistently under `/api/v1/teacher/live-classroom/*` & `/api/v1/student/live-classroom/*` vs unified `/api/v1/live-classroom/*`. |

---

## 3. Navigation Within Module 05 Documentation

| File | Coverage |
| :--- | :--- |
| [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) | Session state machine, hybrid REST + WebSocket command/snapshot architecture, reconnect recovery, learning notes |
| [`FEATURES.md`](./FEATURES.md) | Complete breakdown of `LC-01` through `LC-12` |
| [`API_SPECIFICATION.md`](./API_SPECIFICATION.md) | Reconciled REST endpoint inventory + WebSocket command/event envelope & namespaces |
| [`DATABASE_AND_DATA_SOURCES.md`](./DATABASE_AND_DATA_SOURCES.md) | Side-by-side v1 vs v2 tables, proposed merged schema, composite FKs, cross-module integrations |
| [`SECURITY_AND_VALIDATION.md`](./SECURITY_AND_VALIDATION.md) | WS handshake JWT auth, teacher section ownership, student enrollment join gating, chat/rate abuse guards |
| [`TESTING_AND_ACCEPTANCE.md`](./TESTING_AND_ACCEPTANCE.md) | State transition guards, concurrent navigation `409`, reconnect catch-up, multi-room isolation |
| [`TASK_BREAKDOWN.md`](./TASK_BREAKDOWN.md) | Sequential build phases (reconciliation + schema -> REST lifecycle -> WS gateway -> activities/doubts/chat -> history) |
| [`DEVELOPMENT_STATUS.md`](./DEVELOPMENT_STATUS.md) | `Not Started` tracker & mandatory upstream gates (`Mod 02`, `Mod 04`, `DOQ-002`) |
