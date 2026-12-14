# Module 04 — Teaching Studio

> **Module Code**: `04-teaching-studio` (`TS-01`–`TS-14` Implementation Backlog / `TS-01`–`TS-15` Master Spec Screens)  
> **Implementation Status**: `Not Started`  
> **Design Baseline**: [`SCHOOL LEARNING PLATFORM.docx`](../../../../SCHOOL%20LEARNING%20PLATFORM.docx) (Lines 1–3830) & [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx)

---

## 1. Module Overview (Section A)

Teaching Studio is the teacher's **structured digital lesson authoring, versioning, publishing, and scheduling engine**. Following the platform mandate (*"Do not store lessons as PDFs"*), every lesson is stored as a relational hierarchy of stages, typed content blocks, embedded presentations/slides/elements, animation timelines, interactive activities, and version-pinned resource/media references.

### Core Architectural Responsibilities
- Maintain separate mutable **draft state** (`lessons` working draft / draft version) and **immutable published snapshots (`lesson_versions`)** so live classes or historical schedules are never broken by subsequent teacher edits.
- Provide single-editor **pessimistic edit locking (`lesson_edit_locks`)** + optimistic concurrency on saves.
- Validate pedagogical completeness before publishing (`PUBLISHED`) and bind exact `lesson_version_id` records to authorized sections via `lesson_schedules`.
- Own core lesson/presentation entities while **co-stewarding shared `content_items`, `content_item_versions`, and `media_assets`** reused by `Module 09` (Teaching Resources).

### Out of Scope
- Real-time classroom playback (`Module 05` pins `lesson_version_id` from Studio).
- Approved central Subject Admin authoring workflows (`DOQ-011`) and formal graded exams (`Module 06`).

---

## 2. Existing Repository Analysis (Section B)

| Component / Prerequisite | Current Status in Repo | Gap / Action Required |
| :--- | :--- | :--- |
| Studio Code & Tables | **0 files & 0 tables** exist | All 17 proposed tables (`lessons`..`slide_element_media_refs`) not migrated |
| Dashboard Integration | `studio.adapter.js` stubbed as `"UNAVAILABLE"` | `TS-01`/`TS-12` completion unblocks Module `01` `draftLessons` & `LESSON_PREPARATION` queue |
| Curriculum Hierarchy (`DOQ-011`) | `units`/`chapters`/`topics`/`objectives` **absent from MySQL** (`001` stops at `subjects`) | Must resolve shared curriculum ownership & seed before `TS-02` |
| Private Media Storage (`DOQ-013`) | **No object storage SDK** installed | Needed for `TS-07` uploads (`media_assets` metadata + pre-signed URLs) |
| Feature ID Collision (`DOQ-016`) | Plan uses `TS-01`–`TS-14`; Master Spec uses `TS-01`–`TS-15` | Disambiguated cleanly in [`FEATURES.md`](./FEATURES.md) |

---

## 3. Navigation Within Module 04 Documentation

| File | Coverage |
| :--- | :--- |
| [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) | Draft vs immutable publishing model, locks, transaction boundaries, media upload flow, learning notes |
| [`FEATURES.md`](./FEATURES.md) | Complete breakdown of `TS-01`–`TS-14` + explicit cross-reference matrix to Master Spec `TS-01`–`TS-15` |
| [`API_SPECIFICATION.md`](./API_SPECIFICATION.md) | Planned endpoints across `20.1`–`20.13` (`/lessons*`, `/draft*`, `/media*`, `/presentations*`, `/versions*`, `/schedules*`) |
| [`DATABASE_AND_DATA_SOURCES.md`](./DATABASE_AND_DATA_SOURCES.md) | 17 proposed Studio/shared tables, transaction boundaries, shared Curriculum & Media interfaces |
| [`SECURITY_AND_VALIDATION.md`](./SECURITY_AND_VALIDATION.md) | Owner scoping, published immutability, student preview sanitization, MIME/quota guards, lock enforcement |
| [`TESTING_AND_ACCEPTANCE.md`](./TESTING_AND_ACCEPTANCE.md) | Version snapshot integrity, lock conflict `409`, publish validation, idempotency, cross-tenant checks |
| [`TASK_BREAKDOWN.md`](./TASK_BREAKDOWN.md) | Incremental vertical build slices from core lesson CRUD -> stages/blocks -> slides -> publishing -> scheduling |
| [`DEVELOPMENT_STATUS.md`](./DEVELOPMENT_STATUS.md) | `Not Started` status tracker & decision blockers (`DOQ-005`, `011`, `013`, `016`) |
