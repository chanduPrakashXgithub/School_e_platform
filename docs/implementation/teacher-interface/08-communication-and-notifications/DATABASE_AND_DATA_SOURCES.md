# Module 08 — Communication & Notifications: Database & Data Sources

> **Live Schema Status**: **0 Communication or Notification tables exist in MySQL today.** Must reconcile Shared Notification Core (`notifications`, `announcements`) with Comms schema (`DOQ-019`).

---

## 1. Existing Core Tables Referenced

- `schools`, `users`, `sections`, `teacher_assignments` (`001`)
- `student_enrollments`, `student_profiles` (`002` planned)
- Shared `media_assets` *(for message attachments `DOQ-013`)*

---

## 2. Proposed Messaging Tables (`SCHOOL LEARNING PLATFORM.docx` Sec 8.1 — `Not Migrated`)

1. `communication_conversations` — Thread metadata (`SCHOOL`/`DIRECT`/`CLASS_BROADCAST`), `school_id`, lock/archive state
2. `communication_participants` — Authorized conversation members & per-user mute/archive flags
3. `communication_messages` — Immutable user/system text messages (`sender_user_id`, sanitized text, `created_at`)
4. `communication_message_attachments` — Private `media_assets` references attached to messages
5. `communication_read_states` — Per-participant last-read message checkpoint
6. `communication_message_reports` — Safeguarding report workflow queue
7. `communication_audit_logs` — Audit trail for reporting, locks, and admin compliance reads (never copies raw message bodies into analytics!)

---

## 3. Shared Notification & Announcement Tables (Coordinated Ownership — `DOQ-019`)

Per Sec 8.1, create/share **once** as platform notification core rather than creating isolated per-module alert tables:
- `notifications` (inbox records consumed by Module `01` `notification.adapter.js` & `CN-01`–`CN-03`)
- `notification_preferences` (consumed by `CN-04`, `CN-08`, and `Module 10` `PS-06`)
- `notification_deliveries` (delivery status tracking across in-app/email channels)
- `announcements` (+ acknowledgment link — institutionally authored, teacher read-only in `CN-05`)

**Anti-Duplication Rule**: NEVER duplicate `classroom_questions` or `classroom_chat_messages` (`Module 05`) into `communication_messages`.
