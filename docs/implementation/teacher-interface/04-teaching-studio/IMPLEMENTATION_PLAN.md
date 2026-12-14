# Module 04 — Teaching Studio: Implementation Plan

---

## 1. Core Design Patterns (Section D & M)

### 1.1 Mutable Draft vs. Immutable Published Snapshots
Why separate mutable drafts from `lesson_versions`?
If Teacher A edits Slide 3 of "Fractions" on Thursday after already teaching Class 5A on Monday and scheduling Class 5B for Friday, editing in place would corrupt Class 5A's teaching history and mid-stream Live Classroom states. Instead:
- **`lessons`** holds stable identity, owner, subject, active draft version pointer, and latest published pointer.
- **`lesson_versions`** freezes published versions (`status = 'PUBLISHED'`) as strictly read-only snapshots (stages, blocks, presentation slides, animation configs, activity configs, resource-version refs).
- Editing after publish creates a **new `DRAFT` version**, never mutating an existing published version.
- Live Classroom (`Module 05`) and `lesson_schedules` (`TS-12`) pin `lesson_version_id`, guaranteeing deterministic delivery.

### 1.2 Concurrency Control (`lesson_edit_locks` + Optimistic Concurrency)
- **Write Endpoints**: Acquire/refresh single-editor lock via `POST /lessons/:lessonId/draft/lock` + periodic heartbeat; `PUT`/`PATCH` draft saves reject conflicting lock holders or stale `expectedRevision`/`version` (`409 CONFLICT`).
- **Whole-Draft vs Granular Mutations**: `SCHOOL LEARNING PLATFORM.docx` Sec 20.4 recommends whole-draft transactional save (`PUT /lessons/:lessonId/draft`) first for structural coherence, adding granular `/stages` & `/blocks` patch routes where UI autosave benefits.

### 1.3 Transaction Boundaries (`withTransaction`)
Atomic MySQL transactions are mandatory for:
1. **Create Lesson (`TS-02`)**: Insert `lessons` + initial `DRAFT` `lesson_versions` + seed default 5 `lesson_stages`.
2. **Save Draft**: Verify lock + revision -> upsert/reorder stages/blocks/elements/refs -> increment revision.
3. **Publish (`TS-11`)**: Check idempotency key -> validate non-empty stages/blocks/resources/media ready -> freeze `lesson_versions` (`PUBLISHED`) -> update `lessons.latest_published_version_id`.
4. **Restore Version (`TS-10`)**: Deep-clone historical `lesson_versions` tree into a fresh `DRAFT` without touching historical rows.

### 1.4 Asynchronous Media Upload Pipeline (`TS-07`)
1. `POST /media/upload-requests`: Validate MIME/size quota -> insert `media_assets` (`PENDING_UPLOAD`) -> return short-lived signed S3/GCS PUT URL (`DOQ-013`).
2. Browser uploads directly to object storage (never buffering binaries through Node/MySQL).
3. `POST /media/:mediaAssetId/complete`: Trigger verification / mark `READY` for attachment (`lesson_block_media_refs`, `slide_element_media_refs`).

---

## 2. Upstream & Downstream Integrations (`Section H`)
- **Consumes**: Module `00` core, Module `02` assigned sections/subjects, Shared Curriculum (`DOQ-011`), Private Object Storage (`DOQ-013`), optional Module `03` timetable slots (`conflict check` on `TS-12`).
- **Produces for**: Module `01` `studio.adapter.js` (`TD-03`, `TD-04`), Module `03` `lesson_schedules` overlay (`TC-07`), Module `05` pinned `lesson_version_id` playback, Module `09` shared `content_items` & `media_assets`.
