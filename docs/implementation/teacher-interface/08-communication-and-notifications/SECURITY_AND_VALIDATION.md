# Module 08 — Communication & Notifications: Security, Safeguarding & Privacy

- **Participant-Only Reads (`Sec 12.5`)**: Queries on `communication_conversations`, `communication_messages`, and `communication_message_attachments` MUST verify membership in `communication_participants` AND `school_id = req.context.schoolId`. Even `SCHOOL_ADMIN` cannot dump private conversations without explicit policy + audit trail.
- **Safeguarding & Enrollment Scoping (`Sec 12.4`)**:
  - Teachers can message ONLY enrolled students inside their actively assigned sections (`Module 02`) and approved guardians (if enabled under `DOQ-014`).
  - Supports policy enforcement for restricted communication hours, blocked direct student DMs (forcing group/guardian CC), and abuse reporting (`communication_message_reports`).
- **Notification Privacy**: Notification previews redact sensitive PII; `notifications` strictly verify `recipient_user_id = req.user.userId` (catching `BUG-TD-04` invariant across all alert paths).
- **XSS, Attachments & Rate Limiting**: Store normalized plain text (no untrusted raw HTML), gate attachments through signed private `media_assets` URLs (`DOQ-013`), and apply per-user send rate limits.
