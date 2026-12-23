# Teacher Teaching Resources & Teaching Studio

**Last Verified:** 2026-12-23  
**Migration:** [`014_teacher_resources_and_studio.sql`](file:///E:/School_Learning_platform/backend/src/database/migrations/014_teacher_resources_and_studio.sql)  
**Backend Routes:** [`teacher-workspace.routes.js`](file:///E:/School_Learning_platform/backend/src/modules/lesson-studio/teacher-workspace.routes.js) (`/api/v1/teacher/workspace/*`)  
**Frontend Features:** [`frontend/src/features/teacher-workspace/`](file:///E:/School_Learning_platform/frontend/src/features/teacher-workspace/)

---

## 1. Product Separation Rule
- **Teaching Resources** (`/teacher/teaching-resources`) = **Course Admin–approved & published source content** automatically available through `teacher_subject_assignments`. Teachers cannot edit/replace official sources; they may attach **private teacher notes** (`teacher_resource_notes`) visible only to themselves.
- **Teaching Studio** (`/teacher/studio-workspace` / `/teacher/my-lessons`) = **Teacher-owned lesson authoring workspace**. Teachers select approved sources, customize teaching style/depth/tone, autosave structured sections, track source version updates, and publish strictly to their **authorized sections** via `lesson_publications`.
- **My Courses** (`/teacher/courses`) = Grouped view of academic year × class × subject assignments with section lists, chapter/topic/resource counts, and lesson preparation/review status.

---

## 2. Database Tables (Migration `014`)
1. `teacher_resource_notes` — `UNIQUE (school_id, teacher_id, resource_id)` private teacher annotations.
2. `teacher_lesson_profiles` — `teaching_style`, `explanation_depth`, `language`, `teaching_tone`, `lesson_duration_minutes`, `workflow_status`, `autosave_revision`, `last_autosaved_at`.
3. `teacher_lesson_sections` — structured editable sections (`INTRODUCTION`, `OBJECTIVES`, `PREREQUISITES`, `EXPLANATION`, `CONCEPT_BREAKDOWN`, `STEP_BY_STEP`, `REAL_WORLD_EXAMPLE`, `MATH_EXAMPLE`, `DIAGRAM`, `TABLE_FORMULA`, `CLASSROOM_ACTIVITY`, `DISCUSSION`, `PRACTICE`, `SUMMARY`, `HOMEWORK`, `ASSESSMENT`, `TEACHING_NOTES`, `PRESENTATION`, `VIDEO_ANIMATION`) with `origin` (`SOURCE_DERIVED`, `AI_GENERATED`, `TEACHER_AUTHORED`) and source reference locators.
4. `lesson_publications` — explicit section-level distribution (`UNIQUE (school_id, lesson_id, section_id)`).

---

## 3. Section-Level Student Delivery & Isolation
- `student-learning.repository.js` (`listAccessiblePublishedLessons`) and `student-learning.service.js` (`assertStudentLessonAccess`) enforce:
  - If a lesson has rows in `lesson_publications`, **only** students actively enrolled in a `PUBLISHED` section may list or view it. Direct access to another section's lesson returns `403 LESSON_SECTION_ACCESS_DENIED`.
  - Legacy published lessons with zero rows in `lesson_publications` remain class/academic-year scoped for backwards compatibility.

---

## 4. API Endpoints (`/api/v1/teacher/workspace/*`, Requires `TEACHER` Role)
- `GET /my-courses` — grouped assignments, section lists, curriculum/source/lesson counts, `lessonsNeedingReview`.
- `GET /teaching-resources` — approved/published sources scoped to teacher's assigned subjects + curriculum tree (`chapters` → `topics` → `learning_objectives`).
- `GET /teaching-resources/:resourceId/preview` — full extracted content chunks, structured tables, signed download URL, version history, private teacher note.
- `PUT /teaching-resources/:resourceId/note` — create/update private teacher note.
- `GET /lessons`, `POST /lessons`, `GET /lessons/:lessonId` — teacher-owned lesson drafts/published list & detail (`403 LESSON_OWNERSHIP_DENIED` across teachers).
- `PUT /lessons/:lessonId/autosave` — atomic autosave of metadata, style settings, and ordered structured sections with incrementing `autosaveRevision`.
- `POST /lessons/:lessonId/publish-sections` — creates published `lesson_versions` snapshot, syncs `teacher_lesson_sections` into `lesson_stages`/`lesson_blocks` for Student `LessonPlayerPage`, writes `lesson_publications`, rejects unauthorized sections with `403 SECTION_PUBLISH_DENIED`.
- `POST /lessons/:lessonId/acknowledge-source-update` — clears `needs_review` after teacher reviews updated Course Admin source versions.
