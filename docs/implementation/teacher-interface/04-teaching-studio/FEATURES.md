# Module 04 — Teaching Studio: Feature Breakdown & Cross-Reference (`TS-01`–`TS-14` / `TS-15`)

> **ID Disambiguation (`DOQ-016`)**: Backend task tracking uses **Implementation Plan IDs (`TS-01`–`TS-14`)**. The table below cross-references each feature to its detailed design sections (`TS-01`–`TS-15`) in [`SCHOOL LEARNING PLATFORM.docx`](../../../../SCHOOL%20LEARNING%20PLATFORM.docx). **All Statuses**: `Not Started`.

---

## 1. Feature Catalog (`TS-01`–`TS-14`)

| Backend Feature ID | Feature Name | Master Spec Cross-Ref | Core Backend Responsibilities & API / DB Focus |
| :--- | :--- | :--- | :--- |
| **`TS-01`** | **Lesson Listing** | `TS-01` (Studio Homepage), `TS-15` (Lesson Details) | Paginated/filtered list of teacher-owned or school-shared lessons (`status`, `subjectId`, `topicId`); powers Module `01` `studio.adapter.js`. |
| **`TS-02`** | **Create Lesson** | `TS-02` (Create Lesson), `TS-03` (Curriculum Selection) | Atomic transaction creating `lessons` + initial `DRAFT` `lesson_versions` + 5 `lesson_stages` + topic/objective links (`lesson_version_topics`, `lesson_objectives`). Requires resolving `DOQ-011` curriculum FK. |
| **`TS-03`** | **Lesson Editing** | `TS-04` (Builder Metadata) | Update draft metadata (`PATCH /draft/metadata`), acquire/heartbeat/release `lesson_edit_locks`, save complete drafts (`PUT /draft`) with optimistic concurrency, archive/reactivate lessons. |
| **`TS-04`** | **Lesson Stages** | `TS-04` (Lesson Builder Stages) | Manage ordered pedagogical stages (`POST`/`PATCH`/`DELETE`/`duplicate`/`PUT stage-order` under `lesson_stages`). |
| **`TS-05`** | **Content Blocks** | `TS-05` (Content Block Editors) & `TS-08`/`TS-09` (Animation/Activity configs) | Typed structured blocks (`lesson_blocks` + animation timeline & interactive activity payload validation/storage). |
| **`TS-06`** | **Content Library** | `TS-06` (Content Library Integration) | Browse/search approved `content_items` + `content_item_versions` and pin exact version references (`lesson_block_resource_refs`) into blocks without copying mutable masters. *(Shared core for Module `09`.)* |
| **`TS-07`** | **Media Management** | Sec 20.6 (`Media`) & Shared Storage | Create pre-signed upload tickets, confirm completion, poll quarantine/processing status, cleanup unused `media_assets` (`lesson_block_media_refs`, `slide_element_media_refs`). Blocked on `DOQ-013`. |
| **`TS-08`** | **Presentation Builder** | `TS-07` (Presentation Editor), `TS-08` (Animation Editor) | Manage `presentations`, `presentation_slides`, `slide_elements`, slide/element ordering, duplication, and structured animations inside presentation blocks. |
| **`TS-09`** | **Lesson Preview** | `TS-11` (Preview) | Render complete `preview` payload supporting **Student Mode** (strips teacher speaker notes/answer keys/unpublished tips) vs **Teacher Mode** without triggering Live Classroom sessions. |
| **`TS-10`** | **Version Management** | `TS-13` (Save & Version History) | List `lesson_versions`, view historical immutable version snapshots, compare versions, and deep-clone an older version into a new editable draft (`POST /versions/:versionId/restore`). |
| **`TS-11`** | **Lesson Publishing** | `TS-12` (Validation), `TS-13` (Publish) | Run readiness checks (`POST /draft/validate`: stages present, required blocks valid, media finalized, objectives mapped) and atomically seal immutable `PUBLISHED` version (`POST /draft/publish` with idempotency). |
| **`TS-12`** | **Lesson Scheduling** | `TS-14` (Lesson Scheduling) | Check teacher assignments & optional timetable conflicts (`POST /scheduling/conflicts/check`); bind exact `lesson_version_id` to `(section_id, date/slot)` in `lesson_schedules`; update/cancel schedules. Also supplies Dashboard `upcoming` & Timetable `TC-07`. |
| **`TS-13`** | **Lesson Reuse** | Sec 2 (`Section independence`) & Master Spec cloning | Clone/derive a new draft lesson from an existing published/owned lesson so teachers can tailor across classes/academic years without mutating prior records or schedules. |
| **`TS-14`** | **Acceptance Testing** | Sec 27 (`Acceptance Test Plan`) | Full integration test suite verifying lock races, immutability, student preview sanitization, cross-tenant `403`/`404`, publish idempotency, and schedule version pinning. |

*(Master Spec UI Section **`TS-10` AI Assistant** is explicitly **Deferred** per `_Project_Overview_.docx` Sec 10 & `SCHOOL LEARNING PLATFORM.docx` — non-blocking for Studio backend delivery.)*
