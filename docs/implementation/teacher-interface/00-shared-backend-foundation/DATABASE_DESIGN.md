# Module 00 — Shared Database Design & Migration Strategy

> **Baseline DDL**: [`001_core_foundation.sql`](../../../../backend/src/database/migrations/001_core_foundation.sql)  
> **Seed Script**: [`001_pilot_school_seed.sql`](../../../../backend/src/database/seeds/001_pilot_school_seed.sql)  
> **Cross-Reference**: Full column definitions for all 8 live MySQL tables are verified in [`DATABASE_REFERENCE.md`](../DATABASE_REFERENCE.md).

---

## 1. Core Foundation Entity Relationships (`001_core_foundation.sql`)

```mermaid
erDiagram
    schools ||--o{ academic_years : "has"
    schools ||--o{ classes : "has"
    schools ||--o{ subjects : "has"
    schools ||--o{ users : "has"
    schools ||--o{ sections : "scopes"
    schools ||--o{ teacher_assignments : "scopes"
    classes ||--o{ sections : "composite (school_id, class_id)"
    academic_years ||--o{ sections : "composite (school_id, academic_year_id)"
    users ||--o{ teacher_assignments : "composite (school_id, teacher_id)"
    sections ||--o{ teacher_assignments : "composite (school_id, section_id)"
```

### Mandatory Tenant Integrity Pattern
All child tables define compound foreign keys `(school_id, parent_id)` referencing `(school_id, id)` on the parent table (`uq_academic_year_school_id`, `uq_classes_school_id`, `uq_sections_school_id`, `uq_subjects_school_id`, `uq_users_school_id`). Attempting to insert a `teacher_assignments` row linking School 1's teacher to School 3's section raises an InnoDB foreign-key constraint error automatically.

---

## 2. Database Access Primitives (`src/core/database/`)

| File | Responsibility | Rules for Future Modules |
| :--- | :--- | :--- |
| [`pool.js`](../../../../backend/src/core/database/pool.js) | Exports `pool` (MySQL2 connection pool, limit 10), `checkDatabaseConnection()`, `closeDatabasePool()` | Never create per-request connections manually without releasing in `finally` |
| [`query.js`](../../../../backend/src/core/database/query.js) | Exports `executeQuery(sql, params)` & `executeMutation(sql, params)` | Always use `?` placeholders; never interpolate strings into SQL |
| [`transaction.js`](../../../../backend/src/core/database/transaction.js) | Exports `withTransaction(async (conn) => ...)` wrapping `BEGIN`, `COMMIT`, `ROLLBACK` | Required for all multi-table atomic mutations (publishing, grading, enrollment batches, message creation) |
| [`base.repository.js`](../../../../backend/src/core/database/base.repository.js) | Enforces `schoolId` regex `/^[1-9]\d*$/`, `WHERE school_id = ?`, pagination bounds (`limit <= 100`, `offset >= 0`) | Restricted to `ALLOWED_TABLES` (`academic_years`, `classes`, `sections`, `subjects`, `users`, `teacher_assignments`). Multi-table joins use `executeQuery` directly (`dashboard.repository.js`) |

---

## 3. Migration & Seeding Governance (`migrator.js`)

1. **Distributed Locking**: [`migrator.js`](../../../../backend/src/database/migrator.js) acquires `SELECT GET_LOCK('school_learning_platform_migrations', 10)` so concurrent process starts cannot double-apply DDL.
2. **Checksum Immutability**: Every executed `.sql` file stores a 64-char SHA-256 hash in `schema_migrations.checksum`. **Rule**: Never edit an already-applied migration (`001_core_foundation.sql`); always add `002_*.sql`, `003_*.sql`, etc.
3. **Seed Ordering**: [`001_pilot_school_seed.sql`](../../../../backend/src/database/seeds/001_pilot_school_seed.sql) seeds schools -> academic year -> classes -> subjects -> sections -> users -> `teacher_assignments` in dependency order (fixed in Session 001 so `sections` precedes `teacher_assignments`).

---

## 4. Schema Extensions (Applied vs Planned)

| Status | Target Table / New Table | Trigger Module | Decision Reference |
| :--- | :--- | :--- | :--- |
| **Applied (`002_schools_timezone.sql`)** | `ALTER TABLE schools ADD COLUMN timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata' AFTER address` + `dateStrings: ["DATE"]` in `pool.js` | Module `01` / `03` | `DOQ-007` (Resolved) |
| **Planned (Not Migrated)** | `users.role` enum extension + `curriculum_*` tables | Module `04` / `09` | `DOQ-011` |
| **Planned (Not Migrated)** | `users.token_version` or `auth_sessions` | Module `10` | `DOQ-018` |
| **Planned (Not Migrated)** | `notifications`, `notification_deliveries`, `media_assets` | Modules `04`, `08`, `09` | `DOQ-013`, `DOQ-019` |
