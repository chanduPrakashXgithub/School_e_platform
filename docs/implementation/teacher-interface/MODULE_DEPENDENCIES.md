# Module Dependency Map & Sequencing Architecture

> **Reference**: [`Teacher_Interface_implementation_plan.docx`](../../../Teacher_Interface_implementation_plan.docx), [`BACKEND_DEVELOPMENT_MASTER_PLAN.md`](../../../backend/docs/BACKEND_DEVELOPMENT_MASTER_PLAN.md), [`School_Learning_Platform_Project_Brief_and_Teacher_Interface_HLD_v1.0.docx`](../../../School_Learning_Platform_Project_Brief_and_Teacher_Interface_HLD_v1.0.docx)

---

## 1. Visual Dependency Graph (Roadmap Order)

```mermaid
flowchart TD
    M00["00 Shared Backend Foundation (Live)"]
    M01["01 Teacher Dashboard (Phase 1 Shell Live)"]
    M02["02 My Classes and Students"]
    M03["03 Teacher Timetable and Calendar"]
    M04["04 Teaching Studio"]
    M05["05 Live Classroom"]
    M06["06 Assessment Management"]
    M07["07 Performance and Learning Analytics"]
    M08["08 Communication and Notifications"]
    M09["09 Teaching Resources"]
    M10["10 Teacher Profile and Settings"]

    EXT_CURR["Shared Curriculum / ACMS (External Prerequisite)"]
    EXT_ATT["Official Attendance Owner (External Prerequisite)"]
    EXT_MEDIA["Private Object Storage S3/GCS (Shared Infra)"]
    EXT_WS["WebSocket Gateway (Shared Infra)"]
    EXT_NOTIF["Shared Notification Delivery Core"]

    M00 --> M01
    M00 --> M02
    M00 --> M03
    M00 --> M04
    M00 --> M06
    M00 --> M08
    M00 --> M10

    M02 --> M03
    M02 --> M05
    M02 --> M06
    M02 --> M07
    M02 --> M08

    EXT_CURR -.-> M04
    EXT_CURR -.-> M06
    EXT_CURR -.-> M07
    EXT_CURR -.-> M09

    EXT_MEDIA -.-> M04
    EXT_MEDIA -.-> M09
    EXT_MEDIA -.-> M10

    M04 --> M05
    M04 --> M09
    M03 -.-> M04
    M03 -.-> M05
    M04 --> M03

    M04 -.-> M01
    M03 -.-> M01
    M05 -.-> M01
    M06 -.-> M01
    EXT_NOTIF -.-> M01

    EXT_WS --> M05
    EXT_WS -.-> M08

    M06 --> M05
    M05 --> M07
    M06 --> M07
    EXT_ATT -.-> M07
    M05 -.-> EXT_ATT

    EXT_NOTIF --> M08
    M08 -.-> M10
```

> **Legend**: Solid arrows (`-->`) denote **mandatory structural/runtime dependencies**; dashed arrows (`-.->`) denote **optional or progressive integration dependencies** where fallback degradation is designed.

---

## 2. Dependency Classification Matrix

