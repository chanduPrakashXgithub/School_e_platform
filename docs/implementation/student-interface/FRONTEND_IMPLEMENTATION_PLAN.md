# Student Portal — Frontend Architecture and Implementation Plan

> **Status:** Proposed implementation blueprint.
> **Current baseline:** Existing React/TypeScript/Vite frontend is teacher-only.

## 1. Existing frontend baseline

The current frontend uses:

- React 19 and TypeScript.
- Vite 6.
- React Router 7.
- A shared fetch-based API client with standard envelope parsing.
- AuthContext and PreferencesContext providers.
- Vitest and Testing Library.
- Existing teacher layouts, feature pages, shared loading/empty/error components and design tokens.

The current app entry and auth context explicitly reject STUDENT. The local session key is teacher-specific. Do not simply remove the role check: preserve the teacher route boundary and add a separate student role boundary.

## 2. Recommended application architecture

Keep one frontend application for the first release, with separate role layouts and feature areas. This avoids duplicating the API client, login screen, shared components and design tokens.

Suggested structure:

~~~text
frontend/src/
  app/
    routeConfig.tsx
    RoleRedirect.tsx
    RequireRole.tsx
  features/
    auth/
      AuthContext.tsx
      LoginPage.tsx
    student/
      layout/
        StudentLayout.tsx
        StudentNavigation.tsx
      dashboard/
        StudentDashboardPage.tsx
        dashboard.api.ts
        dashboard.types.ts
      learning/
        MyLearningPage.tsx
        SubjectDetailPage.tsx
        learning.api.ts
        learning.types.ts
      lesson-player/
        LessonPlayerPage.tsx
        LessonStageRenderer.tsx
        blocks/
        lesson-player.api.ts
        lesson-player.types.ts
      assessments/
        StudentAssessmentsPage.tsx
        StudentAssessmentDetailPage.tsx
        StudentAttemptPage.tsx
      timetable/
        StudentTimetablePage.tsx
      live-classroom/
        StudentLiveClassroomPage.tsx
      progress/
        StudentProgressPage.tsx
      notifications/
        StudentNotificationsPage.tsx
      communication/
        StudentCommunicationPage.tsx
      profile/
        StudentProfilePage.tsx
    teacher/
      ...existing teacher features remain unchanged...
  shared/
    api/
      client.ts
    components/
      ...existing shared components...
    types/
      api.ts
  styles/
    tokens.css
    global.css
~~~

The exact file locations may follow the existing feature-folder convention where that is more consistent. The important boundary is that student feature code and role-specific layouts must not become mixed into teacher-only pages.

## 3. Route specification

| Route | Component | Access |
|---|---|---|
| /login | Existing login page, made role-aware | Public |
| /student | Redirect to /student/dashboard | STUDENT |
| /student/dashboard | StudentDashboardPage | STUDENT |
| /student/learning | MyLearningPage | STUDENT |
| /student/learning/subjects/:subjectId | SubjectDetailPage | STUDENT |
| /student/lessons/:lessonId | LessonPlayerPage | STUDENT |
| /student/assessments | StudentAssessmentsPage | STUDENT |
| /student/assessments/:assignmentId | StudentAssessmentDetailPage | STUDENT |
| /student/attempts/:attemptId | StudentAttemptPage | STUDENT |
| /student/timetable | StudentTimetablePage | STUDENT |
| /student/live-classroom | StudentLiveClassroomPage | STUDENT |
| /student/progress | StudentProgressPage | STUDENT |
| /student/notifications | StudentNotificationsPage | STUDENT |
| /student/communication | StudentCommunicationPage | STUDENT, only after API/policy approval |
| /student/profile | StudentProfilePage | STUDENT |

Existing /teacher routes must keep their current guard and destinations. A generic RequireRole guard may be shared, but each route must declare its exact role allowlist.

## 4. Authentication refactor requirements

