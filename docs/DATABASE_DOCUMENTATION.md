# Database Documentation

**Database Engine:** MySQL 8.4 (`InnoDB`)  
**Default Database Name:** `school_learning_platform`  
**Driver & Pool:** `mysql2/promise` (`connectionLimit: 10`, `timezone: "Z"`, `dateStrings: ["DATE"]`, `supportBigNumbers: true`, `bigNumberStrings: true`)

---

## 1. Architecture & Multi-Tenant Integrity Rules

1. **Tenant Isolation Key (`school_id`):** Every tenant-owned table includes `school_id BIGINT UNSIGNED NOT NULL` referencing `schools(id)`. Repositories filter all queries by `req.tenant.schoolId` (which comes strictly from the verified JWT session, never from client input).
2. **Composite Foreign Keys:** Multi-tenant tables enforce composite unique keys such as `UNIQUE (school_id, id)` and composite foreign keys (e.g. `FOREIGN KEY (school_id, student_id) REFERENCES users(school_id, id)`) so cross-school record linking is rejected at the storage engine level.
3. **Immutable Migrations (`migrator.js`):** [`backend/src/database/migrator.js`](file:///E:/School_Learning_platform/backend/src/database/migrator.js) acquires MySQL advisory lock `GET_LOCK('school_learning_platform_migrations', 10)`, tracks applied files and SHA-256 hashes in `schema_migrations`, and fails immediately if any already-applied migration SQL file has been altered. Never modify `001`–`011`; add a sequential `012_*.sql` file for future schema changes.
4. **UTC Consistency:** [`backend/src/core/database/pool.js`](file:///E:/School_Learning_platform/backend/src/core/database/pool.js) configures `timezone: "Z"` and runs `SET time_zone = '+00:00'` on every pooled connection so `CURRENT_TIMESTAMP` and `DATETIME(3)` values operate consistently in UTC, while `dateStrings: ["DATE"]` keeps `DATE` columns as `"YYYY-MM-DD"` strings.
5. **Transaction Safety:** Multi-statement state mutations (assessment submissions, idempotent lesson progress updates, profile updates + audit rows, student enrollment changes) execute inside `withTransaction` ([`backend/src/core/database/transaction.js`](file:///E:/School_Learning_platform/backend/src/core/database/transaction.js)).

---

## 2. Migration Registry (`001`–`012`, 86 Application Tables + `schema_migrations`)

All SQL migration files live under [`backend/src/database/migrations/`](file:///E:/School_Learning_platform/backend/src/database/migrations):

| Migration File | Table Count | Purpose & Tables Created / Altered |
|---|---:|---|
| [`001_core_foundation.sql`](file:///E:/School_Learning_platform/backend/src/database/migrations/001_core_foundation.sql) | 7 | `schools`, `academic_years`, `classes`, `subjects`, `sections`, `users`, `teacher_assignments` |
| [`002_schools_timezone.sql`](file:///E:/School_Learning_platform/backend/src/database/migrations/002_schools_timezone.sql) | 0 | `ALTER TABLE schools` adding `timezone` column |
| [`003_shared_foundation_extensions.sql`](file:///E:/School_Learning_platform/backend/src/database/migrations/003_shared_foundation_extensions.sql) | 12 | `ALTER TABLE users` extensions + `auth_sessions`, `curriculum_units`, `curriculum_chapters`, `curriculum_topics`, `learning_objectives`, `media_assets`, `idempotency_keys`, `notifications`, `notification_deliveries`, `notification_preferences`, `announcements`, `announcement_acknowledgments` |
| [`004_students_and_enrollments.sql`](file:///E:/School_Learning_platform/backend/src/database/migrations/004_students_and_enrollments.sql) | 3 | `ALTER TABLE auth_sessions` (`fk_auth_sessions_user`) + `student_profiles`, `student_enrollments`, `teacher_subject_assignments` |
| [`005_timetable_and_calendar.sql`](file:///E:/School_Learning_platform/backend/src/database/migrations/005_timetable_and_calendar.sql) | 3 | `timetable_entries`, `timetable_exceptions`, `calendar_events` |
| [`006_studio_and_resources.sql`](file:///E:/School_Learning_platform/backend/src/database/migrations/006_studio_and_resources.sql) | 20 | `content_items`, `content_item_versions`, `lessons`, `lesson_versions`, `lesson_objectives`, `lesson_version_topics`, `lesson_stages`, `lesson_blocks`, `presentations`, `presentation_slides`, `slide_elements`, `lesson_edit_locks`, `lesson_block_resource_refs`, `lesson_block_media_refs`, `slide_element_media_refs`, `lesson_schedules`, `teacher_resource_collections`, `teacher_resource_collection_items`, `teacher_resource_favorites`, `resource_review_requests` |
| [`007_live_classroom.sql`](file:///E:/School_Learning_platform/backend/src/database/migrations/007_live_classroom.sql) | 9 | `classroom_sessions`, `classroom_session_participants`, `classroom_session_state`, `classroom_session_events`, `classroom_activity_instances`, `classroom_activity_responses`, `classroom_questions`, `classroom_chat_messages`, `classroom_session_audit_logs` |
| [`008_assessments.sql`](file:///E:/School_Learning_platform/backend/src/database/migrations/008_assessments.sql) | 15 | `assessments`, `assessment_versions`, `assessment_version_topics`, `assessment_questions`, `assessment_rubrics`, `assessment_rubric_versions`, `assessment_question_versions`, `assessment_version_questions`, `assessment_assignments`, `assessment_assignment_students`, `assessment_attempts`, `assessment_responses`, `assessment_grades`, `assessment_results`, `assessment_audit_logs` |
| [`009_communication.sql`](file:///E:/School_Learning_platform/backend/src/database/migrations/009_communication.sql) | 7 | `communication_conversations`, `communication_participants`, `communication_messages`, `communication_message_attachments`, `communication_read_states`, `communication_message_reports`, `communication_audit_logs` |
| [`010_profile_preferences_analytics.sql`](file:///E:/School_Learning_platform/backend/src/database/migrations/010_profile_preferences_analytics.sql) | 4 | `teacher_profiles`, `user_preferences`, `teacher_profile_audit`, `analytics_audit_logs` |
| [`011_student_experience.sql`](file:///E:/School_Learning_platform/backend/src/database/migrations/011_student_experience.sql) | 3 | `student_lesson_progress`, `student_lesson_progress_events`, `student_profile_audit`, plus `ALTER TABLE student_profiles` (`preferred_name`, `bio`, `profile_media_asset_id`, `version`, `fk_sp_avatar`) |
| [`012_course_admin_module.sql`](file:///E:/School_Learning_platform/backend/src/database/migrations/012_course_admin_module.sql) | 3 | `course_admin_profiles`, `course_admin_course_scopes`, `course_admin_audit_logs`, plus `ALTER TABLE subjects` (`description`, `category`, `status`, `visibility`, `owner_user_id`, `updated_at`, `fk_subjects_owner`, `idx_subjects_school_status`) |

*(Note: `npm run db:check` also creates an ephemeral `_transaction_test` InnoDB table during transaction rollback verification.)*

---

## 3. Core Entity-Relationship Diagram

```mermaid
erDiagram
    schools ||--o{ academic_years : has
    schools ||--o{ users : contains
    schools ||--o{ classes : defines
    classes ||--o{ sections : contains
    schools ||--o{ subjects : defines
    users ||--o| student_profiles : extends
    users ||--o| teacher_profiles : extends
    users ||--o{ student_enrollments : enrolled_in
    sections ||--o{ student_enrollments : hosts
    academic_years ||--o{ student_enrollments : scopes
    sections ||--o{ timetable_entries : scheduled_for
    subjects ||--o{ curriculum_chapters : organized_into
    lessons ||--o{ lesson_versions : versioned_by
    lesson_versions ||--o{ student_lesson_progress : tracked_in
    student_lesson_progress ||--o{ student_lesson_progress_events : audited_by
    assessments ||--o{ assessment_versions : versioned_by
    assessments ||--o{ assessment_assignments : assigned_via
    assessment_assignments ||--o{ assessment_attempts : attempted_in
    assessment_attempts ||--o{ assessment_responses : contains
    assessment_attempts ||--o| assessment_results : produces
    classroom_sessions ||--o{ classroom_session_participants : admits
```

---

## 4. Key Student Experience Constraints & Indexes (Migration `011` + Shared Tables)

1. **`student_lesson_progress`**
   - Primary key: `id` (`BIGINT UNSIGNED AUTO_INCREMENT`)
   - Composite FKs: `fk_slp_school`, `fk_slp_student (school_id, student_id) -> users`, `fk_slp_lv (school_id, lesson_id, lesson_version_id) -> lesson_versions`, `fk_slp_stage`, `fk_slp_block`
   - Unique constraints: `uq_slp_school_id (school_id, id)`, `uq_slp_student_version (school_id, student_id, lesson_version_id)`
   - Indexes: `idx_slp_resume (school_id, student_id, last_activity_at)`, `idx_slp_state (school_id, student_id, progress_state)`
   - Optimistic concurrency: `version INT UNSIGNED NOT NULL DEFAULT 1`
2. **`student_lesson_progress_events`**
   - Deduplication / Idempotency key: `uq_slpe_idempotency UNIQUE (school_id, student_id, client_event_id)` + `request_hash CHAR(64)`
   - Lookup index: `idx_slpe_progress (school_id, progress_id, occurred_at)`
3. **`student_profiles` (altered in `011`)**
   - Added columns: `preferred_name VARCHAR(150)`, `bio VARCHAR(500)`, `profile_media_asset_id BIGINT UNSIGNED`, `version INT UNSIGNED DEFAULT 1`
   - Composite FK: `fk_sp_avatar (school_id, profile_media_asset_id) REFERENCES media_assets(school_id, id)`
4. **`student_profile_audit`**
   - Audit index: `idx_spa_user_time (school_id, user_id, occurred_at)`
5. **Shared `user_preferences` & `notifications` (Migrations `003` & `010`)**
   - `user_preferences` stores theme, high-contrast/reduced-motion/text-size, landing route, and notification delivery flags per `(school_id, user_id)`.
   - `notifications` scopes every record by `(school_id, user_id)` with read-state columns updated via `POST /api/v1/notifications/:id/read` and `/read-all`.

For full column-by-column Student Experience schema rules, see [`backend/docs/modules/STUDENT_EXPERIENCE/DATABASE_AND_SECURITY.md`](file:///E:/School_Learning_platform/backend/docs/modules/STUDENT_EXPERIENCE/DATABASE_AND_SECURITY.md).

---

## 5. Seed Data (`001_pilot_school_seed.sql`)

The pilot seed script ([`backend/src/database/seeds/001_pilot_school_seed.sql`](file:///E:/School_Learning_platform/backend/src/database/seeds/001_pilot_school_seed.sql)) provisions idempotently inside a transaction:
- **Schools:** `PILOT-001` (`Pilot International School`, `Asia/Kolkata`) and `PILOT-002` (`Secondary Tenant School`, `Asia/Kolkata`, used for cross-tenant isolation tests).
- **Academic Structure (`PILOT-001`):** Active academic year `AY 2026-27`, classes (`Class 1`–`Class 3`), section `A` of `Class 1`, and subjects (`Mathematics`, `Science`, `English`).
- **Pilot Accounts (`PILOT-001`):**
  - Admin: `admin@pilotschool.example` / `Admin@12345`
  - Teacher: `teacher@pilotschool.example` / `Teacher@12345` (assigned to `Class 1` Section `A`)
  - Student: `student@pilotschool.example` / `Student@12345` (`student_profiles` admission `ADM-2026-001`, active enrollment in `Class 1` Section `A`)
  - Course Admin: `courseadmin@pilotschool.example` / `CourseAdmin@12345` (`CONTENT_ADMIN`, `course_admin_profiles.is_school_wide = TRUE`)

---

## 6. Database Operations & Verification Commands

Run all commands from [`E:\School_Learning_platform\backend`](file:///E:/School_Learning_platform/backend):

| Command | Underlying Script | Purpose |
|---|---|---|
| `npm run db:check` | `node scripts/check-db.js` | Verifies MySQL connectivity, parameterized SQL execution, and `withTransaction` rollback |
| `npm run migrate` | `node scripts/migrate.js` | Applies pending `001`–`011` migrations with advisory locking & SHA-256 verification |
| `npm run seed` | `node scripts/seed.js` | Runs `001_pilot_school_seed.sql` inside a MySQL transaction |
| `npm run test:tenant` | `node scripts/test-tenant.js` | Verifies cross-school isolation between `PILOT-001` and `PILOT-002` at repository level |

*(Manual rollback instructions for migrations that alter existing tables—such as `002` and `011`—are documented in SQL header comments inside those migration files.)*
