# Module 03 — Teacher Timetable & Calendar: API Specification (Planned)

> **Status**: **All endpoints PLANNED (`Not Started`)**. Must reconcile routes between `Teacher_Interface_implementation_plan.docx` and `Teacher_Timetable_and_Calendar_Complete_Design_Document_v1.0.docx` in Task B/C.

---

## 1. Planned Endpoint Inventory

| Method & Endpoint | Source Baseline | Related Feature(s) | Purpose & Notes |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/teacher/timetable` | Design Doc (P0 aggregate) | `TC-01`–`TC-03`, `TC-09` | Unified view switcher (`view=day\|week\|month`, `from`/`to` or `date`) |
| `GET /api/v1/teacher/timetable/day` | Implementation Plan & Design Doc | `TC-01`, `TC-07`, `TC-08` | Single school-local day agenda (`?date=YYYY-MM-DD`, filters) |
| `GET /api/v1/teacher/timetable/week` | Implementation Plan & Design Doc | `TC-02`, `TC-07`, `TC-09` | Weekly timetable grid (`?fromDate=YYYY-MM-DD`, filters) |
| `GET /api/v1/teacher/timetable/month` or `GET /api/v1/teacher/calendar` | Design Doc vs Impl Plan | `TC-03`, `TC-06`, `TC-09` | Monthly grid + school calendar events (`?month=YYYY-MM`) — standardize route aliasing during `TC-03` |
| `GET /api/v1/teacher/timetable/occurrences/:occurrenceId` | Design Doc | `TC-04` | Single scheduled class occurrence detail (`occurrenceId` format subject to `DOQ-005`) |
| `GET /api/v1/teacher/calendar/events/:eventId` *(or `/timetable/events/:eventId`)* | Impl Plan vs Design Doc | `TC-06` | Institutional event details (holiday, exam, school notice) |
| `GET /api/v1/teacher/timetable/exceptions` | Implementation Plan | `TC-05` | Teacher's cancellations, reschedules, substitutions over date window |
| `GET /api/v1/teacher/timetable/filters` | Design Doc (P1) | `TC-09` | Authorized classes, sections, subjects, event types dropdown data |
| `GET /api/v1/teacher/timetable/substitutions` / `POST /change-requests` | Design Doc (P1 / conditional) | `TC-05` | Optional teacher schedule change requests (never direct writes to official timetable; requires `DOQ-015`) |

---

## 2. Validation & Error Standards

- **Strict Query Schemas**: Enforce valid calendar dates (`YYYY-MM-DD`), strict bounded ranges (e.g., max `31`–`42` days per query to prevent unbounded date generation loops), valid positive integer IDs (`subjectId`, `classId`, `sectionId`, `academicYearId`).
- **Errors**: `400 VALIDATION_ERROR` (bad date or unbounded range), `401 AUTH_*`, `403 CLIENT_TENANT_OVERRIDE` / `ROLE_ACCESS_DENIED` / `SECTION_ASSIGNMENT_REQUIRED`, `404 NOT_FOUND` (cross-school or unpublished event/occurrence).
