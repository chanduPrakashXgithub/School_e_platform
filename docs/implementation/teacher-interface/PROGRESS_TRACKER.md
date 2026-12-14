# Global Progress Tracker — School Learning Platform (Teacher Interface)

> **Tracking Principle**: Documentation completion (`Documentation Status`) and code/test completion (`Implementation Status`, `Test Status`) are tracked strictly separately. Code generated without full verification, remediation, and live upstream integration where required is **not** falsely marked `Completed`. Explicit external-domain prerequisites (`DOQ-012` Official Attendance, external Cloud Object Storage credentials in `DOQ-013`, Guardian user accounts) are preserved with safe graceful fallbacks and recorded transparently below.
> **Official Status Enum**: `Not Started` | `Planning` | `Awaiting Approval` | `In Development` | `Explanation Pending` | `Testing` | `Acceptance Pending` | `Completed` | `Blocked`

---

## 1. Module-Level Summary

| Module ID | Module Name | Folder | Doc Status | Impl Status | Test Status | Target Focus / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **00** | Shared Backend Foundation | [`00-shared-backend-foundation/`](./00-shared-backend-foundation/README.md) | Documented & Synced | `Completed` | Verified (`npm test`, `db:check`, `migrate`, `test:tenant`, `auth-media-storage.test.js`) | `001`–`003` shared tables (`auth_sessions`, `idempotency_keys`, `media_assets`, `curriculum_*`, `notifications*`), local private `StorageService`, RFC-6455 `websocket-gateway.js`, `wiring.js` |
| **01** | Teacher Dashboard | [`01-teacher-dashboard/`](./01-teacher-dashboard/README.md) | Documented & Synced | `Completed` | Verified (`dashboard.test.js`, `test/teacher-dashboard/*`, cross-module integration suites) | All upstream adapters (`timetable`, `studio`, `classroom`, `assessment`, `notification`, `preferences`) wired to live MySQL-backed modules via `wiring.js` |
| **02** | My Classes & Students | [`02-my-classes-and-students/`](./02-my-classes-and-students/README.md) | Documented & Synced | `Completed` *(External Attendance `UNAVAILABLE` per `DOQ-012`)* | Verified (`classes-students.test.js`, `assessments-analytics.test.js`) | `004_students_and_enrollments.sql`; routes, roster search/sort, subject context, academic summary wired to Mod 06/07; `attendanceSummary` gracefully `UNAVAILABLE` (`DOQ-012`) |
| **03** | Teacher Timetable & Calendar | [`03-teacher-timetable-and-calendar/`](./03-teacher-timetable-and-calendar/README.md) | Documented & Synced | `Completed` | Verified (`timetable-calendar.test.js`) | `005_timetable_and_calendar.sql`; day/week/month projections, exceptions, holiday suspension precedence, conflict check, Studio/Classroom overlays |
| **04** | Teaching Studio | [`04-teaching-studio/`](./04-teaching-studio/README.md) | Documented & Synced | `Completed` *(Local Media Adapter for `DOQ-013`)* | Verified (`teaching-studio.test.js`) | `006_studio_and_resources.sql`; lesson builder, locks, stages/blocks diff-sync, presentations/slides/elements, animations/activities, versioning, publish, schedules |
| **05** | Live Classroom | [`05-live-classroom/`](./05-live-classroom/README.md) | Documented & Synced | `Completed` | Verified (`live-classroom.test.js`) | `007_live_classroom.sql`; REST lifecycle, waiting room, `/ws/live-classroom` state/slide sync, sequence resume, polls/activities, Q&A, chat, reconnect & disconnect handling |
| **06** | Assessment Management | [`06-assessment-management/`](./06-assessment-management/README.md) | Documented & Synced | `Completed` | Verified (`assessments-analytics.test.js`) | `008_assessments.sql`; 12 question types, rubrics, bank, immutable versions, student attempt lifecycle, response sanitization, grading, release & Mod 08 notification events |
| **07** | Teaching Performance & Learning Analytics | [`07-teaching-performance-and-learning-analytics/`](./07-teaching-performance-and-learning-analytics/README.md) | Documented & Synced | `Completed` *(Attendance `UNAVAILABLE` per `DOQ-012`)* | Verified (`assessments-analytics.test.js`) | Evidence-backed analytics over Mod 02/04/05/06 tables, `analytics_audit_logs`, drilldowns, trends, data-status; `officialAttendanceRate` remains `UNAVAILABLE` (`DOQ-012`) |
| **08** | Communication & Notifications | [`08-communication-and-notifications/`](./08-communication-and-notifications/README.md) | Documented & Synced | `Completed` *(Guardian Account Threads Blocked External Role)* | Verified (`communication-notifications-profile.test.js`) | `003` notifications + `009_communication.sql`; `/ws/notifications`, channel prefs & skip records, sanitized announcements, direct/class messaging; Guardian threads reject `403 GUARDIAN_MESSAGING_UNAVAILABLE` until guardian accounts exist |
| **09** | Teaching Resources | [`09-teaching-resources/`](./09-teaching-resources/README.md) | Documented & Synced | `Completed` | Verified (`teaching-studio.test.js`) | Reuses `006` `content_items`/`media_assets`; private & shared catalog, admin approval workflow, collections, favorites, signed previews, Studio draft refs |
| **10** | Teacher Profile & Settings | [`10-teacher-profile-and-settings/`](./10-teacher-profile-and-settings/README.md) | Documented & Synced | `Completed` | Verified (`communication-notifications-profile.test.js`) | `010_profile_preferences_analytics.sql`; optimistic lock `version`, XSS checks, avatar upload/delete, `user_preferences` (`TD-08` absorbed), security password/sessions |

