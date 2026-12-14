# Database Reference & Entity Ownership Matrix

> **Live Engine**: MySQL `8.4` (`school_learning_platform`), InnoDB, `utf8mb4_0900_ai_ci`  
> **Baseline Migration**: [`001_core_foundation.sql`](../../../backend/src/database/migrations/001_core_foundation.sql) (verified identical to live MySQL `SHOW CREATE TABLE` output)  
> **Migration Engine**: [`src/database/migrator.js`](../../../backend/src/database/migrator.js) (`GET_LOCK('school_learning_platform_migrations', 10)` + SHA-256 checksum ledger)

---

## 1. Multi-Tenant Relational Isolation Rules (`ADR-002`)

1. **Every tenant-owned table MUST carry `school_id BIGINT UNSIGNED NOT NULL`.**
2. **Parent tables MUST declare composite unique keys `UNIQUE (school_id, id)`** so child tables can reference both columns together.
3. **Child tables MUST enforce composite foreign keys** `FOREIGN KEY (school_id, parent_id) REFERENCES parent(school_id, id)` — making cross-school links physically impossible in InnoDB.
4. **All queries MUST filter explicitly by `school_id = ?`** derived from `req.context.schoolId`.
5. **Repository Allowlist Constraint**: [`src/core/database/base.repository.js`](../../../backend/src/core/database/base.repository.js) restricts generic `BaseRepository` calls (`findById`, `findAll`, `count`) to `ALLOWED_TABLES`:
   - `academic_years`, `classes`, `sections`, `subjects`, `users`, `teacher_assignments`.
   - New module repositories extending `BaseRepository` either must append new approved tables to `ALLOWED_TABLES` (inside an approved migration task) or execute domain-specific parameterized queries via `executeQuery`/`executeMutation` directly with explicit `school_id = ?` scoping.

---

## 2. Verified Live Schema Baseline (8 Tables Only)

The tables below exist in live MySQL `school_learning_platform` today:

### 2.1 `schools`
| Column | Type | Null / Default | Notes & Constraints |
| :--- | :--- | :--- | :--- |
| `id` | `bigint unsigned` | `NOT NULL AUTO_INCREMENT` | `PRIMARY KEY` (`1` = Pilot School `PILOT-001`, `3` = Test School B `TEST-002`) |
| `name` | `varchar(150)` | `NOT NULL` | Institutional name |
| `code` | `varchar(50)` | `NOT NULL` | `UNIQUE KEY uq_schools_code` |
| `email` | `varchar(255)` | `NULL` | Optional contact email |
| `phone` | `varchar(20)` | `NULL` | Optional contact phone |
| `address` | `text` | `NULL` | Optional address |
| `timezone` | `varchar(64)` | `NOT NULL DEFAULT 'Asia/Kolkata'` | IANA school timezone (`002_schools_timezone.sql`; resolves `DOQ-007`) |
| `is_active` | `tinyint(1)` | `NOT NULL DEFAULT 1` | Checked on every request by `authenticate` |
| `created_at` / `updated_at` | `timestamp` | `CURRENT_TIMESTAMP` | `updated_at ON UPDATE CURRENT_TIMESTAMP` |

