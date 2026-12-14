# Module 07 — Teaching Performance & Learning Analytics: Sequential Task Breakdown

> Provisional files under `src/modules/teacher-analytics/` *(verify in Task B)*.

| Task ID | Feature(s) | Description | Dependencies | Provisional Files | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `T07-01` | Design Gate | Confirm thresholds & direct SQL vs optional `analytics_*` tables; map Assessment/Live/Attendance interfaces | Mod `02`, `05`, `06` | Design review sign-off | Metric formulas locked |
| `T07-02` | `TA-01`, `TA-02`, `TA-05` | Implement Overview, Class/Section performance & Formal Assessment distribution queries (`metric-definitions`, `data-status`) | `T07-01`, Mod `06` | `src/modules/teacher-analytics/*` | Assessment average/completion & sufficiency tests |
| `T07-03` | `TA-03`, `TA-04`, `TA-06` | Implement Student Progress, Topic Performance heatmaps, Review Queue & Teaching Completion tracking | `T07-02` (+ Curriculum `DOQ-011`) | `src/modules/teacher-analytics/*` | Topic classification & student scoping tests |
| `T07-04` | `TA-07`, `TA-08` | Integrate Live Classroom Poll Participation (`Mod 05`) & fault-tolerant Official Attendance adapter (`DOQ-012`) | `T07-03` (+ Mod `05`) | `src/modules/teacher-analytics/adapters/*` | `UNAVAILABLE` degradation + deduplicated poll tests |
| `T07-05` | `TA-09` (+ optional `007` cache) | Implement Longitudinal Trend Analysis; add `analytics_metric_snapshots` migration ONLY if query benchmarks require | `T07-04` | `(optional) migrations/007_*.sql`, `src/modules/teacher-analytics/*` | Historical cohort parity & latency tests |
| `T07-06` | `TA-10` | Full Analytics acceptance & privacy test suite | `T07-05` | `test/teacher-analytics/*.test.js` | Complete suite `0` failures |