---

## 2. Module 00 — Shared Backend Foundation (`F0.1`–`F0.13`)

| Module | Feature ID | Feature Name | Documentation Status | Implementation Status | Test Status | Dependencies | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Module 00 | `F0.1` | Inspect Project & Source Documents | Documented | `Completed` | Verified (Audit) | None | Audited against specs & live DB |
| Module 00 | `F0.2` | Node.js & Express Application Setup | Documented | `Completed` | Passing (`api.test.js`) | `F0.1` | Express 5.3 ESM (`app.js`, `server.js`) |
| Module 00 | `F0.3` | MySQL Connection & Pooling | Documented | `Completed` | Passing (`db:check`) | `F0.2`, `F0.4` | `mysql2/promise` pool (10 conns, `timezone: "Z"`, `SET time_zone = '+00:00'`, `dateStrings: ["DATE"]`) + `withTransaction` |
| Module 00 | `F0.4` | Environment Configuration | Documented | `Completed` | Verified (Boot) | `F0.2` | Zod fail-fast validation (`config/env.js`) |
| Module 00 | `F0.5` | API Routing & Versioning | Documented | `Completed` | Passing (`api.test.js`, `edge-cases-and-security.test.js`) | `F0.2` | `/api/v1` router (`routes/v1/index.js`, verified zero duplicate routes + 2 WS namespaces) |
| Module 00 | `F0.6` | Common Response & Error Handling | Documented | `Completed` | Passing (`api.test.js`) | `F0.5` | `ApiResponse.success` + `AppError` + `INVALID_JSON` |
| Module 00 | `F0.7` | Request Validation | Documented | `Completed` | Passing (`validation.test.js`) | `F0.6` | Zod `req.validated` (`body ?? {}`) |
| Module 00 | `F0.8` | Authentication Integration | Documented | `Completed` | Passing (`api.test.js`, `auth-media-storage.test.js`) | `F0.3`, `F0.7` | `/login`, `/me`, `/change-password`, `/logout-all`, `/sessions`, `auth_sessions` DB expiry & revocation |
| Module 00 | `F0.9` | Teacher Authorization | Documented | `Completed` | Passing (`security.test.js`, `api.test.js`) | `F0.8`, `F0.10` | `authorizeRole` (`ADMIN: "SCHOOL_ADMIN"`, `TEACHER`, `STUDENT`, `CONTENT_ADMIN`) + assignment ABAC |
| Module 00 | `F0.10` | School-Level Data Isolation | Documented | `Completed` | Passing (`test:tenant`, `security.test.js`) | `F0.8` | `tenantContext` (`CLIENT_TENANT_OVERRIDE`) + `school_id` predicates across all 79 business tables |
| Module 00 | `F0.11` | Database Migration & Seed Strategy | Documented | `Completed` | Passing (`migrate`) | `F0.3` | Migrations `001`–`010` idempotent and verified |
| Module 00 | `F0.12` | Automated Testing Infrastructure | Documented | `Completed` | Passing (`npm test`: `112/112`) | `F0.2`–`F0.11` | `node:test` across 17 suites (`0` failed, `0` skipped) |
| Module 00 | `F0.13` | API & Technical Documentation | Documented | `Completed` | Verified | `F0.1`–`F0.12` | `backend/docs/` + unified `docs/implementation/teacher-interface/` |

