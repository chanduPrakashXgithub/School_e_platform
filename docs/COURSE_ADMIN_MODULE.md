# Course Admin Module (`CONTENT_ADMIN`)

**Role:** `CONTENT_ADMIN` (Course Administrator — explicitly scoped, distinct from `SCHOOL_ADMIN`)  
**Backend Module:** [`backend/src/modules/course-admin/`](file:///E:/School_Learning_platform/backend/src/modules/course-admin/)  
**Frontend Portal:** [`frontend/src/features/course-admin/`](file:///E:/School_Learning_platform/frontend/src/features/course-admin/)  
**API Prefix:** `/api/v1/course-admin/*`  
**UI Prefix:** `/course-admin/*`  
**Database Migration:** [`012_course_admin_module.sql`](file:///E:/School_Learning_platform/backend/src/database/migrations/012_course_admin_module.sql)

---

## 1. Permission & Scope Model

Every Course Admin request passes through:
1. `authenticate` (verified HS256 JWT + live MySQL active user/school + `token_version` + `auth_sessions` check)
2. `tenantContext` (derives `schoolId` strictly from JWT; rejects client `schoolId` overrides with `403 CLIENT_TENANT_OVERRIDE`)
3. `authorizeRole(USER_ROLES.CONTENT_ADMIN)` (denies `TEACHER`, `STUDENT`, and `SCHOOL_ADMIN` with `403 ROLE_ACCESS_DENIED`)
4. Course-level scope check in `course-admin.service.js`:
   - `course_admin_profiles.is_school_wide = 1`: may create courses and manage all courses within `school_id`.
   - `course_admin_profiles.is_school_wide = 0`: restricted strictly to courses explicitly granted in `course_admin_course_scopes` (enforces `can_publish`, `can_assign_teachers`, `can_manage_enrollments`). Returns `403 COURSE_SCOPE_DENIED` or `403 COURSE_CREATE_DENIED` outside scope.

Course Admin does **not** hold unrestricted Super Admin privileges: cannot access `/api/v1/teacher/*` or `/api/v1/student/*`, cannot manage other schools, cannot alter user roles, and cannot modify student assessment attempts or grades.

---

## 2. Database Schema Changes (Migration `012`)

- **Extended `subjects` table** (additive, existing rows default to `status='PUBLISHED'`, `visibility='SCHOOL'`):
  - `description TEXT NULL`
  - `category VARCHAR(100) NULL`
  - `status ENUM('DRAFT','PUBLISHED','ARCHIVED') NOT NULL DEFAULT 'PUBLISHED'`
  - `visibility ENUM('PRIVATE','SCHOOL','ALL_CLASSES') NOT NULL DEFAULT 'SCHOOL'`
  - `owner_user_id BIGINT UNSIGNED NULL` (`fk_subjects_owner`)
  - `updated_at TIMESTAMP`
  - Index `idx_subjects_school_status (school_id, status, category)`
- **`course_admin_profiles`**: profile metadata (`job_title`, `department`, `bio`, `profile_media_asset_id`), `is_school_wide`, optimistic `version`.
- **`course_admin_course_scopes`**: explicit per-subject permission grants (`can_publish`, `can_assign_teachers`, `can_manage_enrollments`, `is_active`).
- **`course_admin_audit_logs`**: immutable audit trail of Course Admin mutations (`COURSE_CREATED`, `COURSE_PUBLISHED`, `UNIT_CREATED`, `LESSON_PUBLISHED`, `RESOURCE_REVIEW_APPROVED`, `TEACHER_ASSIGNED_COURSE`, `STUDENT_ENROLLED`, `ANNOUNCEMENT_CREATED`, `PROFILE_UPDATED`, `PASSWORD_CHANGED`).

---

## 3. Pilot Development Credentials

- **School Code:** `PILOT-001`
- **Email:** `courseadmin@pilotschool.example`
- **Password:** `CourseAdmin@12345`
- **Scope:** School-wide curriculum administrator (`is_school_wide = TRUE`)

---

## 4. API Endpoints (`/api/v1/course-admin/*`)

| Domain | Endpoints |
|---|---|
| Dashboard, Analytics & Audit | `GET /dashboard`, `GET /reference-data`, `GET /analytics`, `GET /audit-logs` |
| Courses | `GET /courses`, `POST /courses`, `GET /courses/:courseId`, `PATCH /courses/:courseId`, `POST /courses/:courseId/{publish,unpublish,archive}` |
| Curriculum Hierarchy | `GET /courses/:courseId/curriculum`, `POST /courses/:courseId/units`, `PATCH/DELETE /units/:unitId`, `POST /units/:unitId/chapters`, `PATCH/DELETE /chapters/:chapterId`, `POST /chapters/:chapterId/topics`, `PATCH/DELETE /topics/:topicId`, `POST /topics/:topicId/objectives`, `DELETE /objectives/:objectiveId` |
| Lessons & Content | `GET /lessons`, `POST /lessons`, `GET /lessons/:lessonId`, `PATCH /lessons/:lessonId`, `POST /lessons/:lessonId/stages`, `POST /lessons/:lessonId/stages/:stageId/blocks`, `POST /lessons/:lessonId/{publish,archive}` |
| Resources & Review Queue | `GET /resources`, `POST /resources`, `PATCH /resources/:contentItemId`, `POST /resources/:contentItemId/archive`, `GET /resource-reviews`, `POST /resource-reviews/:reviewRequestId/{approve,reject}` |
| Teacher Assignments | `GET /teacher-assignments`, `POST /teacher-assignments`, `PATCH /teacher-assignments/:assignmentId`, `DELETE /teacher-assignments/:assignmentId` |
| Student Enrollments | `GET /enrollments`, `POST /enrollments`, `PATCH /enrollments/:enrollmentId` |
| Announcements | `GET /announcements`, `POST /announcements`, `POST /announcements/:announcementId/archive` |
| Profile, Preferences & Security | `GET/PATCH /profile`, `GET/PATCH /preferences`, `GET /account/sessions`, `POST /account/security/change-password` |

---

## 5. Frontend Pages (`/course-admin/*`)

All pages use `React.lazy`, strict TypeScript, Navy `#14213D` / Cream `#F4EDE0` / Coral `#FF6B5B` tokens, real API integration via `course-admin.api.ts`, and loading/empty/error/success states:

- `/course-admin/dashboard` — `CourseAdminDashboardPage`
- `/course-admin/courses` — `CourseManagementPage`
- `/course-admin/courses/:courseId` — `CourseDetailPage` (Curriculum tree CRUD, Lessons, Teacher Assignments, Settings)
- `/course-admin/lessons` — `CourseLessonsPage`
- `/course-admin/resources` — `CourseResourcesPage` (Library + Teacher Review Queue)
- `/course-admin/teachers` — `CourseTeacherAssignmentsPage`
- `/course-admin/enrollments` — `CourseEnrollmentsPage`
- `/course-admin/analytics` — `CourseAnalyticsPage`
- `/course-admin/announcements` — `CourseAnnouncementsPage`
- `/course-admin/settings` — `CourseAdminSettingsPage` (Profile, Password, Theme, Audit Logs)
