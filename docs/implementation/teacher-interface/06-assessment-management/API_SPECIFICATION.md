# Module 06 — Assessment Management: API Specification (Planned)

> **Status**: **All endpoints PLANNED (`Not Started`)** per `SCHOOL LEARNING PLATFORM.docx` Sec 11 & 12 (`Lines 15047–15540`). Base prefix `/api/v1`.

---

## 1. Authoring, Versioning & Question Bank (`AM-01`–`AM-08`)

| Method & Path | Purpose | Role / Guard |
| :--- | :--- | :--- |
| `GET` / `POST /api/v1/teacher/assessments` | List or create draft assessment | `TEACHER` (`subject` scoped) |
| `GET` / `PATCH /api/v1/assessments/:assessmentId` | View details / update editable metadata | Owning `TEACHER` |
| `POST /api/v1/assessments/:assessmentId/{duplicate,archive}` | Clone or archive assessment | Owning `TEACHER` |
| `GET` / `POST /api/v1/assessments/:assessmentId/versions` | List version history / create new draft version | Owning `TEACHER` |
| `GET` / `PUT /api/v1/assessments/:assessmentId/versions/:versionId` | Load / whole-save draft version | Owning `TEACHER` (Draft only) |
| `POST /api/v1/assessments/:assessmentId/versions/:versionId/{validate,preview,publish}` | Validate readiness, preview, or freeze immutable version | Owning `TEACHER` (`409` if already published) |
| `GET` / `POST /api/v1/teacher/question-bank` | Search / create bank question | `TEACHER` (approved/owned) |
| `GET` / `PATCH /api/v1/question-bank/:questionId`, `POST .../versions`, `.../archive` | Manage bank question & versions | `TEACHER` / Content owner |
| `POST`/`PATCH`/`DELETE`/`reorder` `/assessments/:assessmentId/versions/:versionId/questions/*` | Add/update/remove/reorder questions in draft version | Owning `TEACHER` (Draft only) |

---

## 2. Section Assignments, Attempts, Grading & Results (`AM-09`–`AM-14`)

| Method & Path | Purpose | Role / Guard |
| :--- | :--- | :--- |
| `POST /api/v1/assessments/:assessmentId/versions/:versionId/assignments` | Assign published version to authorized section | `TEACHER` + section assignment |
| `GET /api/v1/teacher/assessment-assignments` | List teacher's scheduled section assignments | `TEACHER` |
| `GET`/`PATCH` `/api/v1/assessment-assignments/:assignmentId`, `POST .../{activate,close,cancel}` | Inspect, update window, activate, close, cancel assignment | Owning `TEACHER` |
| `GET /api/v1/teacher/assessment-assignments/:assignmentId/submissions` | Submission & grading backlog queue | `TEACHER` (Powers `TD-04`) |
| `GET /api/v1/teacher/assessment-attempts/:attemptId` | Review single student attempt + responses | Assigned `TEACHER` |
| `PUT /api/v1/teacher/assessment-responses/:responseId/grade` | Save manual score/rubric feedback on response | Assigned `TEACHER` |
| `POST /api/v1/teacher/assessment-attempts/:attemptId/{finalize-grade,regrade}` | Compute final result or open audited regrade | Assigned `TEACHER` |
| `GET` / `POST ...` `/teacher/assessment-assignments/:assignmentId/{results,release-results}` | View section results / publish results to students | Assigned `TEACHER` |
| `GET/POST/PUT /api/v1/student/assessments*`, `.../attempts*` | Student delivery: list, start attempt, save response, submit, resume, read released result | Enrolled `STUDENT` (No answer keys!) |

*(Confirm URL scoping preference `/api/v1/teacher/...` vs top-level `/api/v1/assessments/...` consistently with Modules `04`/`05` during `AM-01` Task B.)*
