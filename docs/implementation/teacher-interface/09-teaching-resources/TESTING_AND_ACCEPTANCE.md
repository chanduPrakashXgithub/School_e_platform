# Module 09 — Teaching Resources: Testing & Acceptance Criteria

> **Test Status**: Not Implemented (`0` Module 09 tests exist). Master Spec defines `TR-AC01`–`TR-AC20`.

## Planned Verification Suites (`TR-10`)
1. **Visibility & Privacy Boundaries**: Teacher B cannot view, favorite, preview, or attach Teacher A's `TEACHER_PRIVATE` resource (`403`/`404`). Cross-school items return `404`.
2. **Version Consistency During Reuse (`TR-09`)**: Attaching `v1` of a resource to a Studio lesson stays bound to `v1` even when `v2` is uploaded/approved later.
3. **Upload & Preview Security**: Rejected dangerous MIME types, short-lived signed URL checks, zero binary data stored in MySQL.
4. **Collections & Review States**: Idempotent favorite toggles, clean item removal without deleting `content_items`, valid `submit-for-review` transitions.

## Acceptance Checklist
- [ ] Reuses `content_items`, `content_item_versions`, `media_assets` with zero duplicate master tables.
- [ ] `teacher_resource_collections`, `teacher_resource_favorites`, and `resource_review_requests` use composite `(school_id, ...)` FKs.
- [ ] Direct Teaching Studio block attachment (`TR-09`) respects draft & lock rules (`Mod 04`).
