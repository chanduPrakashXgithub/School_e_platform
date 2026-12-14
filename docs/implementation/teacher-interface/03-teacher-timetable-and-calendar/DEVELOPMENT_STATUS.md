# Module 03 — Teacher Timetable & Calendar: Development Status

> **Overall Module Status**: `Completed` (`TC-01`–`TC-10` implemented & verified).  
> **Database Migration**: [`005_timetable_and_calendar.sql`](../../../../backend/src/database/migrations/005_timetable_and_calendar.sql) (`timetable_entries`, `timetable_exceptions`, `calendar_events`).

| Feature ID | Feature | Doc Status | Impl Status | Test Status | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-01` | Daily Timetable | Documented & Synced | `Completed` | Verified (`timetable-calendar.test.js`) | `GET /api/v1/teacher/timetable/day` & Dashboard `timetable.adapter.js` |
| `TC-02` | Weekly Timetable | Documented & Synced | `Completed` | Verified (`timetable-calendar.test.js`) | `GET /api/v1/teacher/timetable/week` |
| `TC-03` | Monthly Calendar | Documented & Synced | `Completed` | Verified (`timetable-calendar.test.js`) | `GET /api/v1/teacher/timetable/month` & `/calendar` |
| `TC-04` | Class Schedule Details | Documented & Synced | `Completed` | Verified (`timetable-calendar.test.js`) | `GET /api/v1/teacher/timetable/occurrences/:occurrenceId` |
| `TC-05` | Schedule Exceptions | Documented & Synced | `Completed` | Verified (`timetable-calendar.test.js`) | Holiday suspension takes precedence over `ROOM_CHANGED`/`RESCHEDULED` |
| `TC-06` | Academic Calendar | Documented & Synced | `Completed` | Verified (`timetable-calendar.test.js`) | Scope-enforced (`SCHOOL_WIDE`, `CLASS`, `SECTION`, `TEACHER`) |
| `TC-07` | Lesson Schedule Integration | Documented & Synced | `Completed` | Verified (`teaching-studio.test.js`) | Studio schedule overlays & conflict detection |
| `TC-08` | Live Session Integration | Documented & Synced | `Completed` | Verified (`live-classroom.test.js`) | Classroom overlay matching (`CANCELLED` excluded) |
| `TC-09` | Calendar Filters | Documented & Synced | `Completed` | Verified (`timetable-calendar.test.js`) | `GET /api/v1/teacher/timetable/filters` (`ONLY_FULL_GROUP_BY` fixed) |
| `TC-10` | Acceptance Testing | Documented & Synced | `Completed` | Verified (`timetable-calendar.test.js`) | All unit/HTTP/DB & Dashboard schedule integration tests pass |
