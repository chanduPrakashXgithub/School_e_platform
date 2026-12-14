# Module 05 — Live Classroom: Sequential Task Breakdown

> Provisional files under `src/modules/live-classroom/` and `src/core/realtime/` *(verify in Task B)*.

| Task ID | Feature(s) | Description | Dependencies | Provisional Files | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `T05-01` | Gate (`DOQ-002`) | Reconcile v1 vs v2 tables/routes; choose WebSocket library (`ws` vs `Socket.IO`) | Mod `02` (`MC-04`), Mod `04` (`TS-11`) | Approved spec amendment | Architecture decision signed |
| `T05-02` | Schema (`005`) | Create merged `classroom_*` migration (9 v2-aligned tables + composite FKs) & test fixtures | `T05-01` | `src/database/migrations/005_live_classroom.sql` | `npm run migrate`, composite FK constraint tests |
| `T05-03` | `LC-01`, `LC-02`, `LC-03`, `LC-05` | Implement REST Session Create (pinned published `lesson_version_id`), Lifecycle (`CREATED/WAITING/LIVE/COMPLETED/CANCELLED`) & Participant Join/Admit/Remove | `T05-02` | `src/modules/live-classroom/*` | State transition & section enrollment gate tests |
| `T05-04` | `LC-11`, `LC-04`, `LC-09` | Introduce WebSocket gateway + JWT handshake (`T00-EXT-05`), Presentation Sync (`expectedRevision`, `seq`) & Snapshot Reconnect recovery | `T05-03`, `T00-EXT-05` | `src/core/realtime/*`, `src/server.js`, `src/modules/live-classroom/*` | WS isolation, concurrent nav `409` & catch-up tests |
| `T05-05` | `LC-06`, `LC-07`, `LC-08` | Implement Live Activity/Poll responses (`submissionIdempotencyKey`), Student Questions (`LC-07`) & Moderated Chat (`LC-08`) | `T05-04` | `src/modules/live-classroom/*` | Idempotent poll, moderation & rate-limit tests |
| `T05-06` | `LC-10`, Adapters | Implement History/Summary APIs, wire Attendance/Assessment integration adapters, wire Mod `01` `completedClasses` (`TD-WIRE-03`) & Mod `03` (`TC-08`) | `T05-05` | `src/modules/live-classroom/adapters/*`, `src/modules/teacher-dashboard/*` | Summary parity & Dashboard live `completedClasses` test |
| `T05-07` | `LC-12` | Full WebSocket + REST + Concurrency + Privacy acceptance test suite | `T05-06` | `test/live-classroom/*.test.js` | Complete suite `0` failures |
