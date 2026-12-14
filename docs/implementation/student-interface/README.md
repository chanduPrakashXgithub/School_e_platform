# Student Experience Track

> **Status:** Product and implementation specification prepared; student frontend development has not started.
> **Scope:** Student-facing web portal in the existing School Learning Platform.
> **Canonical companion specification:** Backend repository → docs/modules/STUDENT_EXPERIENCE/README.md

## 1. Purpose

This document set defines the student-facing experience of the School Learning Platform. It is intentionally separate from the Teacher Interface and from the existing teacher-facing Module 2, My Classes & Students.

The student portal should help a learner understand what to learn next, access lessons published for their academic scope, participate in classes, complete assessments, and understand their own progress. It must not become a second teacher workspace or expose teacher-only content and controls.

The platform's core learning principle remains: measure evidence of learning and concept understanding, not only whether a learner opened or completed a page.

## 2. Current repository audit

Repositories inspected:

- Frontend: https://github.com/chanduPrakashXgithub/School_e_platform
- Backend: https://github.com/chanduPrakashXgithub/Intelligent_school_learning_platform_backend

### Frontend findings

The current frontend is a React 19, TypeScript, Vite and React Router application. Its route tree, layout, login context and stored-session key are teacher-specific:

- App routes are mounted under /teacher.
- The route guard accepts TEACHER only.
- AuthContext rejects STUDENT during login and during /api/v1/auth/me revalidation.
- The API client currently stores the session under a teacher-specific storage key.
- Existing feature pages are teacher dashboard, classes, timetable, teaching studio, live classroom, assessments, analytics, communication, resources and profile.
- There are no student portal pages, student navigation, student route guards or student-specific API types.

The current frontend is therefore a teacher portal, not a role-neutral application. Student support must be added without weakening the teacher route guard.

### Backend findings

The backend is a Node.js ES-module, Express 5 and MySQL 8.4 modular monolith. The current backend progress ledger, dated 2026-12-10, reports Modules 0–10 completed and 112 passing automated tests.

Reusable student foundations already exist:

- STUDENT is a valid user role.
- Student accounts authenticate through the shared login and JWT system.
- student_profiles and student_enrollments exist from migration 004.
- Published lesson versions, lesson stages, content blocks and lesson schedules exist.
- Assessment assignment, student attempt, save, resume, submit and result-summary APIs exist.
- Student live-classroom listing, joining, participation, questions and chat are implemented.
- Notifications, communication, analytics, timetable and profile domains exist, but their current HTTP route guards are mostly teacher-only.

Important: the legacy Module 2 plan file still contains an old PLANNED — NOT IMPLEMENTED banner. The newer backend progress ledger and current source code show that teacher-facing Module 2 was implemented. Do not interpret that old banner as evidence that student portal APIs or pages exist.

## 3. Product boundary

### Student Experience Track includes

1. Student sign-in and role-aware routing.
2. Student home/dashboard.
3. My Learning: subjects, topics and authorized published lessons.
4. Lesson player and learning activity progress.
5. Assessment discovery and attempt experience.
6. Student timetable and live classroom entry points.
7. Student-owned progress and concept mastery views.
8. Student notifications and school announcements.
9. Student profile and preferences.
10. Safe communication with authorized school staff, subject to the messaging policy in the backend specification.

### It does not include

- Teacher lesson authoring, draft management, grading controls or teacher analytics.
- School administration, admissions, roster management or enrollment changes.
- Guardian sign-in. Guardian user accounts are not currently supported.
- Official attendance calculations. The backend explicitly marks official attendance as out of scope and unavailable.
- Student access to teacher notes, lesson drafts, answer keys, unreleased grades, teacher-only resources or other students' private information.
- Autonomous AI-generated learning explanations as a production dependency. The first release must work with authored and published content; AI adaptation is a later, separately governed enhancement.

## 4. Canonical documents

| Document | Purpose |
|---|---|
| PRODUCT_SPECIFICATION.md | Student personas, navigation, feature requirements, learning flows and scope priorities |
| FRONTEND_IMPLEMENTATION_PLAN.md | React architecture, routes, authentication, API integration and frontend build sequence |
| UX_AND_ACCEPTANCE.md | Screen behaviour, accessibility, responsive requirements and acceptance scenarios |
| Backend README | Backend current-state audit, security boundaries and ownership |
| Backend API_SPECIFICATION.md | Existing APIs to reuse and proposed student API contracts |
| Backend DATABASE_AND_SECURITY.md | Data model, access rules, sensitive-data boundaries and migration requirements |
| Backend IMPLEMENTATION_PLAN_AND_TESTING.md | Backend sequence, test plan, integration dependencies and Definition of Done |

## 5. Recommended implementation order

1. Confirm the API contracts and role-aware authentication behaviour.
2. Build the student application shell and route guards.
3. Implement the student dashboard and enrollment context.
4. Build the published lesson catalogue, lesson player and progress persistence.
5. Integrate the existing assessment and live-classroom student APIs.
6. Add student timetable and evidence-backed progress views.
7. Add student notifications, announcements and profile preferences.
8. Add student messaging only after the school communication policy is approved.
9. Complete accessibility, authorization, regression and production-readiness checks.

## 6. Non-negotiable engineering rules

- Preserve all existing teacher routes and teacher-only authorization.
- The backend is the authority for role, school, enrollment and content access.
- Never accept schoolId or studentId from the client as proof of identity.
- Resolve the student identity from the authenticated user, not a URL parameter.
- Use the existing API response envelope and error handling.
- Do not create fake dashboard values or placeholder grades that look real.
- Mark unavailable upstream data as unavailable; do not silently convert it to zero.
- Reuse existing domain services rather than duplicating assessment, classroom, notification or timetable business logic.
- Complete the backend API and frontend acceptance documentation before feature implementation begins.

## 7. Reference files

- Frontend route and guard baseline: frontend/src/App.tsx
- Frontend authentication: frontend/src/features/auth/AuthContext.tsx
- API transport: frontend/src/shared/api/client.ts
- Existing design tokens: frontend/src/styles/tokens.css
- Backend role model: backend/src/config/constants.js
- Backend authentication: backend/src/modules/auth and backend/src/middlewares/authenticate.middleware.js
- Student enrollment schema: backend/src/database/migrations/004_students_and_enrollments.sql
- Existing student assessment routes: backend/src/modules/assessments/assessments.routes.js
- Existing student classroom routes: backend/src/modules/live-classroom/classroom.routes.js
- Backend module status: backend/docs/BACKEND_DEVELOPMENT_PROGRESS.md
