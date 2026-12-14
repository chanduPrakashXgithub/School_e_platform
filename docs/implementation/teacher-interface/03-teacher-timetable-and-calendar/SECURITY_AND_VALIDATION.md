# Module 03 — Teacher Timetable & Calendar: Security, Validation & Timezone Rules

- **Strict Authentication & Tenancy**: Reuses `authenticate`, `tenantContext`, `authorizeRole("TEACHER")`. All SQL queries bind `school_id = req.context.schoolId`.
- **Teacher Scoping**:
  - Teachers see slots where they are the regular `teacher_id` OR actively assigned as `substitute_teacher_id` for that exception date — never other teachers' schedules in the same school.
  - Section-targeted calendar events require an active `teacher_assignments` link to that `section_id`.
- **Input Validation**:
  - Date bounds capped (max 31–42 days) to prevent unbounded calendar expansion DoS.
  - Strict calendar-date validation (`YYYY-MM-DD`, rejecting `2026-02-30`).
- **Institutional Timezone Integrity**: Day boundaries derive from `schools.timezone`, never client OS clocks (`DOQ-007`).
- **Read-Only Ownership**: Teachers cannot directly edit `timetable_entries` or `calendar_events` (requires School Admin / owner workflow per `DOQ-015`).
