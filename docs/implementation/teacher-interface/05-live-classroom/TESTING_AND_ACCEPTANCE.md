# Module 05 — Live Classroom: Testing & Acceptance Criteria

> **Test Status**: Not Implemented (`0` Live Classroom tests exist).

## Planned Verification Suites (`LC-12`)
1. **Lifecycle State Machine**: Invalid transitions (`CREATED -> COMPLETED`, `COMPLETED -> LIVE`, draft `lesson_version_id`) return deterministic `409` / `400`.
2. **Optimistic Navigation Concurrency**: Simultaneous navigation commands with identical `expectedRevision` succeed once and reject the loser (`409`).
3. **WebSocket Auth & Room Isolation**: Missing/expired JWT, deactivated user, unassigned teacher, or wrong-section/wrong-school student fail WS upgrade (`401`/`403`) with zero leaked room broadcasts.
4. **Idempotent Activity Submissions**: Repeated student submissions with same `submissionIdempotencyKey` record exactly one response; closed polls reject late writes.
5. **Reconnection Catch-Up**: Client disconnected at `seq=10` calls snapshot/reconnect and restores exact current slide + deltas (`seq > 10`) consistently.
6. **Clean Post-Session Handoff**: Ended session returns accurate summary (`LC-10`), updates Module `01` `completedClasses` & Module `03` `TC-08` status cleanly.

## Acceptance Checklist
- [ ] `DOQ-002` (v1/v2 spec + `ws` vs `Socket.IO` decision) ratified.
- [ ] All `classroom_*` tables deployed with composite `(school_id, ...)` FKs.
- [ ] REST lifecycle, WS gateway, polls, doubts (`LC-07`), moderated chat (`LC-08`), and reconnection (`LC-09`) verified passing.
- [ ] Attendance & Assessment adapter hooks cleanly decoupled without duplicate tables.
