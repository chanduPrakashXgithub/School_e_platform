# Module 03 — Teacher Timetable & Calendar: Detailed Feature Breakdown (`TC-01`–`TC-10`)

> **ID Authority**: [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx) (`TC-01`–`TC-10`).  
> **All 10 Features Status**: `Not Started`

---

### `TC-01` — Daily Timetable
- **Description**: Retrieve a chronological day agenda for a target school-local date (`date`, defaulting to school today), merging recurring slots, exceptions, and holidays. Also powers Module `01` `timetable.adapter.getDailySchedule`.
- **API**: `GET /api/v1/teacher/timetable/day` (and `/teacher/timetable?view=day`).
- **Dependencies**: `Module 00`, `Module 02` (`MC-09`), `schools.timezone` (`DOQ-007`).
- **Edge Cases**: Holidays suspending regular classes vs special exam duty; empty weekend; substitute assignment active only on target date.

### `TC-02` — Weekly Timetable
- **Description**: Retrieve a structured 7-day weekly timetable grid covering `[from, to]` (or Monday–Sunday / configured week start for `date`).
- **API**: `GET /api/v1/teacher/timetable/week` (and `/teacher/timetable?view=week`).
- **Edge Cases**: Month/year boundary crossing (e.g. `2026-12-28`–`2027-01-03`), bounded range limit rejecting >31-day week abuse.

### `TC-03` — Monthly Calendar
- **Description**: Retrieve monthly calendar summary & event feed for `month`/`year` (`YYYY-MM`), combining teaching occurrence density markers and institutional calendar events.
- **API**: `GET /api/v1/teacher/calendar` or `GET /api/v1/teacher/timetable/month`.
- **Edge Cases**: Leap-year February (`29` days), bounded single-month date window preventing heavy full-year expansion.

### `TC-04` — Class Schedule Details
- **Description**: Retrieve rich detail for a single occurrence (`period`, time window, `class`, `section`, `subject`, `room`, exception reason, linked lesson summary if present).
- **API**: `GET /api/v1/teacher/timetable/occurrences/:occurrenceId`.
- **Authorization**: Verify occurrence belongs to `req.context.schoolId` and active/substituting `teacher_id` (else `403`/`404`).

### `TC-05` — Schedule Exceptions
- **Description**: Query cancelled, rescheduled, room-modified, or substitute-assigned timetable exceptions affecting the authenticated teacher across a date range.
- **API**: `GET /api/v1/teacher/timetable/exceptions` (plus optional Design Doc P1 `/substitutions` & `POST /change-requests` pending workflow decision).

### `TC-06` — Academic Calendar
- **Description**: Retrieve school-wide and section-scoped holidays, examination blocks, vacations, and institutional events, plus detail retrieval (`:eventId`).
- **API**: `GET /api/v1/teacher/calendar` & `GET /api/v1/teacher/calendar/events/:eventId` (or `/timetable/events/:eventId`).
- **Authorization**: Reject unpublished/admin-private internal calendar events (`404`); expose `SCHOOL_WIDE`, `TEACHER`, or assigned `SECTION` scope events.

### `TC-07` — Lesson Schedule Integration
- **Description**: Overlay Teaching Studio's `lesson_schedules` onto daily/weekly timetable occurrences (showing scheduled lesson title, `lessonVersionId`, readiness/published state) without creating a duplicate schedule table.
- **Dependencies**: Optional `Module 04` (`UNAVAILABLE` / `null` fallback prior to Module `04`).

### `TC-08` — Live Session Integration
- **Description**: Overlay Live Classroom's `classroom_sessions` state (`CREATED`/`WAITING`/`LIVE`/`COMPLETED`) onto today's/recent occurrences cleanly separating scheduled class vs live delivery.
- **Dependencies**: Optional `Module 05` (`null` fallback prior to Module `05`).

### `TC-09` — Calendar Filters
- **Description**: Filter daily, weekly, and monthly views by `subjectId`, `classId`, `sectionId`, `academicYearId`, and `eventType` (plus Design Doc `/filters` metadata option).

### `TC-10` — Acceptance Testing
- **Description**: Automated suite verifying IANA timezone boundaries, exception precedence over recurring slots, holiday overrides, schedule conflict detection inputs, and tenant isolation.
