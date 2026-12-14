# Module 05 — Live Classroom: Implementation Plan

---

## 1. Hybrid REST + WebSocket Command Architecture (Section D & M)

Live Classroom separates **durable lifecycle & history mutations** (REST over HTTPS) from **low-latency room broadcasts** (WebSockets), sharing a single server-authoritative state transition service:

```text
Teacher Command (WS event OR REST fallback POST /presentation/navigate)
   │
   ▼
[Auth Check: Verified Teacher owns session & section in schoolId]
   │
   ▼
[withTransaction (MySQL)]
   ├── 1. SELECT ... FOR UPDATE on classroom_sessions / classroom_session_state
   ├── 2. Validate state === LIVE & expectedRevision === currentRevision (else 409)
   ├── 3. Validate target stage/block/slide belongs to pinned lesson_version_id
   ├── 4. Increment control_revision & append monotonic event (seq) in classroom_session_events
   └── 5. COMMIT transaction
   │
   ▼
[WebSocket Room Broadcast (`school:${schoolId}:session:${sessionId}`)]
   └── Emit envelope `{ eventId, seq, revision, type, serverTimestamp, payload }` to room clients
```

### Key Technical Concepts (`Section M`)
1. **Why Store Current State (`classroom_session_state`) + Append-Only Log (`classroom_session_events`)?**: Replaying hundreds of chat/slide events on every student reconnect is slow; keeping an indexed state row gives instant `O(1)` reconnect snapshots while the monotonic `seq` log guarantees no missed events in between (`LC-09`).
2. **State Machine Integrity (`LC-02`)**:
   - Valid transitions: `CREATED -> WAITING` (open lobby) -> `LIVE` (start) -> `COMPLETED` (end) | `CANCELLED` (before/during eligible window), plus pause/reconnect recovery flags (`RECONNECTING` / `is_paused`). Invalid jumps (e.g., ending a `CREATED` session cleanly or restarting a `COMPLETED` session) MUST fail with `409 INVALID_STATE_TRANSITION`.
3. **Why Reconcile v1 vs v2 First? (`DOQ-002`)**: v1 stores live polls in `classroom_session_interactions` without a dedicated chat table, whereas v2 adds `classroom_chat_messages` (`LC-08`), `classroom_activity_instances` (`LC-06`), and `classroom_session_state` matching all 12 backlog features (`LC-01`–`LC-12`). Using v2's relational schema fixes `LC-08` cleanly.

---

## 2. Dependency Integration Boundaries (`Section H`)
- **Mandatory Runtime Inputs**: Module `02` (`student_enrollments` & `teacher_assignments` / subject scope) + Module `04` (`lesson_versions` `status = 'PUBLISHED'`).
- **Feed Downstream Modules**:
  - **Module `01`**: Exposes `completedClasses` (`TD-02`) & recent live session indicators.
  - **Module `03`**: Exposes live/completed session status onto scheduled occurrences (`TC-08`).
  - **Module `07`**: Provides activity participation aggregates for `TA-08`.
  - **External Attendance & Module `06` Assessments**: Invoked via adapters (`sendAttendanceSignal`, `launchSectionAssessment`).