| Module | Mandatory Build Dependencies | Optional / Progressive Integrations | Shared / External Platform Dependencies | Runtime Impact Before Upstream Ready |
| :--- | :--- | :--- | :--- | :--- |
| **00 Shared Foundation** | MySQL 8.4, Node.js, `.env` | — | Core schema (`schools`, `academic_years`, `classes`, `sections`, `subjects`, `users`, `teacher_assignments`) | Implemented & passing (18 foundation tests + `db:check` + `test:tenant`). |
| **01 Teacher Dashboard** | `00` Foundation | `03` Timetable, `04` Studio, `05` Live Classroom, `06` Assessments, `08`/Notification Core, `10` Preferences (`TD-08`) | `schools.timezone` (**Applied** in `002_schools_timezone.sql`) | **Core Complete & Verified (`81/81` tests)** (`BUG-TD-01`–`08` fixed; `/summary`, `quickActions`, `classroom.adapter`, `preferences.adapter` live): currently serves live `teacher`, `schoolTimezone`, `academicYear`, `assignedSections`, and degrades upstream widgets cleanly (`UNAVAILABLE` / `DEFERRED`). |
| **02 My Classes & Students** | `00` Foundation | `03`, `06`, `07`, Official Attendance (links/counts only) | `003_students_and_enrollments.sql` *(shifted from `002` after `002_schools_timezone.sql`)* (`student_profiles`, `student_enrollments`, `teacher_subject_assignments`) | Zero blocker to build immediately next; student rosters start empty until pilot students are seeded (`users.role = 'STUDENT'` count is `0`). |
| **03 Timetable & Calendar** | `00`, `02` (`teacher_subject_assignments` / section context) | `04` Studio (`lesson_schedules` overlay), `05` Live (`sessionStatus`) | Institutional Bell/Timetable & School Calendar data (`timetable_entries`, `timetable_exceptions`, `calendar_events`), `schools.timezone` | Can run with weekly timetable + exceptions first and overlay Studio lessons (`TC-07`) and Live status (`TC-08`) later. |
| **04 Teaching Studio** | `00` Foundation | `02` (section assignments), `03` (slot validation for `TS-12`), `09` Resources (`TR-09`) | Curriculum (`units/chapters/topics/objectives`), Private Object Storage (`media_assets` for `TS-07`), `content_items` | Lesson CRUD, stages, blocks, presentations, immutable versioning (`TS-01`–`11`) can work first; `TS-06` Library, `TS-07` Media, and `TS-12` Slot conflict wait for shared tables/infra. |
| **05 Live Classroom** | `00`, `02` (enrolled students), `04` (`lesson_versions`), WebSocket Gateway | `06` Assessment launch, `03` scheduled slot linkage | `classroom_*` tables + WS Gateway; emits signals to External Official Attendance | Hard runtime dependency on published `lesson_versions` from Module `04` and student rosters from Module `02`. |
| **06 Assessment Management** | `00`, `02` (student enrollments & teacher subject scope) | `04` (lesson context), `05` (in-session assessment launch) | Shared Question Bank / Curriculum Topics (if centralized bank used) | Authoring, versioning, publishing, assignment, submissions, auto/manual grading, result release are self-contained inside Module `06` once enrollments exist. |
| **07 Performance & Analytics** | `00`, `02` (rosters/assignments), `06` (formal grades/results) | `04` (topic metadata), `05` (poll telemetry) | Official Attendance Owner (`TA-07`), Curriculum Concept/Topic graph (`TA-04`) | Explicitly designed with data sufficiency states (`INSUFFICIENT_DATA`, `NOT_ASSESSED`, `PARTIAL`, `UNAVAILABLE`) so missing Attendance or Polls degrades gracefully without fabricated scores. |
| **08 Communication & Notifications** | `00`, `02` (authorized sections/students) | `05`/`06` triggers, `10` (`notification_preferences`), WebSocket (`CN-09`) | Shared Notification Delivery Core (`notifications`, `announcements` admin source) | Notification inbox & direct/section teacher messaging do **not** duplicate Live Classroom `classroom_questions`/`classroom_chat_messages`. |
| **09 Teaching Resources** | `00`, `04` (`content_items`, `content_item_versions`, `media_assets`, `lesson_block_resource_refs`) | Curriculum tree, Content Review Admin (`TR-08`) | Private Object Storage (`TR-04`) | Reuses Module 04's content/media tables (`DO NOT duplicate` a second resource master); adds teacher collections/favorites/review tables. |
| **10 Teacher Profile & Settings** | `00` (Users & Auth) | `08` (`CN-04` Notification Preferences sync), Private Object Storage (`PS-04` avatar), Dashboard (`TD-08` widgets) | `auth` password change / token revocation (`PS-07`/`PS-08`) | Profile view & preferences (`user_preferences`, `teacher_profiles`) can be built at any point once shared auth extensions & media upload are approved. |

---

## 3. Recommended Development Sequence vs Planning Independence

Following [`Teacher_Interface_implementation_plan.docx`](../../../Teacher_Interface_implementation_plan.docx):

1. **Completed Foundation**: `Module 00` (`F0.1`–`F0.14`) is live and verified (including `002_schools_timezone.sql` and `pool.js` `dateStrings: ["DATE"]`).
2. **Completed Core (`Module 01` Remediation)**: All verified Module 01 defects (`BUG-TD-01`–`BUG-TD-08`) are fixed and verified (`81/81` passing tests); remaining `"UNAVAILABLE"` adapters cleanly await Modules `03`/`04`/`05`/`06`/`08` and `TD-08` schema awaits Module `10`.
3. **Next Feature Module (`Module 02`)**: Build `My Classes & Students` (`003_students_and_enrollments.sql` — shifted from `002` — + `MC-01`–`MC-10`) because **every downstream module (`03`, `05`, `06`, `07`, `08`) requires real enrolled students and teacher-subject scoping**.
4. **Scheduling & Authoring (`Module 03` -> `Module 04`)**: Build `Teacher Timetable & Calendar` (`03`) and wire `timetable.adapter.js` into Dashboard; then build `Teaching Studio` (`04`) (sharing `content_items`/`media_assets` groundwork for `09`) and wire `studio.adapter.js`.
5. **Delivery & Evaluation (`Module 05` -> `Module 06`)**: Build `Live Classroom` (`05`, introducing WebSockets after resolving v1/v2 spec `DOQ-002`) and `Assessment Management` (`06`), wiring `assessment.adapter.js` and `completedClasses`.
6. **Intelligence, Comms, Resources & Settings (`Module 07` -> `08` -> `09` -> `10`)**: Wire `notification.adapter.js` with Notification Core / Module `08`, build Evidence-Based Analytics (`07`), Teaching Resources collections/discovery (`09`), and Profile/Settings + deferred `TD-08` (`10`).

**Planning Rule**: Every module `02`–`10` has full implementation documentation ready in this tree right now, even though upstream dependencies are not yet coded, so no module team lacks an architectural contract.