---

## 3. Module 01 — Teacher Dashboard (`TD-01`–`TD-10`)

| Module | Feature ID | Feature Name | Documentation Status | Implementation Status | Test Status | Dependencies | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Module 01 | `TD-01` | Dashboard Overview | Documented & Synced | `Completed` | Passing (`dashboard.test.js`, `adapters.test.js`) | Mod 00–10 | All adapters (`timetable`, `studio`, `classroom`, `assessment`, `notification`, `preferences`) return live `SUCCESS` payloads |
| Module 01 | `TD-02` | Today's Classes | Documented & Synced | `Completed` | Passing (`timetable-calendar.test.js`) | `TD-01`, Mod 03, Mod 05 | Wired to live `teacherTimetableService` & `liveClassroomService` session metrics |
| Module 01 | `TD-03` | Upcoming Lessons | Documented & Synced | `Completed` | Passing (`timetable-calendar.test.js`) | `TD-01`, Mod 03, Mod 04 | Wired to `teacherTimetableService.getUpcomingScheduleForDashboard` with Studio overlays |
| Module 01 | `TD-04` | Pending Work | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`, `assessments-analytics.test.js`) | `TD-01`, Mod 04, Mod 06 | Wired to `studioService` drafts (`/teacher/studio/lessons/:id`) & `assessmentsService` grading queue (`/teacher/assessment-assignments/:id/submissions`) |
| Module 01 | `TD-05` | Alerts & Notifications | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `TD-01`, Mod 08 | Wired to `notificationsService` (`getUnreadCountForDashboard`, `getRecentAlertsForDashboard`) |
| Module 01 | `TD-06` | Quick Actions | Documented & Synced | `Completed` | Passing (`dashboard.service.test.js`) | `TD-01` | Derived allowlisted internal action paths |
| Module 01 | `TD-07` | Dashboard Summary | Documented & Synced | `Completed` | Passing (`dashboard.test.js`, `timetable-calendar.test.js`) | `TD-01`–`TD-06` | `GET /api/v1/teacher/dashboard/summary` returns real live KPI counts |
| Module 01 | `TD-08` | Dashboard Preferences | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `TD-01`, Mod 10 | Persisted in `user_preferences` via `teacherProfileService` and Zod-validated via `preferences.adapter.js` |
| Module 01 | `TD-09` | Dashboard Performance | Documented & Synced | `Completed` | Passing (`npm test`) | `TD-01`–`TD-07` | Count-only `/summary` & indexed `school_id` queries |
| Module 01 | `TD-10` | Acceptance Testing | Documented & Synced | `Completed` | Passing (`112/112` `npm test`) | `TD-01`–`TD-09` | Unit, DI, live MySQL, security, and cross-module suites passing |

---

## 4. Module 02 — My Classes & Students (`MC-01`–`MC-10`)

| Module | Feature ID | Feature Name | Documentation Status | Implementation Status | Test Status | Dependencies | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Module 02 | `MC-01` | Assigned Classes | Documented & Synced | `Completed` | Passing (`classes-students.test.js`) | Mod 00, `004` | `GET /api/v1/teacher/classes` (`teacher_assignments`) |
| Module 02 | `MC-02` | Assigned Sections | Documented & Synced | `Completed` | Passing (`classes-students.test.js`) | `MC-01` | `GET /api/v1/teacher/classes/:classId/sections` |
| Module 02 | `MC-03` | Class Overview | Documented & Synced | `Completed` | Passing (`classes-students.test.js`) | `MC-01`, `MC-02` | `GET /api/v1/teacher/classes/:classId` |
| Module 02 | `MC-04` | Student Roster | Documented & Synced | `Completed` | Passing (`classes-students.test.js`) | `MC-02`, `004` | `GET /api/v1/teacher/sections/:sectionId/students` |
| Module 02 | `MC-05` | Student Search | Documented & Synced | `Completed` | Passing (`classes-students.test.js`) | `MC-04` | `GET /api/v1/teacher/students` scoped to active assignments |
| Module 02 | `MC-06` | Student Filters | Documented & Synced | `Completed` | Passing (`classes-students.test.js`) | `MC-04` | Enrollment status, gender, subject, academic year, sort & pagination |
| Module 02 | `MC-07` | Student Profile | Documented & Synced | `Completed` | Passing (`classes-students.test.js`) | `MC-04` | Active-enrollment + current-academic-year gated profile view |
| Module 02 | `MC-08` | Student Academic Context | Documented & Synced | `Completed` *(Attendance `UNAVAILABLE`)* | Passing (`classes-students.test.js`, `assessments-analytics.test.js`) | `MC-07`, Mod 06, Mod 07 | Live Mod 06/07 scores (`GRADED`/`RELEASED`); `attendanceSummary: null`, `sourceStatus.attendance: "UNAVAILABLE"` (`DOQ-012`) |
| Module 02 | `MC-09` | Subject Context | Documented & Synced | `Completed` | Passing (`classes-students.test.js`) | `004` | `teacher_subject_assignments` (`GET /classes/:classId/sections/:sectionId/subjects`) |
| Module 02 | `MC-10` | Acceptance Testing | Documented & Synced | `Completed` | Passing (`classes-students.test.js`) | `MC-01`–`MC-09` | Verified sorting, IDOR, withdrawn students, SQLi inputs, tenant isolation |

---

## 5. Module 03 — Teacher Timetable & Calendar (`TC-01`–`TC-10`)

| Module | Feature ID | Feature Name | Documentation Status | Implementation Status | Test Status | Dependencies | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Module 03 | `TC-01` | Daily Timetable | Documented & Synced | `Completed` | Passing (`timetable-calendar.test.js`) | Mod 00, `005` | `GET /api/v1/teacher/timetable/day` + Dashboard `timetable.adapter.js` |
| Module 03 | `TC-02` | Weekly Timetable | Documented & Synced | `Completed` | Passing (`timetable-calendar.test.js`) | `TC-01` | `GET /api/v1/teacher/timetable/week` |
| Module 03 | `TC-03` | Monthly Calendar | Documented & Synced | `Completed` | Passing (`timetable-calendar.test.js`) | `TC-01`, `TC-06` | `GET /api/v1/teacher/timetable/month` & `/calendar` |
| Module 03 | `TC-04` | Class Schedule Details | Documented & Synced | `Completed` | Passing (`timetable-calendar.test.js`) | `TC-01` | `GET /api/v1/teacher/timetable/occurrences/:occurrenceId` |
| Module 03 | `TC-05` | Schedule Exceptions | Documented & Synced | `Completed` | Passing (`timetable-calendar.test.js`) | `TC-01` | `GET /api/v1/teacher/timetable/exceptions` + holiday suspension precedence |
| Module 03 | `TC-06` | Academic Calendar | Documented & Synced | `Completed` | Passing (`timetable-calendar.test.js`) | `005` | `calendar_events` scoped (`SCHOOL_WIDE`, `CLASS`, `SECTION`, `TEACHER`) |
| Module 03 | `TC-07` | Lesson Schedule Integration | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TC-01`, Mod 04 | Overlays published Studio schedules & detects timetable/holiday conflicts |
| Module 03 | `TC-08` | Live Session Integration | Documented & Synced | `Completed` | Passing (`live-classroom.test.js`) | `TC-01`, Mod 05 | Overlays active/completed Live Classroom sessions (`CANCELLED` excluded) |
| Module 03 | `TC-09` | Calendar Filters | Documented & Synced | `Completed` | Passing (`timetable-calendar.test.js`) | `TC-01`–`TC-06` | `GET /api/v1/teacher/timetable/filters` (`ER_FIELD_IN_ORDER_BY_NOT_IN_SELECT` fixed) |
| Module 03 | `TC-10` | Acceptance Testing | Documented & Synced | `Completed` | Passing (`timetable-calendar.test.js`) | `TC-01`–`TC-09` | Verified TZ windows, holiday precedence, filters, Dashboard integration |

