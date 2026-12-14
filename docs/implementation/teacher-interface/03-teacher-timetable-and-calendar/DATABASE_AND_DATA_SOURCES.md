# Module 03 — Teacher Timetable & Calendar: Database & Data Sources

> **Live Schema Status**: **0 timetable/calendar tables exist in MySQL today.** Must inspect/create migration after resolving `schools.timezone` (`DOQ-007`) and Admin ownership (`DOQ-015`).

---

## 1. Existing Tables Reused (`001` & Planned `002`)

- `schools` *(requires `timezone VARCHAR(64)` column addition `DOQ-007`)*
- `academic_years` (start/end bounds, `is_current`)
- `classes`, `sections`, `subjects`, `users`, `teacher_assignments` (`001`)
- `teacher_subject_assignments` *(planned `002` — resolves subject taught per section)*

---

## 2. Planned Scheduling & Calendar Domain Tables (`Not Migrated`)

Per [`BACKEND_DEVELOPMENT_MASTER_PLAN.md`](../../../../backend/docs/BACKEND_DEVELOPMENT_MASTER_PLAN.md) Sec 4 & Module `03` Design Doc logical model:

1. **`timetable_entries`** *(Weekly Recurring Slots — Owned by Institutional Scheduling / Module 03)*:
   - Associates `(school_id, academic_year_id, section_id, subject_id, teacher_id, day_of_week, period_number/start_time/end_time, room_name, effective_from, effective_to, is_active)` with composite tenant FKs.
2. **`timetable_exceptions`** *(Date-Specific Overrides)*:
   - References `timetable_entry_id` + `school_id`, target `exception_date`, `exception_type` (`CANCELLED` | `RESCHEDULED` | `SUBSTITUTED` | `ROOM_CHANGED`), optional `substitute_teacher_id`, revised start/end times/room, and `reason`.
3. **`calendar_events`** *(School Institutional Calendar)*:
   - `school_id`, `academic_year_id`, `title`, `event_type` (`HOLIDAY` | `EXAM` | `EVENT` | `CLOSURE`), `start_date`/`end_date` (or datetime UTC), `scope` (`SCHOOL_WIDE` | `CLASS` | `SECTION` | `TEACHER`), optional `section_id`/`class_id`, `visibility` / published flag.

---

## 3. Authoritative Overlays (Read-Only From Other Modules)

- **Module 04 (`lesson_schedules`)**: Read to attach `lessonId`, `lessonVersionId`, and preparation badge to matching section/date/subject slots (`TC-07`). Never duplicate inside timetable tables.
- **Module 05 (`classroom_sessions`)**: Read to attach `liveSessionId` and `sessionStatus` onto today's occurrences (`TC-08`).