> **Migration Note (`DOQ-007` Resolved / Sequencing Shift)**: Migration [`002_schools_timezone.sql`](file:///E:/School_Learning_platform/backend/src/database/migrations/002_schools_timezone.sql) added `schools.timezone` (`VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata'`), and [`pool.js`](file:///E:/School_Learning_platform/backend/src/core/database/pool.js) configures `dateStrings: ["DATE"]` so SQL `DATE` values serialize as exact `YYYY-MM-DD` strings. Because `002` is now assigned to `schools_timezone`, future Module 02 (`My Classes & Students`) migrations must start at `003_*` instead of `002_*`.

### 2.2 `academic_years`
- **Columns**: `id` (`bigint unsigned PK`), `school_id` (`bigint unsigned NOT NULL`), `name` (`varchar(50)`), `start_date` (`date`), `end_date` (`date`), `is_current` (`tinyint(1) DEFAULT 0`), `created_at` (`timestamp`).
- **Keys & Checks**: `UNIQUE uq_academic_year_school_id (school_id, id)`, `UNIQUE uq_academic_year_name (school_id, name)`, `INDEX idx_academic_year_school (school_id)`, `FK fk_academic_years_school`, `CHECK (end_date > start_date)`.
- **Live Seed**: `id=1` (`school_id=1`, `2026-2027`, `is_current=1`).

### 2.3 `classes`
- **Columns**: `id`, `school_id`, `name` (`varchar(50)`), `display_order` (`int`), `created_at`.
- **Keys**: `UNIQUE uq_classes_school_id (school_id, id)`, `UNIQUE uq_classes_school_name (school_id, name)`, `UNIQUE uq_classes_display_order (school_id, display_order)`, `FK fk_classes_school`.
- **Live Seed**: Classes `1`–`10` in Pilot School.

### 2.4 `sections`
- **Columns**: `id`, `school_id`, `class_id`, `academic_year_id`, `name` (`varchar(50)`), `created_at`.
- **Keys**: `UNIQUE uq_sections_school_id (school_id, id)`, `UNIQUE uq_sections_class_year_name (school_id, class_id, academic_year_id, name)`, composite FKs `fk_sections_academic_year (school_id, academic_year_id)` and `fk_sections_class (school_id, class_id)`, plus `fk_sections_school`.
- **Live Seed**: Sections `A` and `B` per class (`20` sections) in `2026-2027`.

### 2.5 `subjects`
- **Columns**: `id`, `school_id`, `name` (`varchar(100)`), `code` (`varchar(30)`), `created_at`.
- **Keys**: `UNIQUE uq_subjects_school_id (school_id, id)`, `UNIQUE uq_subjects_school_code (school_id, code)`, `FK fk_subjects_school`.
- **Live Seed**: `MATH`, `SCI`, `ENG`, `SOC`, `CS`.

### 2.6 `users`
- **Columns**: `id`, `school_id`, `name` (`varchar(150)`), `email` (`varchar(255)`), `password_hash` (`varchar(255)`), `role` (`enum('SCHOOL_ADMIN','TEACHER','STUDENT')`), `is_active` (`tinyint(1) DEFAULT 1`), `last_login_at` (`datetime NULL`), `created_at`, `updated_at`.
- **Keys**: `UNIQUE uq_users_school_id (school_id, id)`, `UNIQUE uq_users_school_email (school_id, email)`, `INDEX idx_users_school_role`, `INDEX idx_users_school_active`, `FK fk_users_school`.
- **Live Seed**: `id=1` Admin, `id=2` Admin, `id=3` Teacher (`school_id=1`). **`0` students.**
- **Gap**: `role` ENUM does not include `CONTENT_ADMIN` (needed if centralized Content Admin interface lives in the same `users` table; see `DOQ-011`).

### 2.7 `teacher_assignments`
- **Columns**: `id`, `school_id`, `teacher_id`, `section_id`, `is_active` (`tinyint(1) DEFAULT 1`), `start_date` (`date NULL`), `end_date` (`date NULL`), `created_at`.
- **Keys & Checks**: `UNIQUE uq_teacher_section (school_id, teacher_id, section_id)`, indexes `idx_teacher_assignment_lookup (school_id, teacher_id, section_id, is_active)` and `idx_section_assignment_lookup (school_id, section_id, is_active)`, composite FKs `fk_teacher_assignments_section` and `fk_teacher_assignments_teacher`, `CHECK chk_teacher_assignment_dates (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)`.
- **Live Seed**: `id=1` (`school_id=1`, `teacher_id=3`, `section_id=1`, `is_active=1`).
- **Critical Gap (`DOQ-008`)**: **No `subject_id` column and no `assignment_role` column.** Because `uq_teacher_section (school_id, teacher_id, section_id)` allows only one row per `(teacher, section)`, subject-level teacher scoping requires either a separate `teacher_subject_assignments` table (proposed in `module-02-my-classes-and-students.md`) or altering `teacher_assignments` + its unique key.

### 2.8 `schema_migrations`
- **Columns**: `id`, `version` (`varchar(100) UNIQUE`), `filename` (`varchar(255)`), `checksum` (`char(64)` SHA-256), `applied_at` (`timestamp`).

---

## 3. Schema Convention Discrepancies (Existing vs. Planned Modules 04–10)

| Convention | Live `001_core_foundation.sql` | Detailed Specs in `SCHOOL LEARNING PLATFORM.docx` (Modules 04–07) | Action Needed |
| :--- | :--- | :--- | :--- |
| **External Entity Identifiers** | Numeric `id` (`BIGINT UNSIGNED`) serialized as strings (`"1"`). **No `public_id` columns.** | Proposes `public_id CHAR(36) NOT NULL UNIQUE` alongside `id BIGINT UNSIGNED` on tables such as `lessons`, `assessments`, `classroom_sessions`. | **Resolve `DOQ-005`**: Decide whether new modules expose stringified `id` (matching Module 0/1/2) or adopt dual `id` + `public_id CHAR(36)` externally. |
| **Temporal Precision** | `TIMESTAMP` (`created_at`/`updated_at`) and `DATETIME` (`last_login_at`). | Studio, Live Classroom, Assessments propose `DATETIME(3) UNSIGNED`/millisecond UTC timestamps for ordering & concurrency. | Standardize UTC `DATETIME(3)` for high-frequency events (Live Classroom, Assessments) while preserving `TIMESTAMP` compatibility (`DOQ-006`). |
| **JSON Column Usage** | Zero JSON columns in `001_core_foundation.sql`. | Polymorphic lesson blocks, slide elements, question option configs, quiz answers, and teacher preferences use MySQL `JSON`. | Permitted ONLY for polymorphic payloads/UI preferences; relational keys (`school_id`, `section_id`, `lesson_id`, `version_id`) MUST remain indexed relational columns. |

---

## 4. Platform-Wide Entity Ownership & Consumption Matrix

To prevent duplicate master tables across modules, every domain entity has **one authoritative owner**:

| Domain Entity Group | Authoritative Owner Module / Domain | Authoritative Tables (Existing vs Planned) | Consumers (Read-Only / Reference Only) | Anti-Duplication Rule |
| :--- | :--- | :--- | :--- | :--- |
| **Schools, Academic Years, Users** | **Module 00** (Shared Foundation / School Admin) | `schools`, `academic_years`, `users` *(Live)* | All Modules `01`–`10` | Never clone tenant or identity tables inside feature modules. |
| **Classes, Sections, Subjects** | **Module 00** (Class & Subject Master) | `classes`, `sections`, `subjects` *(Live)* | Modules `01`–`09` | Teacher modules never mutate structural master tables. |
| **Teacher Assignments & Subject Scope** | **Module 00** + Planned `02` extension | `teacher_assignments` *(Live)*; `teacher_subject_assignments` *(Planned Mod 02)* | Modules `01`–`09` | Do not create per-module assignment tables. |
| **Students & Section Enrollments** | **Module 02** / Shared Student Mgmt | `student_profiles`, `student_enrollments` *(Planned `003_students_and_enrollments.sql`, shifted from `002`)* | Modules `01`, `02`, `05`, `06`, `07`, `08` | Module 02 exposes teacher-facing read APIs; future Student/Admin modules share the same tables. |
| **Curriculum Hierarchy & Objectives** | **External Shared Curriculum (ACMS)** *(Missing in repo)* | `curriculum_units`, `curriculum_chapters`, `curriculum_topics`, `learning_objectives` *(Not yet planned in SQL)* | Modules `02`, `04`, `06`, `07`, `09` | Do not invent conflicting topic tables independently per module (`DOQ-011`). |
| **Weekly Timetable & School Calendar** | **Module 03** / School Scheduling Owner | `timetable_entries`, `timetable_exceptions`, `calendar_events` *(Planned)* | Modules `01`, `03`, `04`, `05` | Teacher Timetable does not duplicate school calendar or Studio schedules. |
| **Lessons, Stages, Blocks, Slides & Versions** | **Module 04** (Teaching Studio) | `lessons`, `lesson_versions`, `lesson_stages`, `lesson_blocks`, `presentations`, `presentation_slides`, `slide_elements`, `lesson_schedules`, `lesson_edit_locks` *(Planned)* | Modules `01`, `03`, `05`, `07`, `09` | Live Classroom pins `lesson_version_id`; never copies mutable lesson drafts. |
| **Reusable Content & Media Assets** | **Shared Content & Media Domain** (Shared by **Module 04** & **Module 09**) | `content_items`, `content_item_versions`, `media_assets`, `lesson_block_resource_refs`; Mod 09 adds `teacher_resource_collections`, `teacher_resource_favorites`, `resource_review_requests` *(Planned)* | Modules `04`, `06`, `09`, `10` | Module 09 must NOT build a second media/content master. |
| **Live Sessions, Polls, Questions, Chat** | **Module 05** (Live Classroom) | `classroom_sessions`, `classroom_session_participants`, `classroom_session_events`, live snapshot/state, polls/activities, `classroom_questions`, `classroom_chat_messages` *(Planned; reconcile v1/v2)* | Modules `01`, `03`, `07` | Live classroom doubts/chat remain in Module 05 — NOT duplicated into Module 08 Messaging. |
| **Official Student Attendance** | **External Attendance Owner** *(Missing in repo)* | `attendance_sessions`, `attendance_records` *(Not yet planned)* | Modules `02`, `05` (emits join signals), `07` (analytics reads) | Live Classroom participation telemetry does NOT overwrite official daily attendance directly. |
| **Assessments, Questions, Submissions, Grades** | **Module 06** (Assessment Management) | `assessments`, `assessment_versions`, `assessment_questions`, `assessment_question_versions`, `assessment_assignments`, `assessment_attempts`, `assessment_responses`, `assessment_grades`, `assessment_results`, `assessment_rubrics` *(Planned)* | Modules `01`, `02`, `05` (linked launch), `07` | Analytics never duplicates raw student grades or question responses. |
| **Analytics & Mastery Metrics** | **Module 07** (Performance & Analytics Engine) | Derived queries + optional `analytics_metric_definitions`, `analytics_metric_snapshots`, `analytics_refresh_jobs`, `analytics_audit_logs` *(Planned)* | Modules `01`, `02` | Read-only derived projections citing underlying evidence counts. |
| **Notifications & School Messaging** | **Shared Notification Service + Module 08** | `notifications`, `notification_deliveries`, `communication_conversations`, `communication_participants`, `communication_messages`, `announcements` *(Planned)* | Modules `01`, `08`, `10` (`notification_preferences`) | Module 01 `/alerts` reads `notifications` via `notification.adapter.js`; does not store alerts separately. |
| **Teacher Profile Extensions & Preferences** | **Module 10** (Profile & Settings) + User Auth (`00`) | `teacher_profiles`, `user_preferences`, `teacher_profile_audit` *(Planned; absorbs deferred `TD-08`)* | Modules `01`, `08`, `10` | Core `email`/`role`/`is_active` remain governed by `users` (`Module 00`). |
