# Module 08 — Communication & Notifications: Development Status

**Current Status:** `Completed` (Implemented, Integrated, and Verified; Guardian user-account messaging returns `403 GUARDIAN_MESSAGING_UNAVAILABLE` per `users.role` boundary)  
**Latest Execution Date:** 2026-12-10  
**Target Stack:** Node.js, Express.js, WebSocket (`/ws/notifications`), MySQL 8.4 (`school_learning_platform`)  
**Scope:** Notification Listing, Read Tracking, Preferences, Institutional Announcements, Section/Direct Conversations, Message History, Event Dispatch, and Realtime Delivery (`CN-01`–`CN-10`).

---

## Feature Verification Matrix

| Feature ID | Feature Name | Status | Verification & Implementation Summary |
|---|---|---|---|
| `CN-01` | Notification Listing | `Completed` | User- and school-scoped paginated listing with `unreadOnly`, category filtering, and unread counts (`communication-notifications-profile.test.js`) |
| `CN-02` | Notification Details | `Completed` | Single notification retrieval verified strictly against authenticated `userId` and `schoolId` |
| `CN-03` | Read Status | `Completed` | Single read, bulk read-all, and strict `emptyQuerySchema`-validated `/unread-count` endpoint |
| `CN-04` | Notification Preferences | `Completed` | Shared per-user channel/category preference CRUD shared directly with Module `10` (`PS-06`) |
| `CN-05` | School Announcements | `Completed` | Institutional/section announcement creation and listing with HTML sanitization, student-safe action paths, expiry filtering (`expires_at`), and acknowledgment tracking |
| `CN-06` | Communication | `Completed` | Direct/class recipient discovery (`student_profiles` guardian contact info included for read-only lookup), section broadcasts (`classMessage`) with `LEFT` sync for withdrawn students (`deactivateRemovedClassParticipants`), and abuse reporting; `GUARDIAN` conversation creation returns `403 GUARDIAN_MESSAGING_UNAVAILABLE` since `users.role` has no Guardian account role |
| `CN-07` | Message History | `Completed` | Paginated conversation list, participant-only thread details, read checkpoints, and mute/lock updates |
| `CN-08` | Notification Delivery | `Completed` | Persisted event dispatch creating `SKIPPED_BY_PREFERENCE` delivery records when optional `EMAIL`/`PUSH` channels are opted out |
| `CN-09` | Realtime Updates | `Completed` | Registered `/ws/notifications` WebSocket namespace pushing `NOTIFICATION.SYNC` and `NOTIFICATION.CREATED` frames over `WebSocketGateway` |
| `CN-10` | Acceptance Testing | `Completed` | Covered by `test/modules/communication-notifications-profile.test.js`, verifying WS events, channel skip rows, XSS sanitization, announcement expiry, and roster withdrawal participant sync |

---

## External Platform Boundary

- **Guardian Login Accounts (`DOQ-014` / `CN-06`)**: `users.role` currently supports `'SCHOOL_ADMIN'`, `'TEACHER'`, `'STUDENT'`, and `'CONTENT_ADMIN'`. Guardian contact lookup works for authorized teachers, whereas direct Guardian user-account messaging requires adding Guardian identities to the platform authentication domain.