1. Keep one shared login contract: schoolCode, email and password.
2. Treat the login response role as an initial routing hint only.
3. Call /api/v1/auth/me to revalidate the session and role.
4. Route TEACHER to the existing teacher workspace and STUDENT to the student workspace.
5. Never allow a stored user object or local role value to override the backend role.
6. Keep SCHOOL_ADMIN and CONTENT_ADMIN outside these two portals until their own route spaces are defined.
7. On 401, clear the session and return to login with a useful message.
8. On 403 due to role mismatch, redirect to the correct permitted portal where supported; otherwise show an access-denied screen.

The current teacher-specific storage key must be addressed deliberately. Recommended approach: migrate to a neutral versioned application session key, read the existing teacher key once for backward compatibility, verify the token through /auth/me, then rewrite the verified session using the new key. Do not maintain two competing active sessions without an explicit product requirement.

Update the existing AuthUser typing so it safely represents role-specific identity. For students, userId is the student identity; teacherId must remain optional and must not be fabricated for a student.

## 5. API integration map

### Reuse existing APIs

| Student experience | Existing backend API | Notes |
|---|---|---|
| Sign-in | POST /api/v1/auth/login | Shared login; supports STUDENT role |
| Session revalidation | GET /api/v1/auth/me | Shared token validation |
| Logout all sessions | Existing auth logout-all flow | Verify exact route and reuse |
| Assessments list | GET /api/v1/student/assessments | Existing student guard |
| Assessment details | GET /api/v1/student/assessments/:assignmentId | Existing |
| Start attempt | POST /api/v1/student/assessments/:assignmentId/attempts | Existing |
| Resume attempt | GET /api/v1/student/attempts/:attemptId/resume | Existing |
| Save response | PUT /api/v1/student/attempts/:attemptId/responses | Existing |
| Submit attempt | POST /api/v1/student/attempts/:attemptId/submit | Existing |
| Attempt summary | GET /api/v1/student/attempts/:attemptId/summary | Existing; result release rules apply |
| Live sessions | GET /api/v1/student/live-classroom/sessions | Existing |
| Join session | POST /api/v1/student/live-classroom/sessions/:sessionId/join | Existing |
| Session summary | GET /api/v1/student/live-classroom/sessions/:sessionId/summary | Existing |
| Classroom interaction | Existing /api/v1/live-classroom/sessions routes | Only student-authorized operations; server validates enrollment |

### New APIs required before corresponding UI completion

| Capability | Proposed API |
|---|---|
| Dashboard aggregate | GET /api/v1/student/dashboard |
| Current/historical enrollment context | GET /api/v1/student/enrollment |
| Subject list | GET /api/v1/student/learning/subjects |
| Subject topics | GET /api/v1/student/learning/subjects/:subjectId/topics |
| Lesson catalogue | GET /api/v1/student/learning/lessons |
| Published lesson detail | GET /api/v1/student/learning/lessons/:lessonId |
| Save lesson progress | POST /api/v1/student/learning/lessons/:lessonId/progress |
| Resume lesson | GET /api/v1/student/learning/resume |
| Student day/week/month timetable | GET /api/v1/student/timetable/day, /week and /month |
| Student progress | GET /api/v1/student/progress/overview and subject/topic drilldowns |
| Notifications | GET /api/v1/student/notifications and related read routes |
| Announcements | GET /api/v1/student/announcements and details |
| Student profile/preferences | GET/PATCH /api/v1/student/profile and /preferences |
| Student messaging | /api/v1/student/conversations routes, only after policy approval |

Treat these new paths as proposed contracts. They are not present merely because they are documented here. The backend specification is the source of truth for request and response schemas.

## 6. Frontend state and API conventions