---

## 6. Module 04 — Teaching Studio (`TS-01`–`TS-14` Backend Backlog / `TS-15` UI Mapping)

> **Mapping Note**: Backend feature tracking follows `Teacher_Interface_implementation_plan.docx` (`TS-01`–`TS-14`); cross-references to Master Spec UI sections (`TS-01`–`TS-15`) are mapped in [`04-teaching-studio/FEATURES.md`](./04-teaching-studio/FEATURES.md) & [`DOQ-016`](./DECISIONS_AND_OPEN_QUESTIONS.md).

| Module | Feature ID | Feature Name | Documentation Status | Implementation Status | Test Status | Dependencies | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Module 04 | `TS-01` | Lesson Listing | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | Mod 00, `006` | `GET /api/v1/teacher/lessons` + feeds `studio.adapter.js` |
| Module 04 | `TS-02` | Create Lesson | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TS-01`, `003` | `POST /api/v1/teacher/lessons` validates topics & curriculum objectives |
| Module 04 | `TS-03` | Lesson Editing | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TS-02` | Edit locks (`X-Edit-Lock-Token` enforced), optimistic revision, diff-sync `PUT /draft` |
| Module 04 | `TS-04` | Lesson Stages | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TS-02` | Stage CRUD, duplicate, reorder |
| Module 04 | `TS-05` | Content Blocks | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TS-04` | Block CRUD, reorder (no duplicates), animation & interactive activity configs |
| Module 04 | `TS-06` | Content Library | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TS-05` | Visibility-enforced content search & resource block links |
| Module 04 | `TS-07` | Media Management | Documented & Synced | `Completed` *(Local Dev Storage Adapter)* | Passing (`auth-media-storage.test.js`, `teaching-studio.test.js`) | `TS-05` | Signed upload/download tickets, magic-byte MIME verification & quarantine (`storage.service.js`) |
| Module 04 | `TS-08` | Presentation Builder | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TS-05` | Presentations, slides, slide elements, `mediaAssetId` media ref sync |
| Module 04 | `TS-09` | Lesson Preview | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TS-04`–`TS-08` | Student preview strips `TEACHER`-only blocks, notes & answer rules |
| Module 04 | `TS-10` | Version Management | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TS-03`–`TS-08` | Immutable snapshots, version diff, restore new draft |
| Module 04 | `TS-11` | Lesson Publishing | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TS-10` | Completeness checks (`slide_elements` media verified) -> immutable `lesson_versions` |
| Module 04 | `TS-12` | Lesson Scheduling | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TS-11`, Mod 03 | Section/subject/date-window & timetable/holiday overlap checks + TZ overlays |
| Module 04 | `TS-13` | Lesson Reuse | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TS-02`, `TS-10` | Deep clone across authorized classes/sections |
| Module 04 | `TS-14` | Acceptance Testing | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TS-01`–`TS-13` | Verified locks, preservation on whole save, preview sanitization, scheduling |

