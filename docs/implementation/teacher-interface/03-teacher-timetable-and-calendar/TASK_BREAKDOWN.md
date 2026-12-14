# Module 03 — Teacher Timetable & Calendar: Sequential Task Breakdown

> Provisional files under `src/modules/teacher-timetable/` *(verify naming in Task B)*.

| Task ID | Features | Description | Dependencies | Provisional Files | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `T03-01` | Prereq (`DOQ-007`, `015`) | Add `schools.timezone` column & date utility; confirm admin/seed schedule model | Mod `02` `teacher_subject_assignments` | `src/database/migrations/003_timetable_and_calendar.sql`, `src/core/utils/date-timezone.js` | Migration + timezone conversion tests |
| `T03-02` | Schema & Seed | Create `timetable_entries`, `timetable_exceptions`, `calendar_events` + pilot schedule seed | `T03-01` | `src/database/migrations/003_*.sql`, `seeds/003_*.sql` | `npm run migrate`, `npm run seed`, FK checks |
| `T03-03` | `TC-01`, `TC-02`, `TC-04` | Implement daily & weekly recurrence + exception resolver & occurrence detail APIs | `T03-02` | `src/modules/teacher-timetable/*` | Exception override & midnight TZ tests |
| `T03-04` | `TC-03`, `TC-05`, `TC-06`, `TC-09` | Implement monthly calendar, exceptions listing, academic calendar events & filters | `T03-03` | `src/modules/teacher-timetable/*` | Month boundary, event scope & filter tests |
| `T03-05` | `TC-07`, `TC-08` & Mod `01` wire | Add fault-tolerant `lesson_schedules` & `classroom_sessions` overlay adapters + wire Module `01` `timetable.adapter.js` (`TD-WIRE-01`) | `T03-04` (+ Mod `04`/`05` when built) | `src/modules/teacher-timetable/adapters/*`, `src/modules/teacher-dashboard/adapters/timetable.adapter.js` | Dashboard `/today` & `/upcoming` live tests |
| `T03-06` | `TC-10` | Complete acceptance test suite | `T03-05` | `test/teacher-timetable/*.test.js` | Full test run `0` failures |
