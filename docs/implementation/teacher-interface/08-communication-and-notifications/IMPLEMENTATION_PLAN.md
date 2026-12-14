# Module 08 — Communication & Notifications: Implementation Plan

---

## 1. Sub-Domain Architecture (`Section D & M`)

Because Notification Alerts (`CN-01`–`CN-04`) are needed by Teacher Dashboard (`TD-05`) even before direct teacher-student chat (`CN-06`), Module `08` splits cleanly into **two decoupled internal sub-domains**:

### 1.1 Shared Notification Service Core (`CN-01`, `CN-02`, `CN-03`, `CN-04`, `CN-08`, `CN-09`)
- **Producer -> Inbox Flow**: Domain modules (Assessments published/submitted, Lesson publish alerts, Schedule exceptions, Announcements) emit normalized internal notification events -> Service checks recipient `notification_preferences` -> inserts `notifications` rows scoped strictly to `(school_id, recipient_user_id)` -> optional WS push (`CN-09`) increments client bell counters.
- **Dashboard Adapter (`TD-WIRE-05`)**: `notification.adapter.js` invokes Notification Service directly (`WHERE school_id = ? AND recipient_user_id = ?`) using explicit `req.user.userId` (never confusing `teacherId` with `userId` — `BUG-TD-04`).

### 1.2 Safeguarded School Messaging (`CN-05`, `CN-06`, `CN-07`)
```text
POST /api/v1/teacher/conversations OR /class-messages
   │
   ▼
[authenticate -> tenantContext -> authorizeRole("TEACHER") -> validate]
   │
   ▼
[Safeguarding & Recipient Policy Engine]
   ├── Check target school === req.context.schoolId
   ├── For student recipient -> verify active teacher_assignments + active student_enrollments (Mod 02)
   ├── For section broadcast -> verify teacher_assignments for sectionId; resolve active roster
   ├── Validate school communication policy (messaging allowed? guardian copy rules?)
   └── Enforce message rate limit & normalized text (zero raw HTML)
   │
   ▼
[withTransaction] ─▶ communication_conversations + communication_participants + communication_messages + optional attachment refs -> COMMIT
```

---

## 2. Dependency Boundaries (`Section H`)
- **Consumes**: Module `00` (`users`, `sections`), Module `02` (`student_enrollments`, `teacher_assignments` for recipient eligibility), Shared Private `media_assets` (attachments).
- **Produces**: `notification.adapter.js` (`Module 01`), shared notification preferences consumed by `Module 10` (`PS-06`).
- **Isolated From**: Module `05` Live Classroom (`classroom_questions`, `classroom_chat_messages`).
