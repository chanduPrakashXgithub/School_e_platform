# Project Context & Architectural Baseline

> **Primary References**: [`_Project_Overview_.docx`](../../../_Project_Overview_.docx), [`School_Learning_Platform_Project_Brief_and_Teacher_Interface_HLD_v1.0.docx`](../../../School_Learning_Platform_Project_Brief_and_Teacher_Interface_HLD_v1.0.docx), [`Teacher_Interface_implementation_plan.docx`](../../../Teacher_Interface_implementation_plan.docx), [`BACKEND_DEVELOPMENT_MASTER_PLAN.md`](../../../backend/docs/BACKEND_DEVELOPMENT_MASTER_PLAN.md), [`backend/package.json`](../../../backend/package.json)

---

## 1. Product Vision & Educational Philosophy

The **School Learning Platform** is an Intelligent School Learning Ecosystem built around a concept-driven educational mandate:

> *"Don't just measure whether a student completed a lesson. Understand whether the student learned the concept, identify what the student is struggling with, and help the teacher decide what to do next."*

Rather than storing static PDF documents or tracking binary video/page completion, the platform models structured, block-based lessons (`content_blocks`), immutable published versions (`lesson_versions`), real-time classroom checks, concept-linked assessments, and evidence-backed analytics across five ecosystem pillars:

1. **Centralized Academic Curriculum & Content Repository** (Subject/Content Admin approved building blocks).
2. **Digital Classroom Teaching & Lesson Delivery** (Teaching Studio 5-stage lessons + WebSocket Live Classroom).
3. **Student Personalized Learning & Exploration** (Previous class revision, current class learning, teacher-unlocked future advancement, and modality switching such as visual models or simpler analogies).
4. **Continuous Assessment & Evaluation** (Teacher-owned assessments, 12 question types, rubrics, auto/manual grading).
5. **Shared Learning Intelligence** (Transparent, evidence-backed mastery and intervention queues).

Initial pilot scope targets **one pilot school** (`PILOT-001`, Classes `1`–`10`, Sections `A` & `B`, `5` core subjects: `MATH`, `SCI`, `ENG`, `SOC`, `CS`) on a **multi-tenant database architecture** verified with a second test school (`TEST-002`).

---

## 2. Platform Personas & Separation of Concerns

| Persona | Auth Role Status in `001_core_foundation.sql` | Interface & Authoritative Responsibilities | Strict Boundaries |
| :--- | :--- | :--- | :--- |
| **Teacher** | Implemented (`TEACHER`) | Lesson authoring in Teaching Studio, Live Classroom delivery, assessment authoring & grading, roster inspection, analytics review, school messaging. | Cannot create/modify school master structures, student enrollments, official school attendance authority, or approved curriculum master libraries (`content_items` unless submitted for review). Scoped strictly to assigned sections and same `school_id`. |
| **Student** | Enum exists (`STUDENT`); endpoints not yet implemented | Consumes published lessons, joins Live Classroom sessions, attempts published assessments, reviews released results, explores adaptive explanations. | Cannot view teacher-only speaker notes, unpublished drafts, un-released grades, or other students' data. |
| **School Administrator** | Implemented (`SCHOOL_ADMIN`) | Manages institutional setup, academic years, classes, sections, student enrollments, teacher assignments, school calendar, and school announcements. | Decoupled from subject curriculum authoring; currently bypasses teacher section-assignment ABAC in [`authorize.middleware.js`](../../../backend/src/middlewares/authorize.middleware.js) / [`teacher-assignment.middleware.js`](../../../backend/src/middlewares/teacher-assignment.middleware.js). |
| **Content / Subject Administrator** | Concept in HLD (`_Project_Overview_.docx`); **not yet in `users.role` ENUM** | Manages centralized curriculum (`Units -> Chapters -> Topics -> Objectives`), approved `content_items`, and approved question banks per subject. | Cannot alter school rosters or enrollments. Requires future `users.role` or permission model extension (flagged in [`DECISIONS_AND_OPEN_QUESTIONS.md`](./DECISIONS_AND_OPEN_QUESTIONS.md)). |

---

## 3. Standardized Academic Hierarchy

Across all modules and design documents, the academic hierarchy is defined as:

```text
School (schools)
  └── Academic Year (academic_years, e.g., 2026-2027)
        └── Class (classes, Grades 1–10)
              └── Section (sections, e.g., Class 5 Section A)
                    ├── Student Enrollments (planned Module 02: student_enrollments)
                    ├── Teacher Assignments (teacher_assignments; subject binding planned)
                    └── Subject (subjects: MATH, SCI, ENG, SOC, CS)
                          └── Unit ─▶ Chapter ─▶ Topic (curriculum hierarchy: schema not yet migrated)
                                └── Lesson (Teaching Studio 5-stage structured document)
```

