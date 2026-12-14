# Module 09 — Teaching Resources: Implementation Plan

---

## 1. Resource Ownership & Visibility Model (`Section D & M`)

Every discoverable resource lives in `content_items` + immutable `content_item_versions` (co-shared with Module `04`), categorized cleanly by ownership/visibility tier:

1. **`PLATFORM` / `SUBJECT` Approved Resources**: Published & locked by Subject/Content Admins (`CONTENT_ADMIN`); read-only for teachers (`TR-01`, `TR-02`, `TR-03`).
2. **`SCHOOL` Approved Resources**: Institution-wide approved materials visible within the teacher's `school_id`.
3. **`TEACHER_PRIVATE`**: Created/uploaded by a teacher for personal use (`owner_teacher_id = req.user.teacherId`); strictly invisible to other teachers in the same school.
4. **`TEACHER_SHARED`**: Teacher-created assets explicitly shared with school peers or submitted via `resource_review_requests` (`TR-07`, `TR-08`).

### Version Pinning During Studio Attachment (`TR-09`)
When a teacher clicks "Add to Lesson", `POST /api/v1/teacher/lessons/:lessonId/draft/resource-references` binds the **exact immutable `content_item_version_id`** (not just mutable `content_item_id`) into `lesson_block_resource_refs`. Even if the resource author publishes `v2` later, existing scheduled/live lessons retain the approved `v1` version consistently.

### Derived Resource Usage (`Sec 12.4`)
Compute lesson attachment popularity via indexed `COUNT(*)` / `GROUP BY` on `lesson_block_resource_refs` rather than maintaining fragile duplicate usage counters across writes unless read scaling demands async summaries.

---

## 2. Dependency Boundaries (`Section H`)
- **Shares Core With**: Module `04` Teaching Studio (`content_items`, `content_item_versions`, `media_assets`, `lesson_block_resource_refs` + upload pipeline `TS-07`).
- **Consumes**: Curriculum tags (`DOQ-011`), Private Object Storage (`DOQ-013`).
- **Review Integration (`TR-08`)**: Teacher submissions move `resource_review_requests` to Content/Subject Admin approval queues (`DOQ-011`).
