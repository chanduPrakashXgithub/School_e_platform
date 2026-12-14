# Module 09 — Teaching Resources: API Specification (Planned)

> **Status**: **All endpoints PLANNED (`Not Started`)** per `SCHOOL LEARNING PLATFORM.docx` Sec 13 (`Lines 24319–24515`). Base prefix `/api/v1/teacher`.

---

## 1. Planned Endpoint Inventory (`TR-01`–`TR-09`)

| Area | Method & Endpoint | Feature(s) | Purpose |
| :--- | :--- | :--- | :--- |
| **Discovery & Details** | `GET /api/v1/teacher/resources`, `GET .../:contentItemId`, `GET .../:contentItemId/versions`, `GET .../:contentItemId/versions/:versionId`, `POST .../:contentItemId/versions/:versionId/preview` | `TR-01`–`TR-03` | Browse, search, inspect version history, and generate safe signed preview URLs |
| **Personal Authoring** | `GET` / `POST /api/v1/teacher/my-resources`, `PATCH /resources/:contentItemId/metadata`, `POST .../{archive,submit-for-review}` | `TR-04`, `TR-07`, `TR-08` | Manage teacher-owned uploads, sharing visibility, archive, and review submission |
| **Media Upload (Shared Mod `04`)** | `POST /api/v1/teacher/media/upload-requests`, `POST .../media/:mediaAssetId/complete`, `GET`/`DELETE /media/:mediaAssetId` | `TR-04` | Reuse exact pre-signed upload pipeline (`TS-07`) — do not create a second media upload route set |
| **Collections** | `GET`/`POST /api/v1/teacher/resource-collections`, `PATCH`/`DELETE .../:collectionId`, `POST`/`DELETE .../:collectionId/items/:itemId?` | `TR-05` | Teacher personal resource organization collections |
| **Favorites** | `GET` / `POST /api/v1/teacher/resource-favorites`, `DELETE .../:contentItemId` | `TR-06` | Bookmark/unbookmark accessible content items |
| **Studio Integration** | `POST /api/v1/teacher/lessons/:lessonId/draft/resource-references` | `TR-09` | Attach exact `contentItemVersionId` to a Studio draft (`Mod 04` ownership/lock validated) |

---

## 2. Error Codes
- `400 VALIDATION_ERROR`: unsupported filter/MIME type, invalid pagination
- `403 RESOURCE_ACCESS_DENIED` / `NOT_RESOURCE_OWNER`: editing/sharing/reading another teacher's `TEACHER_PRIVATE` resource
- `404 NOT_FOUND`: cross-school or archived/unavailable resource version
- `409 INVALID_STATE_TRANSITION` / `DUPLICATE_FAVORITE` / `DUPLICATE_COLLECTION_ITEM`