**Verified Baseline Gap**: Only the first five levels (`schools`, `academic_years`, `classes`, `sections`, `subjects`) plus `users` and `teacher_assignments` exist in [`001_core_foundation.sql`](../../../backend/src/database/migrations/001_core_foundation.sql). Curriculum (`units`, `chapters`, `topics`, `learning_objectives`) and `student_enrollments` do not yet exist in MySQL.

---

## 4. Technical Stack: Design Baselines vs. Verified Implementation Reality

Early HLD and Design Documents left several stack choices marked **TBC** (TypeScript vs JS, Prisma/Kysely/Knex vs raw SQL, PostgreSQL originally considered before MySQL confirmation, UUID `public_id`s, Joi validation). **Module 0 and Module 1 established the concrete implementation baseline in [`backend/`](../../../backend/)**:

| Technical Dimension | Early HLD / Design Docs Baseline | Verified Existing Codebase Baseline ([`backend/package.json`](../../../backend/package.json)) | Guidance for Future Modules |
| :--- | :--- | :--- | :--- |
| **Language / Module System** | Node.js (Express; some TS folder examples in Design Docs) | **Plain JavaScript ES Modules** (`"type": "module"`, Node.js `v24.12.0` runtime) | Continue with clean ES Modules (`.js`) unless explicit migration to TypeScript is approved. |
| **HTTP Framework** | Express.js (`/api/v1`) | **Express `^5.3.0`** (native async error rejection propagation supported in Express 5) | Use Express 5 sub-routers mounted in [`src/routes/v1/index.js`](../../../backend/src/routes/v1/index.js). |
| **Database Engine** | MySQL 8.0+ (InnoDB, `utf8mb4`) | **MySQL 8.4** (`school_learning_platform`), InnoDB, `utf8mb4_unicode_ci` | Mandatory; preserve composite `(school_id, id)` unique/FK isolation patterns. |
| **DB Access Layer** | Kysely / Knex / Prisma (TBC) | **`mysql2` `^3.24.6` parameterized prepared SQL** + `BaseRepository` + `withTransaction` | Continue raw parameterized SQL via [`query.js`](../../../backend/src/core/database/query.js) / [`transaction.js`](../../../backend/src/core/database/transaction.js); do not introduce an ORM without ADR approval. |
| **Primary Keys & IDs** | `BIGINT UNSIGNED` PK + `public_id CHAR(36)` in Studio/Assess/Analytics specs | **`BIGINT UNSIGNED AUTO_INCREMENT` only**, serialized to JSON **strings**; Zod validates positive integer strings `/^[1-9]\d*$/` (NO `public_id` in `001_core_foundation.sql`) | **Decision Required (`DOQ-005`)**: Align on numeric `BIGINT` string IDs or add `public_id CHAR(36)` selectively for external URLs. |
| **Validation** | Zod or Joi (Design Docs mention Zod/Joi examples) | **Zod `^4.6.7`** wrapped by [`validate.middleware.js`](../../../backend/src/middlewares/validate.middleware.js) | Always define `.strict()` Zod schemas per route (`{ body, query, params }`) and read `req.validated`. |
| **Auth & Passwords** | Existing Platform Auth + `JWT` | **HS256 `jsonwebtoken` `^9.0.3`** (default `15m`) + **`bcrypt` `^6.0.0`** (`12` salt rounds in seed/scripts) + DB active check | Reuse [`authenticate.middleware.js`](../../../backend/src/middlewares/authenticate.middleware.js); never build a second auth service. |
| **Security & CORS** | Helmet, CORS, Rate Limiting | **`helmet` `^8.3.0`**, **`cors` `^2.8.6`**; rate limiting **not yet installed** | Preserve middleware chain; add rate-limiting as foundation extension when hardening `/auth/login`. |
| **Testing** | Jest / Supertest mentioned in Design Docs | **Node.js built-in runner (`node:test` + `node:assert/strict`)** with ephemeral HTTP servers | Follow existing `node:test` convention in [`backend/test/`](../../../backend/test/). |
| **Real-Time / Storage / Queues** | Socket.IO or `ws`, S3/GCS, Redis + BullMQ (TBC) | **None installed yet** (justified only starting in Modules 05, 04/09/10, and async jobs) | Introduce only at the feature step that genuinely requires them, per [`Teacher_Interface_implementation_plan.docx`](../../../Teacher_Interface_implementation_plan.docx). |

