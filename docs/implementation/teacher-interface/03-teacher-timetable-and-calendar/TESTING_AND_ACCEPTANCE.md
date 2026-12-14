# Module 03 — Teacher Timetable & Calendar: Testing & Acceptance Criteria

> **Test Status**: Not Implemented (`0` Module 03 tests exist).

## Planned Verification Scenarios
1. **Timezone Boundary Tests (`TC-10`)**: Verify UTC 20:00+ transitions render on the correct school-local date when `schools.timezone` differs from server TZ (`DOQ-007`).
2. **Exception Precedence**: Verify `CANCELLED`, `RESCHEDULED`, room updates, and `SUBSTITUTED` exceptions accurately suppress/replace weekly recurring entries and keep historical integrity for unchanged weeks.
3. **Calendar Overlays**: Holidays & full-school closures accurately mark or suspend daily occurrences.
4. **Resilience Before Modules 04/05**: Verify `/day` & `/week` work cleanly returning `"UNAVAILABLE"` / `null` overlays before Studio & Live Classroom exist, then integrate overlays cleanly once available.
5. **Security**: Confirm Teacher A cannot inspect Teacher B's periods or cross-school events (`403`/`404`).

## Acceptance Checklist
- [ ] `schools.timezone` migration applied and seeded (`DOQ-007`).
- [ ] `timetable_entries`, `timetable_exceptions`, `calendar_events` deployed with composite `(school_id, ...)` FKs.
- [ ] Day/week/month/exceptions/calendar endpoints pass Zod, RBAC, and tenant isolation checks.
- [ ] Module `01` `timetable.adapter.js` (`TD-WIRE-01`) wired and verified returning real `todayClasses` & `upcomingClasses`.