---

## 7. Module 05 — Live Classroom (`LC-01`–`LC-12`)

| Module | Feature ID | Feature Name | Documentation Status | Implementation Status | Test Status | Dependencies | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Module 05 | `LC-01` | Create Session | Documented & Synced | `Completed` | Passing (`live-classroom.test.js`) | Mod 02, Mod 04, `007` | Validates teacher section+subject assignment, lesson version & `lessonScheduleId` scope |
| Module 05 | `LC-02` | Session Lifecycle | Documented & Synced | `Completed` | Passing (`live-classroom.test.js`) | `LC-01` | State machine (`CREATED`/`WAITING`/`LIVE`/`RECONNECTING`/`COMPLETED`/`CANCELLED`) + `PATCH` |
| Module 05 | `LC-03` | Student Joining | Documented & Synced | `Completed` | Passing (`live-classroom.test.js`) | `LC-02`, `004` | Enrollment check, waiting room admission gate, WS disconnect state updates |
| Module 05 | `LC-04` | Presentation Synchronization | Documented & Synced | `Completed` | Passing (`live-classroom.test.js`) | `LC-02`, `LC-11`, Mod 04 | Optimistic `stateRevision` & monotonic `seq` over `/ws/live-classroom` |
| Module 05 | `LC-05` | Teacher Controls | Documented & Synced | `Completed` | Passing (`live-classroom.test.js`) | `LC-02`, `LC-11` | Open lobby, admit/remove, navigate/goto/next/previous/pause/resume/restart, end |
| Module 05 | `LC-06` | Student Participation | Documented & Synced | `Completed` | Passing (`live-classroom.test.js`) | `LC-03`, `LC-11` | Live polls/activities (`STUDENT`-only response POST, single active guard, duplicate block) |
| Module 05 | `LC-07` | Classroom Questions | Documented & Synced | `Completed` | Passing (`live-classroom.test.js`) | `LC-03`, `LC-11` | Student doubt queue & rate-limited submission |
| Module 05 | `LC-08` | Classroom Chat | Documented & Synced | `Completed` | Passing (`live-classroom.test.js`) | `LC-03`, `LC-11` | In-session messages gated on `JOINED` admission + moderation removal |
| Module 05 | `LC-09` | Reconnection | Documented & Synced | `Completed` | Passing (`live-classroom.test.js`) | `LC-04`, `LC-11` | `SYNC.RESUME` delta event catch-up + `SYNC.SNAPSHOT` fallback |
| Module 05 | `LC-10` | Session History | Documented & Synced | `Completed` | Passing (`live-classroom.test.js`) | `LC-02`, `LC-06`–`LC-08` | `/history` & `/summary` endpoints; feeds Dashboard & Timetable |
| Module 05 | `LC-11` | Realtime Communication | Documented & Synced | `Completed` | Passing (`live-classroom.test.js`) | `websocket-gateway.js` | RFC-6455 WS server with `auth_sessions` JTI verification, continuation frames & heartbeats |
| Module 05 | `LC-12` | Acceptance Testing | Documented & Synced | `Completed` | Passing (`live-classroom.test.js`) | `LC-01`–`LC-11` | Live WS upgrade, waiting room block, concurrency, reconnect verified |

