# Module 09 — Teaching Resources

> **Module Code**: `09-teaching-resources` (`TR-01`–`TR-10`)  
> **Implementation Status**: `Not Started`  
> **Design Baseline**: [`SCHOOL LEARNING PLATFORM.docx`](../../../../SCHOOL%20LEARNING%20PLATFORM.docx) (`Lines 22633–25094`) & [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx)

---

## 1. Module Overview (Section A)

Teaching Resources provides teachers a unified workspace to **discover, search, preview, upload, curate, favorite, share, submit for review, and attach reusable instructional content and media** directly into Teaching Studio lessons (`Module 04`).

### Strict Ownership Mandate: Zero Second Resource Master
Per [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx) and `SCHOOL LEARNING PLATFORM.docx` Sec 12:
- **Reuses Shared Studio Content/Media Domain**: `content_items`, `content_item_versions`, `media_assets`, and `lesson_block_resource_refs` defined in Module `04`.
- **Never** creates a duplicate `teaching_resources` / `teaching_resource_versions` / `teacher_resource_files` master hierarchy.
- **Owns Only Personal Organization Extensions**: Teacher-owned `teacher_resource_collections`, `teacher_resource_collection_items`, `teacher_resource_favorites`, and optional `resource_review_requests`.

---

## 2. Existing Repository Analysis (Section B)

| Component / Dependency | Current State | Impact |
| :--- | :--- | :--- |
| Content & Media Masters (`Mod 04`) | `Not Started` (`0` tables exist) | Hard prerequisite: Module `09` shares `content_items`, `content_item_versions`, `media_assets` with Module `04` |
| Private Object Storage (`DOQ-013`) | No storage SDK | Blocks real media uploads in `TR-04` (same `TS-07` storage service) |
| Subject/Content Admin (`DOQ-011`) | Missing `CONTENT_ADMIN` role & Curriculum tree | Blocks approved curriculum filtering (`TR-02`) and review approval (`TR-08`) |

---

## 3. Navigation Within Module 09 Documentation

| File | Coverage |
| :--- | :--- |
| [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) | Ownership model, shared `StorageService` / `content_items` reuse, Studio integration, derived usage analytics |
| [`FEATURES.md`](./FEATURES.md) | Complete breakdown of `TR-01` through `TR-10` |
| [`API_SPECIFICATION.md`](./API_SPECIFICATION.md) | Planned endpoints across `13.2`–`13.8` (`/resources*`, `/my-resources*`, `/resource-collections*`, `/resource-favorites*`) |
| [`DATABASE_AND_DATA_SOURCES.md`](./DATABASE_AND_DATA_SOURCES.md) | Reused Module `04` tables, strictly prohibited duplicate names, and `5` optional workspace tables |
| [`SECURITY_AND_VALIDATION.md`](./SECURITY_AND_VALIDATION.md) | Visibility states (`TEACHER_PRIVATE`/`TEACHER_SHARED`/`SCHOOL`/`PLATFORM`), approval gates, media safety |
| [`TESTING_AND_ACCEPTANCE.md`](./TESTING_AND_ACCEPTANCE.md) | Draft/private leak tests, version pinning consistency, collection ownership, upload bounds (`TR-AC01`–`20`) |
| [`TASK_BREAKDOWN.md`](./TASK_BREAKDOWN.md) | Incremental sequence built cleanly over Module `04`'s shared tables |
| [`DEVELOPMENT_STATUS.md`](./DEVELOPMENT_STATUS.md) | `Not Started` ledger & upstream blockers (`Mod 04`, `DOQ-011`, `DOQ-013`) |
