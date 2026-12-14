# Module 05 — Live Classroom: Database & Data Sources

> **Live Schema Status**: **0 Live Classroom tables exist in MySQL today.** Must resolve `DOQ-002` (v1 vs v2), `DOQ-005` (`BIGINT` vs `public_id`), and `DOQ-006` (`DATETIME(3)`) prior to migration.

---

## 1. Existing & Upstream Shared Entities Referenced (Composite Tenant FKs)

- Module `00`: `schools`, `academic_years`, `classes`, `sections`, `subjects`, `users`, `teacher_assignments`
- Module `02`: `student_enrollments`, `teacher_subject_assignments`
- Module `03` *(optional FK)*: `timetable_entries` / occurrence ID
- Module `04`: `lessons`, `lesson_versions` *(MUST be `PUBLISHED`)*, `lesson_schedules` *(optional FK)*

---

## 2. Reconciled Proposed Tables (v1 vs v2 Comparison)

Version B (`Lines 10179–10638` of `SCHOOL LEARNING PLATFORM.docx`) supplies the most complete schema aligned to `LC-01`–`LC-12`:

| Proposed Table (v2 Baseline Recommended) | v1 Equivalent | Responsibility |
| :--- | :--- | :--- |
| `classroom_sessions` | `classroom_sessions` | Session lifecycle (`CREATED`/`WAITING`/`LIVE`/`COMPLETED`/`CANCELLED`), pinned `lesson_version_id`, `control_revision`, timestamps |
| `classroom_session_participants` | `classroom_session_participants` | Active teacher & admitted/waiting students, join/leave state, role inside session |
| `classroom_session_state` | `classroom_session_snapshots` | Authoritative active `{ stage_id, block_id, slide_id }`, pause state, last `seq` for instant reconnect (`LC-09`) |
| `classroom_session_events` | `classroom_session_events` | Monotonic ordered (`UNIQUE (session_id, seq)`) append-only room event log |
| `classroom_activity_instances` | `classroom_session_interactions` | Live polls / interactive checkpoints opened during a session |
| `classroom_activity_responses` | `classroom_interaction_responses` | Idempotent student answers (`UNIQUE` per policy + `idempotency_key`) |
| `classroom_questions` | `classroom_session_questions` | In-class student questions/doubts owned strictly by Live Classroom (`LC-07`) |
| `classroom_chat_messages` | *(Missing in v1)* | Real-time classroom text chat & moderation flags (`LC-08`) |
| `classroom_session_audit_logs` | `classroom_session_audit_logs` | Control & moderation audit trail (kick/remove/end/force transitions) |

*(Every table includes `school_id BIGINT UNSIGNED NOT NULL` + composite `(school_id, parent_id)` FKs.)*
