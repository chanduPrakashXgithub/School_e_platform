# Module 08 — Communication & Notifications: Testing & Acceptance Criteria

> **Test Status**: Not Implemented (`0` Module 08 tests exist). Master Spec defines `AC-01`–`AC-20`.

## Planned Verification Suites (`CN-10`)
1. **Notification Inbox & Isolation (`CN-01`–`CN-04`)**: User A marks notifications read/unread without affecting User B's counters; `?unreadOnly=true` vs `false` returns accurate paginated totals.
2. **Safeguarding & Recipient Gating (`CN-06`)**: Teacher 3 cannot send messages to unassigned Section 2 students, withdrawn students, or School B users (`403`/`404`).
3. **Participant-Only Thread Privacy (`CN-07`)**: Third-party teacher in same school cannot read a private conversation (`404`).
4. **Broadcast Fan-Out & Preference Enforcement (`CN-08`)**: Preference opt-outs suppress muted delivery channels while keeping mandatory institutional alerts intact.
5. **No Live Classroom Leakage**: Confirm Module `05` classroom doubts/chat never bleed into `/teacher/conversations`.

## Acceptance Checklist
- [ ] Shared notification core (`notifications`, `notification_preferences`) reconciled cleanly with Module `01` (`TD-WIRE-05`) & Module `10` (`PS-06`).
- [ ] Safeguarding policy matrix & HTML sanitization verified under automated security tests.
- [ ] Live Classroom questions/chat cleanly separated from `communication_*` tables.
