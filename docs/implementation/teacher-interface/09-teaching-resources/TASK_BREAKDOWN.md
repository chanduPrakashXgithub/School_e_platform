# Module 09 — Teaching Resources: Sequential Task Breakdown

> Provisional files under `src/modules/teaching-resources/` *(verify naming in Task B)*.

| Task ID | Feature(s) | Description | Dependencies | Provisional Files | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `T09-01` | Gate | Verify Module `04` `content_items`, `content_item_versions` & `media_assets` schemas live | Mod `04` (`TS-06`, `TS-07`) | Schema verification checklist | Zero duplicate masters |
| `T09-02` | Schema (`009`) | Create migration for `teacher_resource_collections`, `teacher_resource_collection_items`, `teacher_resource_favorites`, `resource_review_requests` | `T09-01` | `src/database/migrations/009_teaching_resources.sql` | `npm run migrate`, composite FK checks |
| `T09-03` | `TR-01`, `TR-02`, `TR-03` | Implement Resource Discovery, Full-Text/Topic Search, Version History & Signed Preview | `T09-02` | `src/modules/teaching-resources/*` | Private visibility isolation & search filter tests |
| `T09-04` | `TR-04`, `TR-07`, `TR-08` | Implement Teacher Resource authoring (`/my-resources`), sharing scope toggle & review submission reusing shared `StorageService` | `T09-03`, `T00-EXT-04` | `src/modules/teaching-resources/*` | Ownership `403`, state & MIME upload tests |
| `T09-05` | `TR-05`, `TR-06`, `TR-09` | Implement Collections, Favorites & Studio draft `resource-references` integration | `T09-04` | `src/modules/teaching-resources/*`, Studio adapter | Version-pinned attachment & favorite tests |
| `T09-06` | `TR-10` | Full Teaching Resources acceptance & security suite | `T09-05` | `test/teaching-resources/*.test.js` | Suite `0` failures |
