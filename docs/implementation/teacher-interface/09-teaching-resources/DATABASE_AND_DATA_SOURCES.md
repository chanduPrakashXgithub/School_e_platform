# Module 09 — Teaching Resources: Database & Data Sources

> **Live Schema Status**: **0 Resource tables exist in MySQL today.** Shares core asset tables defined in Module `04` (`SCHOOL LEARNING PLATFORM.docx` Sec 12 `Lines 24165–24260`).

---

## 1. Shared Core Tables Reused From Module 04 (Mandatory)

- `content_items` — Canonical identity & ownership scope (`SUBJECT` / `SCHOOL` / `TEACHER_PRIVATE` / `TEACHER_SHARED` / `PLATFORM`)
- `content_item_versions` — Immutable published snapshots (`version_number`, payload/asset links, `status`)
- `media_assets` — Uploaded object storage metadata (`mime_type`, `byte_size`, `storage_key`, scan state)
- `lesson_block_resource_refs`, `lesson_block_media_refs`, `slide_element_media_refs` — Version-pinned consumers inside Studio

## 2. Explicitly Prohibited Duplicate Tables (`Sec 12.2`)

NEVER create: `teaching_resources`, `teaching_resource_versions`, `teacher_resource_files`, `resource_media`, `resource_attachments`, `resource_subjects`, or `resource_topics`.

## 3. Optional Teacher-Workspace Tables (`Sec 12.3` — `Not Migrated`)

Create only alongside `TR-05`–`TR-08` when approved:
1. `teacher_resource_collections` — Personal collection folders (`school_id`, `owner_teacher_id`, `title`, `description`)
2. `teacher_resource_collection_items` — Links `(collection_id, content_item_id)` scoped to `school_id`
3. `teacher_resource_favorites` — Composite `(school_id, teacher_id, content_item_id)` bookmark table
4. `resource_review_requests` — Tracked review workflow state (`SUBMITTED`/`APPROVED`/`REJECTED`) for `TR-08`
5. `resource_usage_events` — Optional explicit usage telemetry (only if derived `lesson_block_resource_refs` aggregation is insufficient)
