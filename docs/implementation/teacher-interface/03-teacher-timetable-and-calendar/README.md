# Module 03 — Teacher Timetable & Calendar

> **Module Code**: `03-teacher-timetable-and-calendar` (`TC-01`–`TC-10`)  
> **Implementation Status**: `Not Started`  
> **Design Baseline**: [`Teacher_Timetable_and_Calendar_Complete_Design_Document_v1.0.docx`](../../../../Teacher_Timetable_and_Calendar_Complete_Design_Document_v1.0.docx) & [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx)

---

## 1. Module Overview (Section A)

Teacher Timetable & Calendar provides teachers with an authoritative, timezone-accurate view of recurring weekly classes, date-specific schedule exceptions (cancellations, substitutions, room moves), institutional calendar events (holidays, exams, school events), overlaid scheduled Studio lessons (`lesson_schedules`), and live classroom delivery status.

### Strict Architectural Mandate: Authoritative Scheduling vs. Overlays
1. **Timetable Owner**: School weekly recurring schedules + exceptions + calendar events own **when and where a class meets**. Teacher Interface must **not** create duplicate timetable masters (`Teacher_Interface_implementation_plan.docx`).
2. **Scheduled Lesson Overlay**: Teaching Studio's `lesson_schedules` attaches an immutable `lesson_version_id` to a slot (`TC-07`); Timetable reads it as an overlay rather than cloning lesson content.
3. **Actual Delivery Overlay**: Live Classroom (`Module 05`) records what actually started/ended (`TC-08`); a scheduled timetable slot and a `classroom_sessions` record remain cleanly distinct concepts!

---

## 2. Existing Repository Analysis (Section B)

| Component / Dependency | Verified Current State | Gap / Prerequisite |
| :--- | :--- | :--- |
| Timetable Tables | **0 timetable/calendar tables exist** in live MySQL (`001_core_foundation.sql`) | Requires Migration creating `timetable_entries`, `timetable_exceptions`, `calendar_events` (+ period/bell slots if needed) |
| School Timezone | **`schools` lacks `timezone` column** (`DOQ-007`) | Mandatory prerequisite so day/week/month boundaries match institutional local time |
| Subject Context | **`teacher_assignments` lacks `subject_id`** (`DOQ-008`) | Depends on `teacher_subject_assignments` (`Module 02`) |
| Dashboard Integration | `timetable.adapter.js` (`Module 01`) is **stubbed as `"UNAVAILABLE"`** | Completing `TC-01`–`TC-05` unblocks Module `01` `TD-02` & `TD-03` |
| Admin Write APIs | **Missing** (`DOQ-015`) | Decide institutional admin endpoints vs seed fixtures for timetable setup |

---

## 3. Navigation Within Module 03 Documentation

| File | Coverage |
| :--- | :--- |
| [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) | Occurrence expansion pipeline, school-TZ conversion, overlay merging, Module `01` adapter integration |
| [`FEATURES.md`](./FEATURES.md) | Complete breakdown of `TC-01` through `TC-10` |
| [`API_SPECIFICATION.md`](./API_SPECIFICATION.md) | Planned endpoints reconciling Design Doc & Implementation Plan routes |
| [`DATABASE_AND_DATA_SOURCES.md`](./DATABASE_AND_DATA_SOURCES.md) | Logical model (`timetable_entries`, `timetable_exceptions`, `calendar_events`), `schools.timezone`, anti-duplication |
| [`SECURITY_AND_VALIDATION.md`](./SECURITY_AND_VALIDATION.md) | School-only tenant isolation, strict teacher/section visibility, read-only boundary, `DOQ-015` |
| [`TESTING_AND_ACCEPTANCE.md`](./TESTING_AND_ACCEPTANCE.md) | Timezone midnight boundaries, exception overrides, overlays, cross-tenant checks |
| [`TASK_BREAKDOWN.md`](./TASK_BREAKDOWN.md) | Sequential tasks linking timezone, schema, day/week/month reads, overlays, and `timetable.adapter.js` |
| [`DEVELOPMENT_STATUS.md`](./DEVELOPMENT_STATUS.md) | Feature-level `Not Started` status & blocking prerequisites |