---

## 8. Module 06 — Assessment Management (`AM-01`–`AM-15`)

| Module | Feature ID | Feature Name | Documentation Status | Implementation Status | Test Status | Dependencies | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Module 06 | `AM-01` | Assessment Listing | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | Mod 02, `008` | Feeds `assessment.adapter.js` & `ARCHIVED` filtering |
| Module 06 | `AM-02` | Create Assessment | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `AM-01` | Teacher subject/class validation + v1 `DRAFT` |
| Module 06 | `AM-03` | Assessment Configuration | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `AM-02` | Duration, passing marks (`<= totalMarks` checked), shuffle & feedback settings |
| Module 06 | `AM-04` | Question Management | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `AM-02` | Inline & bank question add/update/remove/reorder |
| Module 06 | `AM-05` | Question Types (`12` types) | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `AM-04` | All 12 types (`MCQ`, `MULTI_SELECT`, `TRUE_FALSE`, `FILL_BLANKS`, `MATCHING`, `SHORT_ANSWER`, `LONG_ANSWER`, `NUMERICAL`, `IMAGE_BASED`, `AUDIO_BASED`, `ORDERING`, `INTERACTIVE`) validated & evaluated |
| Module 06 | `AM-06` | Question Bank | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `AM-04` | Ownership, subject match, `ACTIVE` check & rubrics |
| Module 06 | `AM-07` | Assessment Versioning | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `AM-04` | Immutable published/archived snapshots |
| Module 06 | `AM-08` | Publishing | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `AM-03`, `AM-07` | Completeness checks -> immutable `PUBLISHED` |
| Module 06 | `AM-09` | Assignments | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `AM-08`, Mod 02 | Assign to authorized section; `activate` transition dispatches notifications; closed modification locked |
| Module 06 | `AM-10` | Student Assignment | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `AM-09`, `004` | Snapshot rosters, exemptions, eligibility checks |
| Module 06 | `AM-11` | Submissions | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `AM-10` | Rate-limited student start/save/resume/submit; `sanitizePromptForStudent` strips all answer hints |
| Module 06 | `AM-12` | Grading | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `AM-05`, `AM-11` | Auto-evaluation, rubric-criterion validation, manual override `GRADED` tracking, finalize & regrade audit history |
| Module 06 | `AM-13` | Results | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `AM-12` | Feeds Mod 02 `academic-summary` & Mod 07 `analytics` |
| Module 06 | `AM-14` | Result Release | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `AM-13` | Honors `MANUAL` vs `AUTO_AFTER_GRADING`; unreleased student `/summary` blocked with `403 RESULTS_NOT_RELEASED` |
| Module 06 | `AM-15` | Acceptance Testing | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `AM-01`–`AM-14` | Full 12-type end-to-end grading & security suite verified |

