# Permanent Feature-by-Feature Implementation Workflow

> **Authority**: [`Teacher_Interface_implementation_plan.docx`](../../../Teacher_Interface_implementation_plan.docx) Sections 3 & 5  
> **Scope**: Mandatory lifecycle for every future development session on Modules `01`–`10` (and future shared extensions to Module `00`).

---

## 1. Core Operating Rule: One Feature at a Time

An AI coding agent or developer **MUST NOT** implement an entire module in a single sweep, and **MUST NOT** advance automatically to the next feature once a feature finishes. Every single feature ID (`TD-01`, `MC-01`, `TC-01`, etc.) passes sequentially through all **21 steps** (structured into **Tasks A–I**).

---

## 2. The 21-Step Feature Development Process (Mapped to Tasks A–I)

| Phase | Step | Action | Concrete Output / Gate |
| :--- | :--- | :--- | :--- |
| **Task A: Requirement Analysis** | **1** | Requirement analysis | Confirm user objective, actors, edge cases, and non-goals for the single target Feature ID. |
| **Task B: Existing Inspection** | **2** | Read approved feature documentation | Inspect `README.md`, `FEATURES.md`, `API_SPECIFICATION.md`, `DATABASE_AND_DATA_SOURCES.md`, `SECURITY_AND_VALIDATION.md`, and `TASK_BREAKDOWN.md` in the target module folder plus [`DECISIONS_AND_OPEN_QUESTIONS.md`](./DECISIONS_AND_OPEN_QUESTIONS.md). |
| | **3** | Inspect existing implementation | Read actual controllers, services, repositories, validators, routes, middlewares, and tests in `backend/src/` and `backend/test/`. Do not rely on memory. |
| | **4** | Inspect database entities & relationships | Inspect [`001_core_foundation.sql`](../../../backend/src/database/migrations/) and subsequent migrations + live MySQL tables (`SHOW CREATE TABLE`). Never assume columns exist (e.g., `schools.timezone`, `teacher_subject_assignments`). |
| | **5** | Identify reusable services | Reuse `authenticate`, `tenantContext`, `authorizeRole`, `requireTeacherSectionAssignment`, `validate`, `ApiResponse.success`, `AppError`, `withTransaction`, and peer module service interfaces. |
| | **6** | Identify missing capabilities | Explicitly list missing columns, tables, upstream adapters, or open decisions blocking full functionality. |
| **Task C: Technical Design** | **7** | Design data flow | Document `Route -> Middlewares -> Validator -> Controller -> Service -> Repository/Adapters -> MySQL -> Response`. |
| | **8** | Design APIs | Finalize HTTP method, `/api/v1/...` path, params/query/body shapes, status codes, pagination, and envelope payloads. |
| | **9** | Define authorization & validation | Define strict Zod schemas (`.strict()`), RBAC roles, ABAC section/ownership checks, `req.context.schoolId` filtering, and `403` vs `404` behavior. |
| | **10** | Identify files to create or modify | List exact paths under `backend/src/` and `backend/test/`. Flag whether a new sequential migration `NNN_*.sql` is needed. |
| **Task D: Plan Approval** | **11** | Prepare detailed implementation plan | Consolidate Steps 1–10 plus risks and rollback notes into a concise plan. |
| | **12** | Present plan for approval | Present exact scope, schema changes, API contracts, and test plan to the user. |
| | **13** | **Wait for explicit user approval** | **HARD GATE**: Zero application code or migrations may be written before approval. |
| **Task E: Implementation** | **14** | Implement only the approved feature | Write clean ES Modules (`"type": "module"`), parameterized SQL (`mysql2/promise`), composite FKs `(school_id, parent_id)`, and zero duplicate domain tables. Leave unrelated features untouched. |
| **Task F: Explanation** | **15** | Explain the code and execution flow | Walk through every created/modified file, meaningful blocks/functions, DB queries, security guards, and execution flow in beginner-friendly technical detail. |
| **Task G: Verification** | **16** | Run relevant tests | Execute `npm test` plus any targeted unit, integration, DB/migration (`npm run migrate`), and tenant isolation (`npm run test:tenant`) checks. |
| | **17** | Report actual results | Report exact pass/fail/skipped counts, runtime errors, and coverage scope honestly. Never extrapolate or hide stubbed behavior. |
| **Task H: Acceptance** | **18** | Review acceptance criteria | Verify every criterion in `<module>/TESTING_AND_ACCEPTANCE.md` and `FEATURES.md` against actual runtime evidence. |
| **Task I: Closure** | **19** | Update documentation | Update `<module>/DEVELOPMENT_STATUS.md`, API docs (if refined), and `DECISIONS_AND_OPEN_QUESTIONS.md` if decisions closed. |
| | **20** | Update progress tracker | Update [`PROGRESS_TRACKER.md`](./PROGRESS_TRACKER.md) (Documentation, Implementation, Test statuses accurately). |
| | **21** | **Wait for next instruction** | **STOP**: Summarize completed feature, residual gaps, and await user command for the next Feature ID. |

---

## 3. Non-Negotiable Engineering Guardrails

1. **No Unapproved Dependencies**: Do not add NPM packages (e.g., Socket.IO, S3 SDK, BullMQ, ORMs) without explicit justification tied to the approved feature and user sign-off.
2. **No Duplicate Domain Masters**: Modules `01` (Dashboard) and `07` (Analytics) never copy master entities; Module `09` shares `content_items` and `media_assets` with Module `04`; Module `08` never duplicates Module `05` classroom questions/chat.
3. **Strict Multi-Tenant SQL Discipline**: Every new table MUST have `school_id BIGINT UNSIGNED NOT NULL`, composite `UNIQUE (school_id, id)` if referenced by children, composite FKs to parent `(school_id, parent_id)`, and `WHERE school_id = ?` in every query.
4. **Honest Status Discipline**: Code generated without executed passing tests, explanation, and acceptance review is **NOT `Completed`** — use `Explanation Pending`, `Testing`, or `Acceptance Pending` accurately.

---

## 4. Definition of Done (DoD) for Every Feature

A feature moves to `Completed` in [`PROGRESS_TRACKER.md`](./PROGRESS_TRACKER.md) **only when ALL 11 criteria hold**:

- [ ] Approved feature requirements satisfied cleanly.
- [ ] Code conforms to Modular Monolith layer & `ADR-001`–`ADR-005` standards.
- [ ] MySQL schema changes (if any) applied sequentially via `migrator.js` with composite tenant FKs.
- [ ] Zod strict validation and envelope serialization (`ApiResponse.success` / `AppError`) verified.
- [ ] JWT authentication, RBAC role allowlist, ABAC section/resource ownership, and cross-school isolation (`schoolId`) tested negatively (`401`/`403`/`404`).
- [ ] All error paths (`400`, `401`, `403`, `404`, `409`, dependency degradation) handled explicitly.
- [ ] Unit, API integration, and DB tests executed after the final edit with zero unacknowledged failures.
- [ ] Line-level/block-level code & execution flow explanation delivered (Task F).
- [ ] Module `DEVELOPMENT_STATUS.md` and `API_SPECIFICATION.md` / `DATABASE_AND_DATA_SOURCES.md` synced.
- [ ] Acceptance criteria checklist verified and signed off (Task H).
- [ ] [`PROGRESS_TRACKER.md`](./PROGRESS_TRACKER.md) updated with verified status and test evidence.