- Use the shared API client for all backend communication.
- Keep domain API functions near their feature, not embedded in large page components.
- Define explicit TypeScript request and response types for every student endpoint.
- Use server data as the authority for enrollment, assignment availability, access grants, attempt state, completion and results.
- Never calculate authoritative grade, mastery or eligibility values in the browser.
- Preserve request IDs and machine-readable API error codes for support and debugging.
- Use AbortController or the existing API client's timeout/cancellation conventions for long-running requests.
- Prevent stale requests from overwriting data after a student changes subject, lesson or assessment.
- Make progress writes idempotent and safe to retry.
- Do not store lesson answers, grades or personal profile data in localStorage. Persist only the minimum session material required by the existing auth design.

## 7. Lesson player implementation rules

Build a renderer registry keyed by the server-provided block type. Each renderer must:

- Accept a typed, validated student-safe block model.
- Handle missing or expired media gracefully.
- Never render teacher-only blocks or speaker notes.
- Avoid using raw HTML without sanitization.
- Provide accessible labels and controls.
- Keep the saved progress position in sync with backend state.
- Distinguish lesson navigation from assessment submission.
- Avoid autoplaying audio/video or motion without student control.

Build interactive activity renderers only for block types whose student response contract is implemented by the backend. Unsupported block types should show a controlled unavailable message, not a broken blank area.

## 8. Design system

Reuse the established platform tokens from frontend/src/styles/tokens.css:

- Navy: #14213D
- Cream: #F4EDE0
- Coral: #FF6B5B
- Existing neutral, success, warning, danger and information tokens.
- Existing Urbanist / system font stack.
- Existing light/dark and high-contrast token support.

The student layout can use friendlier spacing, clearer illustrations and larger touch targets than the teacher workspace while preserving the brand. Do not copy the teacher dashboard's information density or workflow controls.

## 9. Responsive and accessibility requirements

- Design mobile-first because students may use smaller screens.
- Keep the lesson player readable at narrow widths and usable in landscape.
- Make primary touch targets comfortable and consistently spaced.
- Support keyboard-only navigation, visible focus and proper dialog focus management.
- Use semantic landmarks and headings.
- Provide captions/transcripts or equivalent alternatives when media is supplied without them.
- Respect reduced-motion and high-contrast preferences.
- Do not encode correctness, assessment state or progress in colour alone.
- Target WCAG 2.2 AA as the frontend accessibility acceptance baseline.

## 10. Implementation phases

### Phase A — Role-aware foundation

- Refactor auth provider and route handling without changing teacher functionality.
- Add RequireRole and RoleRedirect.
- Add StudentLayout and responsive navigation.
- Add student API types and feature API modules.
- Add role mismatch, session expired and no enrollment states.

### Phase B — Student learning MVP

- Build student dashboard using available real data.
- Build enrollment and subject context.
- Build subject/topic discovery.
- Implement published lesson catalogue and student-safe lesson detail.
- Build lesson player and progress write/resume.
- Integrate existing assessment attempts and result visibility.
- Integrate existing student live-classroom routes.

### Phase C — Student operations

- Build student timetable from the new student endpoints.
- Build self-only progress views.
- Add notifications and announcements.
- Add profile and preferences.

### Phase D — Governed collaboration

- Implement student communication only after school policy is approved.
- Add teacher unlock management and student future-learning views.
- Add richer learning adaptations only when the content/API contract is ready.

### Phase E — Release hardening

- Run frontend lint, typecheck, tests and production build.
- Run backend regression and tenant-isolation tests.
- Verify student and teacher role separation in browser and API.
- Test mobile, accessibility, session expiry and network recovery.

## 11. Frontend Definition of Done

- A valid STUDENT can sign in and reach only student routes.
- A valid TEACHER retains all current teacher portal behaviour.
- A student cannot access teacher routes by changing the URL.
- The student dashboard and all delivered feature screens use real API data.
- Lesson access is limited to authorized published content.
- Assessment attempt lifecycle and live-classroom participation work end-to-end.
- No fake attendance, grade, progress or completion values are displayed.
- All pages have loading, empty, error and unavailable states.
- Accessibility and responsive acceptance scenarios pass.
- Lint, typecheck, tests and production build pass without teacher regressions.
