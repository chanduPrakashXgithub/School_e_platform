# Module 08 — Communication & Notifications: API Specification (Planned)

> **Status**: **All endpoints PLANNED (`Not Started`)** per `SCHOOL LEARNING PLATFORM.docx` Sec 9 (`Lines 21487–21836`). Base prefix `/api/v1/teacher`.

---

## 1. Planned Endpoint Inventory

| Area | Method & Endpoint | Feature(s) | Purpose |
| :--- | :--- | :--- | :--- |
| **Overview** | `GET /api/v1/teacher/communication/overview` | `CN-01`, `CN-05`, `CN-07` | Unread counts across alerts, announcements & active messages |
| **Conversations & History** | `GET` / `POST /api/v1/teacher/conversations`, `GET` / `PATCH .../conversations/:conversationId` | `CN-06`, `CN-07` | List/start direct conversations, update mute/archive metadata |
| **Messages & Read** | `GET` / `POST /api/v1/teacher/conversations/:conversationId/messages`, `POST .../read` | `CN-06`, `CN-07` | Paginated message stream, send message, mark conversation read |
| **Class Broadcasts** | `POST /api/v1/teacher/class-messages` | `CN-06` | Broadcast authorized announcement/update to assigned section |
| **Recipient Discovery** | `GET /api/v1/teacher/communication/recipients/{students,sections,guardians}` | `CN-06` | Policy-gated recipient lookup scoped to active teacher sections |
| **Moderation Reports** | `POST /api/v1/teacher/messages/:messageId/report` | `CN-06` | Submit safeguarding/abuse report on a message |
| **Notifications Inbox** | `GET /api/v1/teacher/notifications`, `GET .../unread-count`, `GET .../:notificationId`, `POST .../:notificationId/read`, `POST .../read-all` | `CN-01`–`CN-03` | Inbox listing, detail, unread counter, single/bulk mark read |
| **Announcements** | `GET /api/v1/teacher/announcements`, `GET .../:announcementId`, `POST .../:announcementId/acknowledge` | `CN-05` | View school/section announcements & record acknowledgment |
| **Preferences** | `GET` / `PATCH /api/v1/teacher/notification-preferences` | `CN-04` (+ Mod `10` `PS-06`) | Shared channel & category notification opt-in settings |

---

## 2. Error Standards
- `400 VALIDATION_ERROR`: empty message, invalid attachment ID, oversized payload
- `403 RECIPIENT_NOT_AUTHORIZED` / `SECTION_ASSIGNMENT_REQUIRED` / `COMMUNICATION_POLICY_RESTRICTED`: attempting to message unassigned student/section or violating quiet hours/policy
- `404 NOT_FOUND`: non-participant probing conversation ID or cross-school ID (`ADR-002` privacy)
- `429 RATE_LIMITED`: burst messaging throttled
