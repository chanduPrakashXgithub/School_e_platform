# Module 03 — Teacher Timetable & Calendar: Implementation Plan

---

## 1. Execution Flow: Recurring Pattern + Exception Expansion (Section D & M)

Timetables follow a classic **Recurrence + Exception + Overlay** architecture rather than materializing every school day for the entire academic year in advance:

```text
GET /api/v1/teacher/timetable/week?fromDate=2026-12-07
   │
   ▼
[authenticate -> tenantContext -> authorizeRole("TEACHER") -> validate]
   │
   ▼
[timetable.service.js]
   ├── 1. Resolve school.timezone & current academic_year (from Module 00)
   ├── 2. Expand date range [from, to] in school IANA timezone (DST & midnight safe)
   ├── 3. Query weekly recurring patterns (timetable_entries) within teacher_assignments / substitute scope
   ├── 4. Query date overrides (timetable_exceptions) -> cancel / reschedule / substitute slots
   ├── 5. Query institutional events (calendar_events) -> mark HOLIDAYS / EXAMS / EVENTS
   ├── 6. Optional Fault-Tolerant Overlay Calls:
   │       ├── Studio Adapter (Module 04 lesson_schedules)  [UNAVAILABLE if Mod 04 not built]
   │       └── Classroom Adapter (Module 05 sessions)      [UNAVAILABLE if Mod 05 not built]
   └── 7. Merge chronologically by school-local date & startTime ─▶ ApiResponse.success
```

### Key Technical Concepts (`Section M`)
1. **Why Separate Weekly Patterns from Date Exceptions?**: Storing recurring Monday 09:00 Math in `timetable_entries` avoids creating thousands of rows per term, while `timetable_exceptions` overrides single occurrences cleanly (e.g., cancelled on holiday, room changed on Tuesday, substituted to Teacher B for 1 day).
2. **Institutional Timezone Governance (`DOQ-007`)**: Every period start/end is evaluated in `schools.timezone`, NOT UTC server time and NOT the teacher's personal UI display timezone. If a school in `America/New_York` has a 20:00 class or midnight rollover check, UTC would place it on the wrong school calendar date.
3. **Resilient Future Overlays**: Lesson preparation badges (`TC-07`) and live session badges (`TC-08`) MUST use the same fault-tolerant adapter pattern established in Module `01` so Module `03` works standalone before Modules `04` and `05` exist.

---

## 2. Upstream Integration Back Into Module 01 (`TD-WIRE-01`)

Once `TC-01`–`TC-05` complete and pass acceptance tests, expose clean in-process service methods consumed by `backend/src/modules/teacher-dashboard/adapters/timetable.adapter.js` (`getDailySchedule`, `getUpcomingSchedule`, `getTodayMetrics`), eliminating Module `01`'s timetable `"UNAVAILABLE"` stubs without cross-module raw table coupling (`ADR-001`).