---

## 9. Module 07 — Teaching Performance & Learning Analytics (`TA-01`–`TA-10`)

| Module | Feature ID | Feature Name | Documentation Status | Implementation Status | Test Status | Dependencies | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Module 07 | `TA-01` | Analytics Overview | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | Mod 02, 04, 05, 06 | Real metrics + data sufficiency (`lessonDeliveryRate` included) & `/data-status` (`MAX(at1.updated_at)` fixed) |
| Module 07 | `TA-02` | Class Performance | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `TA-01` | Section rollups & breakdowns (`GRADED`/`RELEASED` only) |
| Module 07 | `TA-03` | Student Progress | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `TA-02` | Section-student metrics & per-student authorized progress |
| Module 07 | `TA-04` | Topic Performance | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | Mod 06, `003` | Topic rollups & teacher subject-scoped topic drilldown (`checkTeacherSubjectAccess`) |
| Module 07 | `TA-05` | Assessment Analytics | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | Mod 06 | Question breakdown with optional `from`/`to` window filter |
| Module 07 | `TA-06` | Completion Analytics | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | Mod 04, Mod 06 | Scheduled vs completed lessons & completion rates |
| Module 07 | `TA-07` | Attendance Analytics | Documented & Synced | `Completed` *(Explicit `UNAVAILABLE` Fallback per `DOQ-012`)* | Passing (`assessments-analytics.test.js`) | External Attendance Domain | Safely returns `sourceAvailability: "UNAVAILABLE"`, `unavailableReason: "OFFICIAL_ATTENDANCE_OUT_OF_SCOPE"` |
| Module 07 | `TA-08` | Participation Analytics | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | Mod 05 | Live session participation using valid `actual_started_at` & `'COMPLETED'` status |
| Module 07 | `TA-09` | Trend Analysis | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `TA-02`–`TA-08` | Weekly/monthly windowed bucket trends |
| Module 07 | `TA-10` | Acceptance Testing | Documented & Synced | `Completed` | Passing (`assessments-analytics.test.js`) | `TA-01`–`TA-09` | End-to-end drilldowns, IDOR, topic scope & Mod 02 summary verified |

---

## 10. Module 08 — Communication & Notifications (`CN-01`–`CN-10`)

| Module | Feature ID | Feature Name | Documentation Status | Implementation Status | Test Status | Dependencies | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Module 08 | `CN-01` | Notification Listing | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `003` | Supports `status` & `unreadOnly` query filter + feeds Dashboard `/alerts` |
| Module 08 | `CN-02` | Notification Details | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `CN-01` | Scoped to `recipient_user_id` |
| Module 08 | `CN-03` | Read Status | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `CN-01` | Single mark read & `read-all` with unread recompute |
| Module 08 | `CN-04` | Notification Preferences | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `CN-01`, Mod 10 | Channel & category muting; prevents disabling mandatory `SYSTEM`/`IN_APP` |
| Module 08 | `CN-05` | School Announcements | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `003` | HTML-sanitized title/body, expiry filter (`expires_at`), teacher acknowledge |
| Module 08 | `CN-06` | Communication | Documented & Synced | `Completed` *(Guardian Account Threads Blocked External Role)* | Passing (`communication-notifications-profile.test.js`) | `009`, Mod 02 | Direct & class messaging + `LEFT` sync for withdrawn students; Guardian threads reject `403 GUARDIAN_MESSAGING_UNAVAILABLE` |
| Module 08 | `CN-07` | Message History | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `CN-06` | Paginated threads, mute/archive, attachments, reporting |
| Module 08 | `CN-08` | Notification Delivery | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `CN-01`, `CN-04` | Records `DELIVERED` & `SKIPPED_BY_PREFERENCE` per disabled external channel in `notification_deliveries` |
| Module 08 | `CN-09` | Realtime Updates | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `websocket-gateway.js` | `/ws/notifications` pushes `NOTIFICATION.SYNC` & `NOTIFICATION.CREATED` |
| Module 08 | `CN-10` | Acceptance Testing | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `CN-01`–`CN-09` | End-to-end WS, skips, XSS sanitize, withdrawal sync verified |

