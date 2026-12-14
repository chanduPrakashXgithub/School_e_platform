# Module 07 — Teaching Performance & Learning Analytics: Testing & Acceptance Criteria

> **Test Status**: Not Implemented (`0` Analytics tests exist). Master Spec defines `TPLA-AT-01`–`TPLA-AT-25`.

## Key Verification Scenarios (`TA-10`)
1. **Metric Arithmetic Accuracy**: Verify `Assessment average` (`void` attempts excluded), `Completion rate`, and `Topic performance` match exact weighted attempt-pinned sums from Module `06`.
2. **Sufficiency State Classification**: Verify `NOT_ASSESSED` when zero attempts exist, `INSUFFICIENT_DATA` below evidence threshold, `Demonstrated` vs `Needs review` above/below threshold, and `UNAVAILABLE` for absent Attendance (`DOQ-012`).
3. **Deduplicated Participation (`TA-08`)**: Reconnecting students or repeated poll events do not inflate poll participation above `100%`.
4. **Historical Enrollment & Regrade Sync**: Regrading an attempt updates analytics deterministically; transferring a student later does not distort previous section averages.
5. **Authorization**: Confirm unassigned section/student drilldowns fail cleanly (`403`/`404`).

## Acceptance Checklist
- [ ] All 7 metric definitions and 5 sufficiency states return documented `sampleSize` and `dataStatus`.
- [ ] Zero duplicate grade/attendance tables created.
- [ ] Direct read queries benchmarked under pagination without full-cohort memory bloat.