---

## 5. Inventory of Existing Source Documents & Repository Documentation

### Root Design Artifacts (`E:\School_Learning_platform\`)
- [`Teacher_Interface_implementation_plan.docx`](../../../Teacher_Interface_implementation_plan.docx) — **Master Backlog & Methodology**: Defines Modules 0–10 order, Feature IDs (`F0.1`–`F0.13`, `TD-01`–`PS-10`), 9-task lifecycle (`Task A`–`Task I`), status taxonomy, and permanent rules.
- [`_Project_Overview_.docx`](../../../_Project_Overview_.docx) & [`School_Learning_Platform_Complete_Project_Overview_HLD_v1.0.pdf`](../../../School_Learning_Platform_Complete_Project_Overview_HLD_v1.0.pdf) — Full platform vision, 5 pillars, entity ownership matrix, TBC stack register.
- [`School_Learning_Platform_Project_Brief_and_Teacher_Interface_HLD_v1.0.docx`](../../../School_Learning_Platform_Project_Brief_and_Teacher_Interface_HLD_v1.0.docx) & [`.pdf`](../../../School_Learning_Platform_Project_Brief_and_Teacher_Interface_HLD_v1.0.pdf) — Teacher interface HLD and 10-module boundaries.
- [`Teacher_Dashboard_Complete_Design_Document_v1.0.docx`](../../../Teacher_Dashboard_Complete_Design_Document_v1.0.docx) — Deep PRD, screens, counting rules, and full P0/P1 API contracts for Module 01.
- [`My_Classes_and_Students_Complete_Design_Document_v1.0.docx`](../../../My_Classes_and_Students_Complete_Design_Document_v1.0.docx) — Full PRD, privacy safeguarding, search rules, and API specs for Module 02.
- [`Teacher_Timetable_and_Calendar_Complete_Design_Document_v1.0.docx`](../../../Teacher_Timetable_and_Calendar_Complete_Design_Document_v1.0.docx) — Full PRD, date/timezone logic, recurrence vs exceptions, and API specs for Module 03.
- [`SCHOOL LEARNING PLATFORM.docx`](../../../SCHOOL%20LEARNING%20PLATFORM.docx) (~27,249 lines extracted) — Consolidated deep HLD/LLD/MySQL/API/AC specs for **Teaching Studio**, **Live Classroom (v1 and v2)**, **Assessment Management**, **Performance & Learning Analytics**, **Communication & Notifications**, **Teaching Resources**, **Teacher Profile & Settings**, and cross-module **Closure Decisions**. *(Note: temporary lock file `~$HOOL LEARNING PLATFORM.docx` also exists in root.)*

### Existing Backend Documentation (`E:\School_Learning_platform\backend\docs\`)
- [`BACKEND_DEVELOPMENT_MASTER_PLAN.md`](../../../backend/docs/BACKEND_DEVELOPMENT_MASTER_PLAN.md)
- [`BACKEND_DEVELOPMENT_PROGRESS.md`](../../../backend/docs/BACKEND_DEVELOPMENT_PROGRESS.md)
- [`BACKEND_TECHNICAL_DECISIONS.md`](../../../backend/docs/BACKEND_TECHNICAL_DECISIONS.md) (`ADR-001` through `ADR-005`)
- [`modules/MODULE_0_SHARED_BACKEND_FOUNDATION/`](../../../backend/docs/modules/MODULE_0_SHARED_BACKEND_FOUNDATION/MODULE_0_OVERVIEW.md) (`F0.2`–`F0.13` specs + `audit/` reports)
- [`modules/MODULE_1_TEACHER_DASHBOARD/`](../../../backend/docs/modules/MODULE_1_TEACHER_DASHBOARD/MODULE_1_OVERVIEW.md) (6 files covering architecture, contracts, sequence, mapping)
- [`modules/module-02-my-classes-and-students.md`](../../../backend/docs/modules/module-02-my-classes-and-students.md) & [`modules/MODULE_2_MY_CLASSES_AND_STUDENTS/MODULE_2_IMPLEMENTATION_PLAN.md`](../../../backend/docs/modules/MODULE_2_MY_CLASSES_AND_STUDENTS/MODULE_2_IMPLEMENTATION_PLAN.md) (detailed SQL/API plan & index stub pointing to `module-02-my-classes-and-students.md`).
