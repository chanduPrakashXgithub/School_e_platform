# Module 08 — Communication & Notifications: Feature Breakdown (`CN-01`–`CN-10`)

> **ID Authority**: [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx) (`CN-01`–`CN-10`). **All Statuses**: `Not Started`.

---

### `CN-01` — Notification Listing
- Retrieve paginated notifications scoped strictly to authenticated user & `school_id` (`unreadOnly`, category/type filter, unread counter); feeds `notification.adapter.js` (`Module 01`).
### `CN-02` — Notification Details
- Retrieve full payload & deep-link metadata (`targetModule`, `entityId`) of a single notification verified as belonging to `req.user.userId` + `school_id`.
### `CN-03` — Read Status
- Mark single notification or bulk/all notifications as read (`POST .../notifications/:notificationId/read`, `POST .../notifications/read-all`, `GET .../unread-count`).
### `CN-04` — Notification Preferences
- Read and update per-user notification channel/category preferences (`GET`/`PATCH /api/v1/teacher/notification-preferences`). Shared directly with Module `10` (`PS-06`).
### `CN-05` — School Announcements
- List institutional/section announcements (`GET /announcements`, `/announcements/:id`) and record teacher read acknowledgments (`POST .../acknowledge`).
### `CN-06` — Communication
- Create authorized direct conversations (`POST /conversations`), recipient discovery (`GET /communication/recipients/{students,sections,guardians}`), and section/class broadcast messages (`POST /class-messages`), plus safety abuse reporting (`POST /messages/:messageId/report`).
### `CN-07` — Message History
- Retrieve paginated conversation lists, thread details, message history, conversation read-state checkpoints (`POST .../read`), and muted/locked status (`PATCH /conversations/:conversationId`).
### `CN-08` — Notification Delivery
- Internal event-driven dispatch engine converting platform events (new announcement, assessment submission, grading reminder, message received) into persisted notifications & delivery records respecting `notification_preferences`.
### `CN-09` — Realtime Updates
- Push unread notification & new message badge events over WebSocket gateway once `Module 05` (`LC-11`) establishes WS runtime. Graceful polling fallback works without WS.
### `CN-10` — Acceptance Testing
- Verify recipient section gating (`Mod 02`), participant-only message read enforcement, read-count consistency, preference opt-outs, and HTML sanitization (`AC-01`–`20`).
