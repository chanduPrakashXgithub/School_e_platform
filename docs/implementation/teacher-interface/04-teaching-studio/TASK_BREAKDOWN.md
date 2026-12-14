# Module 04 — Teaching Studio: Sequential Task Breakdown

> Provisional files under `src/modules/teaching-studio/` and shared `src/core/storage/` *(verify in Task B)*.

| Task ID | Feature(s) | Description | Dependencies | Provisional Files | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `T04-01` | Gate (`DOQ-005,006,011,013,016`) | Confirm ID format (`BIGINT` vs `public_id`), Curriculum root (`DOQ-011`), Storage port (`DOQ-013`) | Mod `02` (`MC-09`) | Migrations for curriculum + schema prep | Design & DDL checklist signed off |
| `T04-02` | Schema (`17` tables) | Create sequential Studio & shared `content_items`/`media_assets` migrations + test seed | `T04-01` | `src/database/migrations/004_teaching_studio.sql` | `npm run migrate`, composite FK constraints tested |
| `T04-03` | `TS-01`, `TS-02`, `TS-03` | Implement Lesson CRUD, metadata, context/curriculum lookup, edit locks & whole-draft load/save | `T04-02` | `src/modules/teaching-studio/*` | Lock contention & transaction tests |
| `T04-04` | `TS-04`, `TS-05`, `TS-08` | Implement Stages, Content Blocks, Presentations, Slides, Elements, Animations & Activities APIs | `T04-03` | `src/modules/teaching-studio/*` | Reordering, Zod polymorphic payload & save tests |
| `T04-05` | `TS-06`, `TS-07` | Implement Content Library (`content_items`) insertion refs & Private Media Upload port (`StorageService`) | `T04-04`, `T00-EXT-04` | `src/core/storage/*`, `src/modules/teaching-studio/*` | Signed URL & MIME rejection tests |
| `T04-06` | `TS-09`, `TS-10`, `TS-11`, `TS-13` | Implement Preview sanitization, Version history/restore/compare, Publish validation & Lesson reuse cloning | `T04-05` | `src/modules/teaching-studio/*` | Immutability, idempotent publish & restore tests |
| `T04-07` | `TS-12` & Adapters | Implement Lesson Scheduling (`lesson_schedules`), conflict checks, wire `studio.adapter.js` (`Mod 01`) & `TC-07` overlay (`Mod 03`) | `T04-06` | `src/modules/teacher-dashboard/adapters/studio.adapter.js` | Dashboard `draftLessons` & Timetable overlay live |
| `T04-08` | `TS-14` | Full end-to-end Teaching Studio acceptance & regression suite | `T04-07` | `test/teaching-studio/*.test.js` | Complete suite `0` failures |
