# Module 09 — Teaching Resources: Feature Breakdown (`TR-01`–`TR-10`)

> **ID Authority**: [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx) (`TR-01`–`TR-10`). **All Statuses**: `Not Started`.

---

### `TR-01` — Resource Listing
- List published/approved curriculum resources and teacher-accessible items (`GET /api/v1/teacher/resources`, `GET /api/v1/teacher/my-resources`) reading `content_items` + latest approved `content_item_versions`.
### `TR-02` — Resource Search
- Search and filter resources by keyword, subject, curriculum unit/chapter/topic (`DOQ-011`), content type, grade level, and ownership tier (`PLATFORM`/`SCHOOL`/`TEACHER_PRIVATE`).
### `TR-03` — Resource Details
- Retrieve full resource metadata, immutable version history (`.../versions`, `.../versions/:versionId`), derived Studio usage summary, and signed preview ticket (`POST .../preview`).
### `TR-04` — Resource Upload
- Reuse Module `04` `StorageService` & `media_assets` upload flow (`/media/upload-requests`, `/complete`, `GET`/`DELETE`) to create teacher-uploaded resources (`POST /my-resources`, `PATCH .../metadata`).
### `TR-05` — Resource Collections
- Create, rename, reorder, delete personal folders (`teacher_resource_collections`) and add/remove items (`teacher_resource_collection_items`), validating teacher reads on referenced items.
### `TR-06` — Favorites
- Bookmark/unbookmark permitted resources per teacher (`GET`/`POST`/`DELETE /api/v1/teacher/resource-favorites`) backed by `teacher_resource_favorites`.
### `TR-07` — Resource Sharing
- Manage explicit sharing visibility (`TEACHER_PRIVATE` vs `TEACHER_SHARED` within school) without bypassing review requirements for official catalog status.
### `TR-08` — Resource Review
- Submit teacher-created resources (`POST /resources/:contentItemId/submit-for-review`) creating tracked `resource_review_requests` for Subject/School review (`DOQ-011`).
### `TR-09` — Lesson Integration
- Attach exact published/accessible `content_item_version_id` into an editable Studio draft lesson block (`POST /lessons/:lessonId/draft/resource-references`) honoring lesson lock ownership (`Mod 04`).
### `TR-10` — Acceptance Testing
- Verify private resource isolation between teachers in same school, immutable version references, collection/favorite cleanup, upload MIME limits, and cross-tenant boundaries (`TR-AC01`–`20`).
