# Module 07 — Teaching Performance & Learning Analytics: Implementation Plan

---

## 1. Evidence-Based Metric Engine (`Section D & M`)

### 1.1 Five Evidence Categories (Never Conflated)
1. **Assessment Evidence** (`Module 06` finalized `assessment_results`, topic-linked question grades) -> Primary proof of conceptual mastery.
2. **Learning Activity Evidence** (interactive studio/practice checkpoints) -> Practice & formative comprehension signals.
3. **Classroom Participation** (`Module 05` `classroom_activity_responses` — deduplicated) -> In-session engagement.
4. **Attendance Evidence** (External Official Attendance owner `DOQ-012`) -> Presence; **never equates attendance to mastery**.
5. **Teaching Context** (`Module 03`/`04` published & scheduled lessons) -> Denominator for content delivery/completion.

### 1.2 Seven Standardized Metric Definitions (`SCHOOL LEARNING PLATFORM.docx` Sec 3.2)
1. **Assessment Average**: `Sum(eligible awarded marks) / Sum(eligible max marks) * 100` (excludes voided attempts; obeys `regrade` updates).
2. **Assessment Completion Rate**: `Eligible submitted attempts / Eligible assigned students * 100` (excludes cancelled assignments).
3. **Topic Performance**: `Topic awarded marks / Topic possible marks * 100` using **explicit topic mappings pinned at attempt time** (never inferred from titles).
4. **Student Topic Status**: Evidence-backed classifications (`Demonstrated`, `Developing`, `Needs review`, `Insufficient evidence`, `Not assessed`) driven by institutional thresholds, never frontend UI guesswork.
5. **Attendance Rate**: Delegated denominator/numerator from Official Attendance (`UNAVAILABLE` when `DOQ-012` is absent).
6. **Participation Rate**: Eligible poll responses / eligible participants (deduplicating reconnect replays).
7. **Learning Progress Trend**: Window-to-window comparison across equivalent topic/assessment dimensions preserving historical enrollment cohorts.

### 1.3 Direct Queries First vs Optional Materialized Snapshots
Per `SCHOOL LEARNING PLATFORM.docx` Sec 8.3: start with **direct parameterized SQL aggregations** over indexed Module `02`/`04`/`05`/`06` tables (`analytics_metric_*` optional). Introduce async `analytics_refresh_jobs` & `analytics_metric_snapshots` ONLY if live cohort joins exceed query latency budgets.

---

## 2. Sufficiency & Degradation Flow (`Data-Status` Aware)
Every endpoint returns `{ value, sampleSize, sufficiencyStatus, sourceAvailability, formulaKey }` where `sufficiencyStatus` distinguishes:
- `AVAILABLE` -> Sufficient evidence evaluated
- `INSUFFICIENT_DATA` -> Evidence below minimum cohort/item threshold
- `NOT_ASSESSED` -> Zero formal evidence recorded yet
- `PARTIAL` -> One source present, peer source missing (e.g., Assessments present, Attendance `UNAVAILABLE`)
- `UNAVAILABLE` / `STALE` -> Upstream module unimplemented or cached snapshot needs refresh
