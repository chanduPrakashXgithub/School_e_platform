# School Learning Platform — Complete System Architecture

> **Status:** Production-Baseline Verified (All Automated Backend `141/141` & Frontend `26/26` Tests Passing)  
> **Workspaces:**
> - **Frontend (`School_e_platform`):** `E:/School_Learning_platform/frontend` (`feature/student-dashboard-frontend`)
> - **Backend (`Intelligent_school_learning_platform_backend`):** `E:/School_Learning_platform/backend` (`feature/student-experience-backend`)

---

## 1. High-Level Full-Stack Architecture

```mermaid
flowchart LR
    subgraph Frontend ["React 19 + TypeScript + Vite SPA"]
        Login["LoginPage & RoleRoutes"]
        TPortal["Teacher Portal (/teacher/*)<br/>Lazy-loaded Feature Pages"]
        SPortal["Student Portal (/student/*)<br/>Lazy-loaded Feature Pages"]
        CPortal["Course Admin Portal (/course-admin/*)<br/>Lazy-loaded Feature Pages"]
        Client["Shared apiRequest & useRealtimeSocket (slp.session.v2)"]
        Login --> Client
        TPortal --> Client
        SPortal --> Client
        CPortal --> Client
    end

    subgraph Backend ["Node.js ES Modules + Express 5 + WebSockets"]
        V1["/api/v1 Router"]
        AuthGW["authenticate + tenantContext + authorizeRole + Zod validate"]
        TR["Teacher Router (src/modules/teacher/index.js)"]
        SR["Student Router (src/modules/student/index.js)"]
        CR["Course Admin Router (src/modules/course-admin/index.js)"]
        SharedMod["Shared Domain Engines (auth, assessments, live-classroom, notifications, media, classes, health)"]
        WS["WebSocket Gateway (/ws/live-classroom, /ws/notifications)"]
        V1 --> AuthGW
        AuthGW --> TR
        AuthGW --> SR
        AuthGW --> CR
        AuthGW --> SharedMod
    end

    MySQL[("MySQL 8.4 DB<br/>Migrations 001..012")]

    Client -->|HTTPS JSON + Bearer JWT| V1
    Client -->|WSS + Token| WS
    TR --> MySQL
    SR --> MySQL
    SharedMod --> MySQL
```

---

## 2. Backend Modular Organization (`backend/src/`)

All backend code strictly separates Teacher workflows, Student workflows, and genuinely shared infrastructure/engines (see detailed specification in [BACKEND_MODULE_STRUCTURE.md](../backend/docs/architecture/BACKEND_MODULE_STRUCTURE.md)):

```text
backend/src/
├── app.js                            # Helmet, CORS, JSON parser (1mb), requestId, /health, /api/v1, global errorHandler
├── server.js                         # HTTP + WebSocket server entrypoint & graceful shutdown
├── config/                           # env.js (Zod validated env), constants.js (USER_ROLES, API_PREFIX)
├── core/
│   ├── database/                     # pool.js (mysql2 timezone Z + dateStrings), query.js, transaction.js
│   ├── errors/                       # AppError hierarchy (400, 401, 403, 404, 409, 422, 423, 429, 500)
│   ├── http/                         # response.js (ApiResponse envelope with meta.requestId)
│   ├── realtime/                     # websocket-gateway.js (/ws/live-classroom, /ws/notifications)
│   ├── storage/                      # storage.service.js (HMAC-signed upload & download tickets)
│   └── utils/                        # date-timezone.js, idempotency.js, media-validation.js
├── database/
│   ├── migrator.js                   # SHA-256 checksummed transactional migration runner
│   ├── migrations/                   # 001_core_foundation.sql .. 011_student_experience.sql
│   └── seeds/001_pilot_school_seed.sql
├── middlewares/                      # authenticate, authorizeRole, authorizeTeacherSectionAssignment, tenantContext, validate, rate-limit, error-handler
├── routes/v1/index.js                # Central API v1 mounting (298 unique endpoints, 0 duplicates)
└── modules/
    ├── wiring.js                     # Runtime adapter composition preventing circular dependencies
    ├── auth/, classes/, health/, media/
    ├── assessments/, live-classroom/, notifications/   # Shared domain engines
    ├── teacher/                      # 47 Teacher-only files (index.js, adapters, routes, controllers, services, validators, repositories, utils)
    └── student/                      # 32 Student-only files (index.js, routes, controllers, services, validators, repositories, utils)
```

---

## 3. Frontend Modular Organization (`frontend/src/`)

Teacher and Student UIs share the **Navy `#14213D` / Cream `#F4EDE0` / Coral `#FF6B5B`** design system (`styles/tokens.css`, `styles/global.css`), API client (`shared/api/client.ts`), and `StateViews.tsx`, while separating code bundles and routes cleanly via `React.lazy` in `App.tsx`:

```text
frontend/src/
├── App.tsx                           # Lazy-loaded Teacher (/teacher/*) & Student (/student/*) portals + Suspense fallback
├── styles/tokens.css & global.css    # Shared design tokens, dark/high-contrast modes, responsive breakpoints
├── shared/
│   ├── api/client.ts                 # Single fetch/WS client, Bearer JWT injection, 401 logout handler, timeout
│   ├── components/
│   │   ├── StateViews.tsx            # LoadingSkeleton, EmptyState, ErrorBanner, UnavailableNotice, StatusBadge, PaginationControls, ModalDialog, ConfirmDialog
│   │   └── TeacherDashboardLayout.tsx
│   └── types/api.ts                  # Shared + Teacher + Student TypeScript interfaces
└── features/
    ├── auth/                         # AuthContext.tsx, LoginPage.tsx, RoleRoutes.tsx, roleHelpers.ts
    ├── preferences/                  # Role-aware PreferencesContext (/teacher/preferences vs /student/preferences)
    ├── teacher-dashboard/, classes/, timetable/, studio/, live-classroom/, assessments/, analytics/, communication/, resources/, profile/
    └── student/
        ├── api/                      # 8 domain API wrappers (student-*.api.ts)
        ├── layout/StudentLayout.tsx  # 8-link student sidebar, topbar search, unread bell drawer & WS sync
        ├── dashboard/StudentDashboardPage.tsx
        ├── learning/                 # MyLearningPage, SubjectDetailPage, LessonPlayerPage
        ├── assessments/              # StudentAssessmentsPage, StudentAssessmentDetailPage, StudentAttemptPage
        ├── timetable/StudentTimetablePage.tsx
        ├── live-classes/StudentLiveClassroomPage.tsx
        ├── progress/StudentProgressPage.tsx
        ├── notifications/StudentNotificationsPage.tsx
        ├── profile/StudentProfilePage.tsx
        └── utils/student-helpers.ts
```

---

## 4. Shared Architecture Guarantees

1. **Single Multi-Role Auth & Tenancy:** One JWT / bcrypt / `auth_sessions` system serves `SCHOOL_ADMIN`, `TEACHER`, `STUDENT`, and `CONTENT_ADMIN`. `tenantContext` derives `schoolId` strictly from the verified token and rejects client `schoolId` overrides with `403 CLIENT_TENANT_OVERRIDE`.
2. **Explicit Capability Boundaries:**
   - **Official Attendance (`DOQ-012`):** Intentionally out of scope; both Teacher and Student portals render an explicit `UnavailableNotice` (`OFFICIAL_ATTENDANCE_OUT_OF_SCOPE`) rather than fabricating values.
   - **Student Messaging (`SE-DEC-07`):** Deliberately deferred/blocked pending school safeguarding policy approval.
