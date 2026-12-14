# Module 04 — Teaching Studio: API Specification (Planned)

> **Status**: **All endpoints PLANNED (`Not Started`)** based on `SCHOOL LEARNING PLATFORM.docx` Sec 20 (`Lines 2191–2380`) + [`Teacher_Interface_implementation_plan.docx`](../../../../Teacher_Interface_implementation_plan.docx). Verify `lessonId` param format (`BIGINT` string vs `UUID`) under `DOQ-005` in Task B/C.

---

## 1. Planned Endpoint Groups (`/api/v1/teacher/...`)

### Lesson Lifecycle (`20.1`, `20.4` — `TS-01`, `TS-02`, `TS-03`, `TS-13`)
- `POST /api/v1/teacher/lessons` — Create lesson + initial `DRAFT` + default 5 stages
- `GET /api/v1/teacher/lessons` — Filterable/paginated teacher lesson catalog
- `GET /api/v1/teacher/lessons/:lessonId` — Full lesson metadata & version pointers
- `GET /api/v1/teacher/lessons/:lessonId/draft` & `PUT /api/v1/teacher/lessons/:lessonId/draft` — Load / save complete structured draft
- `PATCH /api/v1/teacher/lessons/:lessonId/draft/metadata` — Update title, summary, tags
- `POST /api/v1/teacher/lessons/:lessonId/archive` & `/reactivate` — Lifecycle status changes

### Context, Curriculum & Content Library (`20.2`, `20.3` — `TS-02`, `TS-06`)
- `GET /api/v1/teacher/teaching-context` — Teacher sections/subjects (`Mod 02`)
- `GET /api/v1/teacher/curriculum/chapters`, `/topics`, `/topics/:topicId` *(Depends on `DOQ-011`)*
- `GET /api/v1/teacher/content-library` & `GET /api/v1/teacher/content-library/:contentItemId/versions/:versionId`

### Stages, Blocks, Presentations, Animations & Activities (`20.5`, `20.7`, `20.8` — `TS-04`, `TS-05`, `TS-08`)
- `POST`/`PATCH`/`DELETE` `/lessons/:lessonId/draft/stages`, `.../duplicate`, `PUT /lessons/:lessonId/draft/stage-order`
- `POST`/`PATCH`/`DELETE` `/lessons/:lessonId/draft/stages/:stageId/blocks`, `.../duplicate`, `PUT /lessons/:lessonId/draft/block-order`
- `GET`/`PUT` `/lessons/:lessonId/draft/presentations/:presentationId`, slides CRUD + `/duplicate` + `/slide-order`, elements CRUD + `/element-order`
- `PUT`/`POST validate` `/lessons/:lessonId/draft/blocks/:blockId/animation` and `.../activity`

### Media Uploads (`20.6` — `TS-07`, Shared with Module `09`)
- `POST /api/v1/teacher/media/upload-requests` -> pre-signed PUT ticket (`PENDING_UPLOAD`)
- `POST /api/v1/teacher/media/:mediaAssetId/complete` -> confirm upload & verification
- `GET` / `DELETE` `/api/v1/teacher/media/:mediaAssetId`

### Locks, Validation, Preview, Publishing & Versions (`20.9`–`20.12` — `TS-03`, `TS-09`, `TS-10`, `TS-11`)
- `POST` / `DELETE` `/api/v1/teacher/lessons/:lessonId/draft/lock` (+ `POST .../lock/heartbeat`)
- `POST /api/v1/teacher/lessons/:lessonId/draft/validate` & `POST .../publish` *(Idempotency-Key recommended)*
- `GET /api/v1/teacher/lessons/:lessonId/preview` *(query mode `student` vs `teacher`)*
- `GET /api/v1/teacher/lessons/:lessonId/versions`, `.../:versionId`, `.../compare`, `POST .../:versionId/restore`

### Scheduling (`20.13` — `TS-12`)
- `GET /api/v1/teacher/scheduling/assignments` & `/sections`
- `POST /api/v1/teacher/scheduling/conflicts/check`
- `POST`/`GET` `/api/v1/teacher/lessons/:lessonId/schedules`, `PATCH .../schedules/:scheduleId`, `POST .../schedules/:scheduleId/cancel`

---

## 2. Module-Specific Errors (Expected `4xx` Additions)
- `409 EDIT_LOCK_HELD` / `VERSION_CONFLICT` (editing locked/stale draft)
- `409 PUBLISHED_VERSION_IMMUTABLE` (attempting mutation on published snapshot)
- `422` or `400 PUBLISH_VALIDATION_FAILED` (empty stages, unready media assets, missing required objectives)
- `409 SCHEDULE_CONFLICT` (overlapping section slot if hard conflict enabled)
