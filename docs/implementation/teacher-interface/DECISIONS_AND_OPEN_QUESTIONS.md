# Architectural Decisions & Open Questions Register

> **Purpose**: Record every verified decision, resolved technical discrepancy, and explicit external-domain boundary discovered across the Teacher Interface backend implementation.

---

## 1. Summary Matrix

| ID | Topic | Category | Affected Modules | Status |
| :--- | :--- | :--- | :--- | :--- |
| `DOQ-001` | Module Numbering (`00`–`10` Roadmap Order) | Architecture Alignment | `02`–`10` | **Resolved** |
| `DOQ-002` | Live Classroom Specification Reconciliation & Native WS Gateway | API / Realtime | `05` | **Resolved** (Reconciled routes + `websocket-gateway.js`) |
| `DOQ-003` | Module 01 Remediation Defects (`BUG-TD-01`–`BUG-TD-08`) | Bug Fixes | `01` | **Resolved** |
| `DOQ-004` | Tech Stack Standard (Node ESM + Express 5 + `mysql2` + Zod + `node:test`) | Tech Stack | `00`–`10` | **Resolved** |
| `DOQ-005` | Dual Identifier Convention (`BIGINT` URL params + `public_id CHAR(36)`) | Database Schema | `04`–`10` | **Resolved** |
| `DOQ-006` | Timestamp Precision (`DATETIME(3)` UTC + `timezone: "Z"`) | Database Schema | `03`–`10` | **Resolved** |
| `DOQ-007` | Institutional Timezone (`schools.timezone` + `dateStrings: ["DATE"]`) | Multi-Timezone | `01`–`10` | **Resolved** |
| `DOQ-008` | Subject Binding (`teacher_subject_assignments` alongside `teacher_assignments`) | Authorization / Schema | `02`–`07` | **Resolved** |
| `DOQ-009` | Assignment Date-Window Evaluation in School Local Timezone | Authorization / TZ | `00`–`10` | **Resolved** |
| `DOQ-010` | Direct Parameterized Repository SQL (`executeQuery`/`executeMutation` w/ `school_id`) | Data Access | `02`–`10` | **Resolved** |
| `DOQ-011` | Central Curriculum Schema (`curriculum_*` + `CONTENT_ADMIN` role) | Shared Domain | `03`, `04`, `06`, `07`, `09` | **Resolved** (`003_shared_foundation_extensions.sql`) |
| `DOQ-012` | Official Attendance Domain Owner | External Prerequisite | `02`, `05`, `07` | **External Scope** (Graceful `UNAVAILABLE` fallback preserved) |
| `DOQ-013` | Private Media Object Storage & Magic-Byte Scan | Infra Port | `04`, `09`, `10` | **Local Port Implemented** (External S3/GCS bucket creds deferred to infra) |
| `DOQ-014` | Module 02 Routes, Student Enrollment Schema & Guardian Privacy | Domain Contract | `02`, `08` | **Resolved** (Guardian threads `403` until guardian user accounts exist) |
| `DOQ-015` | Institutional Timetable & School Calendar Schema + Filters | Schema / API | `03` | **Resolved** (`005_timetable_and_calendar.sql`; Admin write CRUD out of Teacher scope) |
| `DOQ-016` | Teaching Studio Canonical Feature Mapping (`TS-01`–`TS-14`) | Doc Mapping | `04` | **Resolved** |
| `DOQ-017` | Module 01 P1 Endpoints (`/summary`, `quickActions`, `preferences`) | API Scope | `01` | **Resolved** |
| `DOQ-018` | Shared Auth Extensions (`auth_sessions`, password change, `logout-all`) | Auth Security | `00`, `10` | **Resolved** |
| `DOQ-019` | Shared Notification Core (`003`) & Unified WebSocket Gateway (`wsGateway`) | Realtime / Events | `01`, `05`, `08` | **Resolved** (`/ws/live-classroom` & `/ws/notifications`) |

---

## 2. Explicit Remaining External Prerequisites

1. **`DOQ-012` — Official Student Attendance Service**: No institutional attendance tables or roster-marking workflows exist in the Teacher backend scope. `GET /api/v1/teacher/students/:studentId/academic-summary` (`attendanceSummary: null`, `sourceStatus.attendance: "UNAVAILABLE"`) and `GET /api/v1/teacher/analytics/*` (`officialAttendanceRate.sourceAvailability: "UNAVAILABLE"`, `unavailableReason: "OFFICIAL_ATTENDANCE_OUT_OF_SCOPE"`) intentionally preserve safe, non-fabricated degradation. Live Classroom (`LC`) session lifecycle signals emit through `attendanceSignalPort` cleanly.
2. **`DOQ-013` — Production Cloud Object Storage & AV Scanner**: `src/core/storage/storage.service.js` provides full signed ticket upload/download, size verification, magic-byte inspection (`detectMagicMime`), quarantine status, and local private storage under `storage/private/`. Production deployments requiring S3/GCS or external malware scanning simply configure an external storage provider behind the same `storageService` interface.
3. **Guardian User Accounts (`users.role`)**: Schema ENUM `('SCHOOL_ADMIN','TEACHER','STUDENT','CONTENT_ADMIN')` does not include a `GUARDIAN` role. Guardian directory contacts read cleanly from `student_profiles`, while `POST /api/v1/teacher/conversations` with `conversationType: "GUARDIAN"` deterministically rejects with `403 GUARDIAN_MESSAGING_UNAVAILABLE`.
4. **Institutional Admin Schedule/Enrollment Creation APIs**: Migrations `004`–`005` establish full MySQL tables (`student_enrollments`, `student_profiles`, `teacher_subject_assignments`, `timetable_entries`, `timetable_exceptions`, `calendar_events`). Institutional admin CRUD routes to populate enrollments and master timetables remain outside the Teacher-facing module suite (aside from admin monitoring/announcement/resource-review endpoints).
