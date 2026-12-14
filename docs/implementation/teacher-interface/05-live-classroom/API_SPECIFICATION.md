# Module 05 — Live Classroom: API & WebSocket Specification (Planned)

> **Spec Conflict Notice (`DOQ-002`)**: Master DOCX v1 uses `/teacher/live-classroom/...` + `/student/live-classroom/...` + `/live-classroom/...`, whereas v2 unifies routes under `/live-classroom/...`. Reconcile path conventions before Task D approval.

---

## 1. Planned REST API Inventory (Reconciling v1 & v2)

| Group | Method & Endpoints (Unified Candidate Paths) | Related Features | Primary Auth Role |
| :--- | :--- | :--- | :--- |
| **Session Discovery & Lifecycle** | `GET` / `POST /api/v1/teacher/live-classroom/sessions`, `GET /teacher/live-classroom/launch-options`, `GET/PATCH /live-classroom/sessions/:sessionId`, `POST .../{open,start,end,cancel}` | `LC-01`, `LC-02`, `LC-05` | `TEACHER` (`GET` filtered for `STUDENT`) |
| **Participants & Join** | `POST /live-classroom/sessions/:id/join`, `/leave`, `/reconnect`, `GET .../participants`, `POST .../participants/:participantId/{admit,remove}` | `LC-03`, `LC-09` | Enrolled `STUDENT` / assigned `TEACHER` |
| **Presentation Sync (Fallback/Snapshot)** | `GET /live-classroom/sessions/:id/presentation` (or `/snapshot`), `POST .../presentation/{next,previous,goto,navigate,pause,resume,restart}` | `LC-04`, `LC-05`, `LC-09` | Commands: Host `TEACHER`; Snapshot: Session participants |
| **Live Polls & Activities** | `GET /live-classroom/sessions/:id/activities`, `POST .../activities/:blockId/start`, `POST /live-classroom/activities/:activityId/{responses,close}`, `GET .../results` | `LC-06` | Start/Close/Results: Host `TEACHER`; Submit: Joined `STUDENT` |
| **Questions (Doubts)** | `GET/POST /live-classroom/sessions/:id/questions`, `POST /live-classroom/questions/:id/{review,answer,resolve,dismiss}` | `LC-07` | Submit: Participants; Manage: Host `TEACHER` |
| **Moderated Chat** | `GET/POST /live-classroom/sessions/:id/messages`, `POST /live-classroom/messages/:id/remove` | `LC-08` | Joined participants; Remove: Host `TEACHER` |
| **History & Summary** | `GET /live-classroom/sessions/:id/summary`, `GET .../history`, `GET /teacher/live-classroom/sessions/history` | `LC-10` | Teacher full / Student sanitized summary |

---

## 2. Planned WebSocket Protocol (`LC-11`)

- **Handshake Auth**: Verify Bearer/handshake JWT + live MySQL `is_active = 1` + valid `classroom_session_participants` membership before joining room `school:<schoolId>:session:<sessionId>`.
- **Outbound Server Event Envelope**:
  ```json
  {
    "eventId": "uuid",
    "sessionId": "session-id",
    "seq": 42,
    "controlRevision": 12,
    "type": "PRESENTATION_NAVIGATED",
    "occurredAt": "2026-12-09T09:30:00.000Z",
    "payload": {}
  }
  ```
- **Inbound Teacher Commands**: Must carry `{ commandId, expectedRevision, target }` for optimistic concurrency (`409 REVISION_CONFLICT` if stale).
- **Idempotency**: Activity response submissions require `submissionIdempotencyKey` preventing duplicate double-clicks.
