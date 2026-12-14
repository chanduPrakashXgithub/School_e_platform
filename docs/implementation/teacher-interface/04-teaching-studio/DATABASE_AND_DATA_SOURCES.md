# Module 04 — Teaching Studio: Database & Data Sources

> **Live Schema Status**: **0 Teaching Studio tables exist in MySQL today.** All 17 tables below derive from `SCHOOL LEARNING PLATFORM.docx` Sec 22.3 (`Lines 2511–2550`) as logical proposals requiring reconciliation (`DOQ-005` IDs, `DOQ-006` `DATETIME(3)`, `DOQ-011` Curriculum FKs).

---

## 1. Existing Shared Tables Reused

- `schools`, `academic_years`, `classes`, `sections`, `subjects`, `users`, `teacher_assignments` (`001`)
- `teacher_subject_assignments` (`002` planned)
- Shared Curriculum (`units`, `chapters`, `topics`, `learning_objectives` — `DOQ-011` pending)

---

## 2. Proposed 17 Studio & Shared Content Tables (`Not Migrated`)

### Lesson Core, Versioning, Editing & Scheduling (`12` Studio-Owned Tables)
1. `lessons` — Permanent lesson identity, owner `teacher_id`, `subject_id`, active status, current draft & latest published pointers
2. `lesson_versions` — Immutable snapshot header (`version_number`, `status` `DRAFT`/`PUBLISHED`/`ARCHIVED`, `revision`)
3. `lesson_stages` — Ordered 5 pedagogical stages per `lesson_version_id`
4. `lesson_blocks` — Typed content blocks inside stages (including JSON config for animation timelines & activities)
5. `lesson_objectives` — Learning objective mappings/snapshots per version (`DOQ-011`)
6. `lesson_version_topics` — Primary & related curriculum topic links (`DOQ-011`)
7. `presentations` — Presentation entity attached to a lesson block
8. `presentation_slides` — Ordered slides within a presentation
9. `slide_elements` — Positioned slide elements + animation metadata
10. `lesson_edit_locks` — Active single-editor lock (`locked_by`, `expires_at`)
11. `lesson_schedules` — Section-specific delivery schedules pinning **exact `lesson_version_id`** (read by Module `03` & `01`)
12. `lesson_block_media_refs` & `slide_element_media_refs` *(Tables #16 & #17)* — Explicit versioned FK links to `media_assets`

### Shared Content & Media Tables (`4` Shared Tables Reused by Module `09` Teaching Resources)
13. `content_items` — Canonical approved/shared resource identity (`DO NOT duplicate` in Mod `09`)
14. `content_item_versions` — Immutable published versions of reusable resources
15. `media_assets` — Uploaded file metadata (`storage_key`, MIME, byte size, checksum, virus-scan status; zero binary blobs)
16. `lesson_block_resource_refs` — Pinned `content_item_version_id` attached inside Studio blocks

*(Every table above MUST carry `school_id BIGINT UNSIGNED NOT NULL` and composite `(school_id, parent_id)` FKs per `ADR-002`.)*
