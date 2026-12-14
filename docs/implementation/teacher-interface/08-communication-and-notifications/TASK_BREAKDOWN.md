# Module 08 — Communication & Notifications: Sequential Task Breakdown

> Provisional files under `src/modules/communication/` and shared notification core *(verify in Task B)*.

| Task ID | Feature(s) | Description | Dependencies | Provisional Files | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `T08-01` | Gate (`DOQ-019`) | Finalize Shared Notification Core vs Messaging split, announcements owner & guardian comms policy | Mod `02` (`MC-04`) | Approved architecture checklist | Sign-off recorded |
| `T08-02` | Schema (`008`) | Deploy shared `notifications`/`notification_preferences`/`announcements` + `communication_*` tables (composite FKs) | `T08-01` | `src/database/migrations/008_communication_notifications.sql` | `npm run migrate`, FK checks |
| `T08-03` | `CN-01`–`CN-04`, Wire Mod `01` | Implement Notification Inbox, Read Status, Preferences + wire `notification.adapter.js` (`TD-WIRE-05`) | `T08-02` | `src/modules/communication/*`, `adapters/notification.adapter.js` | Inbox pagination & Dashboard `TD-05` live test |
| `T08-04` | `CN-05`, `CN-08` | Implement Announcements reader + acknowledgment + internal Notification Delivery dispatcher | `T08-03` | `src/modules/communication/*` | Event-to-notification & preference opt-out tests |
| `T08-05` | `CN-06`, `CN-07` | Implement Recipient Discovery, Safeguarding validator, Direct Conversations, Class Broadcasts, Read States & Abuse Reports | `T08-04`, Mod `02` | `src/modules/communication/*` | Cross-section messaging block & participant privacy tests |
| `T08-06` | `CN-09` *(Optional)* | Add real-time unread & message push events over shared WebSocket gateway | `T08-05`, Mod `05` WS | `src/core/realtime/*` | WS unread badge sync test |
| `T08-07` | `CN-10` | Complete Communication & Notifications acceptance & security suite | `T08-05` | `test/communication/*.test.js` | Full suite `0` failures |