---

## 11. Module 09 — Teaching Resources (`TR-01`–`TR-10`)

| Module | Feature ID | Feature Name | Documentation Status | Implementation Status | Test Status | Dependencies | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Module 09 | `TR-01` | Resource Listing | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `006`, Mod 04 | Accessible school/shared catalog & private library |
| Module 09 | `TR-02` | Resource Search | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TR-01` | Requires `approval_status = 'APPROVED'` for shared visibility |
| Module 09 | `TR-03` | Resource Details | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TR-01` | Metadata, version history, usage count, signed preview URL |
| Module 09 | `TR-04` | Resource Upload | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | Media Service | Validates verified CLEAN `media_assets` & topic-subject matching |
| Module 09 | `TR-05` | Resource Collections | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `006` | Personal collections CRUD & exact `id` item delete (`404` when absent) |
| Module 09 | `TR-06` | Favorites | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `006` | Bookmarking filtered against archived & unapproved items |
| Module 09 | `TR-07` | Resource Sharing | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TR-04` | Private resources hidden from peers (`403`) until approved |
| Module 09 | `TR-08` | Resource Review | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TR-04` | `submit-for-review`, `/approve` updates `ownership_type = 'TEACHER_SHARED'` & `visibility = 'SCHOOL'` |
| Module 09 | `TR-09` | Lesson Integration | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | Mod 04 | Attaches strictly `PUBLISHED` resource versions to lesson draft blocks |
| Module 09 | `TR-10` | Acceptance Testing | Documented & Synced | `Completed` | Passing (`teaching-studio.test.js`) | `TR-01`–`TR-09` | Visibility boundaries, approval visibility promotion & Studio refs verified |

---

## 12. Module 10 — Teacher Profile & Settings (`PS-01`–`PS-10`)

| Module | Feature ID | Feature Name | Documentation Status | Implementation Status | Test Status | Dependencies | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Module 10 | `PS-01` | Profile Overview | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `010`, Mod 02 | Profile + active/current-year assignment summary + signed avatar URL (`signed.url ?? signed.downloadUrl`) |
| Module 10 | `PS-02` | Personal Information | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `PS-01` | Read-only institutional field privacy matrix enforced |
| Module 10 | `PS-03` | Profile Editing | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `PS-02` | HTML sanitization (rejects pure tags) + optimistic lock `version` (`409` w/ `details.currentVersion`) |
| Module 10 | `PS-04` | Profile Image | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | Media Service | Upload ticket, completion & signed read/delete |
| Module 10 | `PS-05` | Preferences *(+ `TD-08`)* | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `010`, Mod 01 | `user_preferences` CRUD including `"dashboard.widgets"` consumed by Dashboard |
| Module 10 | `PS-06` | Notification Settings | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | Mod 08 | Delegates preference persistence to `notifications` module |
| Module 10 | `PS-07` | Account Settings | Documented & Synced | `Completed` | Passing (`auth-media-storage.test.js`) | `auth_sessions` | Active session inventory & security summary |
| Module 10 | `PS-08` | Security Settings | Documented & Synced | `Completed` | Passing (`auth-media-storage.test.js`) | Mod 00 | Rate-limited password change, `token_version` bump & session revocation |
| Module 10 | `PS-09` | Profile History | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `PS-03` | Writes `teacher_profile_audit` logs on profile/avatar/password updates |
| Module 10 | `PS-10` | Acceptance Testing | Documented & Synced | `Completed` | Passing (`communication-notifications-profile.test.js`) | `PS-01`–`PS-09` | Concurrency conflict, XSS strip, avatar & Dashboard integration verified |
