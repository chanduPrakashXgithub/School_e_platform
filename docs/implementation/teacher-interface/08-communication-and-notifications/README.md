# Module 08 — Communication & Notifications

> **Module Code**: `08-communication-and-notifications` (`CN-01`–`CN-10`)  
> **Implementation Status**: `Not Started` (`notification.adapter.js` in Dashboard currently stubbed `"UNAVAILABLE"`)  
> **Design Baseline**: [`SCHOOL LEARNING PLATFORM.docx`](../../../../SCHOOL%20LEARNING%20PLATFORM.docx) (`Lines 19617–22632`) & [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx)

---

## 1. Module Overview (Section A)

Communication & Notifications unifies a teacher's **institutional notification inbox**, **school announcement acknowledgments**, **notification channel preferences**, and **safeguarded school messaging** (direct teacher-student/guardian threads and class broadcasts).

### Strict Ownership & Anti-Duplication Boundaries
1. **Strict Separation from Live Classroom (`Mod 05`)**: In-class questions (`classroom_questions`) and live session chat (`classroom_chat_messages`) belong exclusively inside Module `05` — **never** duplicated into general communication conversations.
2. **Reuse Shared Notification Infrastructure (`DOQ-019`)**: Notification alert delivery (`notifications`, `notification_deliveries`, `notification_preferences`) must operate as a shared platform core consumed by Teacher Dashboard (`TD-05` via `notification.adapter.js`), Module `08` inbox endpoints (`CN-01`–`CN-04`), and Module `10` Notification Settings (`PS-06`).
3. **Institutional Announcements**: School Admin announcements remain institutionally owned (`announcements`); Module `08` provides read/acknowledge workflows (`CN-05`).

---

## 2. Existing Repository Analysis (Section B)

| Component / Prerequisite | Verified Current State | Impact |
| :--- | :--- | :--- |
| Messaging & Notification Tables | **0 files & 0 tables** exist | Entire module `Not Started` |
| Dashboard Integration (`Mod 01`) | `notification.adapter.js` returns `"UNAVAILABLE"` | Implementing Shared Notification Core + `CN-01` populates Dashboard `unreadCount` & `alerts` (`TD-05`) |
| Profile Settings Sync (`Mod 10`) | `PS-06` delegates to Notification Preferences | Same endpoints (`/api/v1/teacher/notification-preferences`) serve both Modules `08` and `10` |
| WebSocket Push (`CN-09`) | No WebSocket transport yet (`Mod 05` prerequisite) | Optional enhancement once WS Gateway (`LC-11`) exists |

---

## 3. Navigation Within Module 08 Documentation

| File | Coverage |
| :--- | :--- |
| [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) | Dual Notification vs Messaging architecture, delivery fan-out, safeguarding validation, Mod `01` wiring |
| [`FEATURES.md`](./FEATURES.md) | Complete breakdown of `CN-01` through `CN-10` |
| [`API_SPECIFICATION.md`](./API_SPECIFICATION.md) | Planned endpoints across `9.3`–`9.11` (`/communication/*`, `/conversations/*`, `/notifications/*`, `/announcements/*`) |
| [`DATABASE_AND_DATA_SOURCES.md`](./DATABASE_AND_DATA_SOURCES.md) | `7` proposed `communication_*` tables + reuse guidance for shared `notifications` / `announcements` |
| [`SECURITY_AND_VALIDATION.md`](./SECURITY_AND_VALIDATION.md) | Safeguarding rules, enrollment/recipient scoping, participant-only reads, moderation/reporting, rate limits |
| [`TESTING_AND_ACCEPTANCE.md`](./TESTING_AND_ACCEPTANCE.md) | Delivery idempotency, cross-section messaging denial, read-state isolation, HTML escaping (`AC-01`–`20`) |
| [`TASK_BREAKDOWN.md`](./TASK_BREAKDOWN.md) | Sequential build plan starting with Notification Core (`CN-01`–`04` -> Mod `01` wire) before Conversations (`CN-06`–`07`) |
| [`DEVELOPMENT_STATUS.md`](./DEVELOPMENT_STATUS.md) | `Not Started` ledger & blocking decisions (`DOQ-014`, `DOQ-019`) |
