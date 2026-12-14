# Teacher Interface — Backend Implementation Documentation System

> **Repository**: [Intelligent_school_learning_platform_backend](https://github.com/chanduPrakashXgithub/Intelligent_school_learning_platform_backend)  
> **Local Workspace**: `E:\School_Learning_platform`  
> **Backend Runtime Path**: [`backend/`](../../../backend/)  
> **Primary Backend Stack**: Node.js (`v24.12.0` / ESM `"type": "module"`), Express `^5.3.0`, MySQL `8.4` (`mysql2` `^3.24.6`), Zod `^4.6.7`, `jsonwebtoken` `^9.0.3`, `bcrypt` `^6.0.0`, `node:test`  
> **Documentation Status**: Comprehensive baseline complete (Modules `00`–`10`)  
> **Current Implementation Focus**: Module 01 (`teacher-dashboard`) hardening & dependency readiness, followed by Module 02 (`my-classes-and-students`)

---

## 1. Purpose of This Documentation System

This directory is the unified, repository-grounded implementation knowledge base for the **School Learning Platform — Teacher Interface** backend. It consolidates and reconciles:

1. **Verified Code & Live Database State** inside [`backend/src/`](../../../backend/src/), [`backend/test/`](../../../backend/test/), [`backend/scripts/`](../../../backend/scripts/), and the live MySQL 8.4 schema (`school_learning_platform`).
2. **Existing Module 0–2 Engineering Documentation** inside [`backend/docs/`](../../../backend/docs/) (preserved untouched).
3. **Master Roadmap & Architecture Baselines** in [`Teacher_Interface_implementation_plan.docx`](../../../Teacher_Interface_implementation_plan.docx), [`_Project_Overview_.docx`](../../../_Project_Overview_.docx), [`School_Learning_Platform_Project_Brief_and_Teacher_Interface_HLD_v1.0.docx`](../../../School_Learning_Platform_Project_Brief_and_Teacher_Interface_HLD_v1.0.docx), and the module-specific Complete Design Documents and [`SCHOOL LEARNING PLATFORM.docx`](../../../SCHOOL%20LEARNING%20PLATFORM.docx).

Every claim separates **Existing Implemented**, **Approved Planned**, **Proposed Recommendation**, and **Unresolved Decision** so future feature-by-feature development sessions can plan, verify, implement, and test one feature at a time without duplicating tables, drifting from security guarantees, or falsely assuming stubbed services are live.

---

## 2. Source-of-Truth Precedence

When documents conflict (for example, Module numbering, TypeScript/Prisma vs ES Modules/`mysql2`, or Live Classroom schema versions), this system follows strict precedence:

1. **Approved Architectural Decisions & Implementation Roadmap** ([`Teacher_Interface_implementation_plan.docx`](../../../Teacher_Interface_implementation_plan.docx), [`BACKEND_TECHNICAL_DECISIONS.md`](../../../backend/docs/BACKEND_TECHNICAL_DECISIONS.md)).
2. **Verified Existing Implementation & Live MySQL Schema** ([`backend/src/`](../../../backend/src/) and `001_core_foundation.sql`).
3. **Verified Backend Module Plans & Audits** ([`backend/docs/`](../../../backend/docs/)).
4. **Module Design Specifications** (`*_Complete_Design_Document_v1.0.docx`, [`SCHOOL LEARNING PLATFORM.docx`](../../../SCHOOL%20LEARNING%20PLATFORM.docx)).
5. **Explicitly Labeled Proposals & Open Questions** ([`DECISIONS_AND_OPEN_QUESTIONS.md`](./DECISIONS_AND_OPEN_QUESTIONS.md)).

---

## 3. Root Cross-Cutting Documentation Index

| Document | Purpose |
| :--- | :--- |
| [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md) | Vision, educational philosophy, user personas, academic hierarchy, stack reality vs TBC baselines, and source documents |
| [`REPOSITORY_AUDIT.md`](./REPOSITORY_AUDIT.md) | Complete audit of files, live MySQL schema/data, `81/81` passing tests, resolved Module 1 bugs, and reconciled `backend/docs/` ledger |
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | Modular monolith layers, Express 5 request lifecycle, response/error envelopes, adapter boundaries, and planned real-time/media evolution |
| [`DATABASE_REFERENCE.md`](./DATABASE_REFERENCE.md) | Authoritative MySQL 8.4 schema (`001` + `002_schools_timezone.sql`), composite tenant foreign keys, ID/timestamp conventions, and cross-module ownership matrix |
| [`AUTHORIZATION_AND_DATA_ISOLATION.md`](./AUTHORIZATION_AND_DATA_ISOLATION.md) | JWT verification, `req.context.schoolId` anti-override rules, RBAC/ABAC checks, `403` vs `404` policy, and student privacy |
| [`MODULE_DEPENDENCIES.md`](./MODULE_DEPENDENCIES.md) | Mermaid dependency diagram, mandatory vs optional/runtime dependencies, shared platform gaps, and recommended build order |
| [`IMPLEMENTATION_WORKFLOW.md`](./IMPLEMENTATION_WORKFLOW.md) | Mandatory 21-step feature-by-feature engineering protocol (Tasks A–I) and Definition of Done for coding sessions |
| [`PROGRESS_TRACKER.md`](./PROGRESS_TRACKER.md) | Global feature ledger (`F0.1`–`F0.14`, `TD-01`–`PS-10`) tracking Documentation Status, Implementation Status, and Test Status separately |
| [`DECISIONS_AND_OPEN_QUESTIONS.md`](./DECISIONS_AND_OPEN_QUESTIONS.md) | Register of conflicting specs, missing platform owners, schema discrepancies, and pending architectural decisions |

---

## 4. Module Documentation Index (Roadmap Order)

| Module ID | Module Name | Folder | Implementation Status (Verified) | Key Feature IDs | Existing Code Location |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **00** | Shared Backend Foundation | [`00-shared-backend-foundation/`](./00-shared-backend-foundation/README.md) | Implemented & Verified (Phase 0 baseline + `002_schools_timezone.sql` & `pool.js` `dateStrings`) | `F0.1`–`F0.14` | `backend/src/{core,config,middlewares,database,modules/auth,modules/health,modules/classes}` |
| **01** | Teacher Dashboard | [`01-teacher-dashboard/`](./01-teacher-dashboard/README.md) | Core & `BUG-TD-01`–`08` Remediations Implemented & Verified (`81/81` tests); Upstream Modules `03`/`04`/`05`/`06`/`08` Adapters Stubbed (`UNAVAILABLE`); `TD-08` Schema Deferred | `TD-01`–`TD-10` | `backend/src/modules/teacher-dashboard/` |
| **02** | My Classes & Students | [`02-my-classes-and-students/`](./02-my-classes-and-students/README.md) | Not Started (shared section probe `/api/v1/classes/sections/:sectionId` exists in Module 00) | `MC-01`–`MC-10` | Detailed plan in [`module-02-my-classes-and-students.md`](../../../backend/docs/modules/module-02-my-classes-and-students.md) |
| **03** | Teacher Timetable & Calendar | [`03-teacher-timetable-and-calendar/`](./03-teacher-timetable-and-calendar/README.md) | Not Started (stubbed by `timetable.adapter.js`) | `TC-01`–`TC-10` | Design baseline in `Teacher_Timetable_and_Calendar_Complete_Design_Document_v1.0.docx` |
| **04** | Teaching Studio | [`04-teaching-studio/`](./04-teaching-studio/README.md) | Not Started (stubbed by `studio.adapter.js`) | `TS-01`–`TS-14` (`TS-15` in Master Spec) | Design baseline in `SCHOOL LEARNING PLATFORM.docx` (Lines 1–3830) |
| **05** | Live Classroom | [`05-live-classroom/`](./05-live-classroom/README.md) | Not Started (stubbed by `classroom.adapter.js`) | `LC-01`–`LC-12` | Dual v1/v2 baselines in `SCHOOL LEARNING PLATFORM.docx` (Lines 3865–12150) |
| **06** | Assessment Management | [`06-assessment-management/`](./06-assessment-management/README.md) | Not Started (stubbed by `assessment.adapter.js`) | `AM-01`–`AM-15` | Design baseline in `SCHOOL LEARNING PLATFORM.docx` (Lines 12210–16680) |
| **07** | Teaching Performance & Learning Analytics | [`07-teaching-performance-and-learning-analytics/`](./07-teaching-performance-and-learning-analytics/README.md) | Not Started | `TA-01`–`TA-10` | Design baseline in `SCHOOL LEARNING PLATFORM.docx` (Lines 16681–19616) |
| **08** | Communication & Notifications | [`08-communication-and-notifications/`](./08-communication-and-notifications/README.md) | Not Started (stubbed by `notification.adapter.js`) | `CN-01`–`CN-10` | Design baseline in `SCHOOL LEARNING PLATFORM.docx` (Lines 19617–22632) |
| **09** | Teaching Resources | [`09-teaching-resources/`](./09-teaching-resources/README.md) | Not Started | `TR-01`–`TR-10` | Design baseline in `SCHOOL LEARNING PLATFORM.docx` (Lines 22633–25094) |
| **10** | Teacher Profile & Settings | [`10-teacher-profile-and-settings/`](./10-teacher-profile-and-settings/README.md) | Not Started (`TD-08` deferred here) | `PS-01`–`PS-10` | Design baseline in `SCHOOL LEARNING PLATFORM.docx` (Lines 25095–27249) |

---

## 5. How Future Coding Sessions Should Use This System

When starting work on a feature (for example: *"Fix TD-05 alerts bugs and prepare Teacher Dashboard for live adapters"* or *"Start implementing MC-01 Assigned Classes"*):

1. Open [`IMPLEMENTATION_WORKFLOW.md`](./IMPLEMENTATION_WORKFLOW.md) and follow Tasks **A–I** strictly.
2. Read [`PROGRESS_TRACKER.md`](./PROGRESS_TRACKER.md) and [`DECISIONS_AND_OPEN_QUESTIONS.md`](./DECISIONS_AND_OPEN_QUESTIONS.md) for any blocking decisions affecting that feature.
3. Open the module's `README.md`, `FEATURES.md`, `API_SPECIFICATION.md`, `DATABASE_AND_DATA_SOURCES.md` (or `DATABASE_DESIGN.md`), `SECURITY_AND_VALIDATION.md`, `TESTING_AND_ACCEPTANCE.md`, and `TASK_BREAKDOWN.md`.
4. Always re-inspect the actual `backend/src/` files and live MySQL tables before modifying or creating migrations (`backend/src/database/migrations/`).
5. Present a feature-scoped implementation plan and **wait for explicit developer approval** before editing code.
