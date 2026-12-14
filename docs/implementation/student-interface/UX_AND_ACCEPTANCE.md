# Student Portal — UX, Accessibility and Acceptance Criteria

> **Purpose:** Testable screen and interaction requirements for the Student Experience Track.

## 1. Experience principles

1. Learning-first: the next meaningful learning action is more prominent than vanity statistics.
2. Clear language: labels and instructions suit a broad school-age audience.
3. Predictable navigation: the student can always return to Home, My Learning or the active task.
4. Evidence-based: the interface distinguishes viewed, in progress, completed, assessed and mastered.
5. Safe by default: the student only sees their own records and content published or explicitly unlocked for them.
6. Accessible: content is readable, controls are operable and status is communicated through more than colour.
7. Resilient: a temporary failure in one backend source does not blank the whole dashboard.

## 2. Screen acceptance criteria

### Login and role routing

- A STUDENT account can complete the shared login flow.
- The app revalidates the authenticated role through /auth/me.
- A STUDENT is redirected to /student/dashboard.
- A TEACHER continues to reach /teacher/dashboard.
- A STUDENT opening a /teacher URL is denied or redirected to their student home.
- A TEACHER opening a /student URL is denied or redirected to the teacher home.
- A locally modified role value does not grant access.

### Student dashboard

- Student name and enrollment context come from authenticated server data.
- Today's classes use the school's timezone.
- Continue Learning opens the exact authorized lesson and restores saved progress.
- Upcoming assessment cards link to the assignment details.
- Join Live Class is shown only when the session is eligible.
- Unavailable attendance is labelled unavailable or omitted; it is never shown as 0%.
- Empty states are meaningful for students with no assignments, lessons or active enrollment.
- Each dashboard section handles its own source error where possible.

### My Learning

- Subject list reflects the student's permitted academic scope.
- Lessons are grouped correctly into current, revision and explicitly unlocked learning.
- Draft and unpublished lesson versions are never listed.
- A student cannot access a different school's lesson by changing an ID.
- A student cannot access future content by changing a query parameter.
- Search, filters and pagination do not expand authorization scope.

### Lesson player

- Only the published immutable lesson version is rendered.
- Teacher-only blocks and speaker notes are absent from the returned payload and rendered UI.
- Stage/block ordering matches the published version.
- Media with a failed or expired URL displays a recoverable error.
- Resume restores the last saved position where supported.
- Repeated progress requests do not create duplicate completion records.
- A lesson is not marked complete merely because it was opened.
- Unsupported block types show a clear fallback.

### Assessments

- Student sees only assigned assessments for which they are eligible.
- Assignment details show the server-returned availability and attempt rules.
- Start attempt is disabled or rejected when outside the availability window.
- Existing attempts resume instead of creating an unintended duplicate attempt.
- Responses survive page reload and network recovery when the backend confirms they were saved.
- Duplicate submission is handled safely.
- Unreleased results and answer keys are not exposed.
- Pending manual grading is shown as pending.

### Timetable and live classroom

- Timetable shows only the student's enrolled section.
- School timezone and timetable exceptions are respected.
- Cancelled/changed sessions are represented accurately.
- A student outside the enrolled section cannot join a session.
- Waiting-room state and admission are reflected correctly.
- Reconnection restores a valid server snapshot.
- Students cannot invoke teacher-only session commands.

### Progress and communication

- Progress page shows the authenticated student's own data only.
- Every displayed metric has an evidence definition and source.
- No evidence is labelled NOT_ASSESSED or INSUFFICIENT_DATA, not zero mastery.
- Notifications are scoped to the authenticated user.
- Mark-read actions update the displayed unread state.
- Student messaging is not released until the contact policy and safeguarding rules are approved.

### Profile and preferences

- School-managed identity and enrollment fields are read-only.
- Sensitive guardian and emergency data are not exposed by default.
- Password and session actions reuse the shared authentication implementation.
- Theme and accessibility preferences persist through the supported backend contract.

## 3. Accessibility acceptance baseline

Target WCAG 2.2 AA.

- All functionality is usable with a keyboard.
- Focus is visible and follows a logical order.
- Dialogs and menus receive and return focus correctly.
- Form fields have programmatic labels and useful validation messages.
- Text and controls meet the relevant contrast requirements.
- Headings and landmarks describe the page structure.
- Screen readers receive status changes for saved progress, errors and attempt submission.
- Meaningful images have alternative text.
- Audio/video includes captions, transcripts or an equivalent accessible alternative when the content owner supplies them.
- Motion-heavy content respects reduced-motion settings and provides pause/stop controls.
- Touch targets are practical on mobile screens.
- Assessment interactions do not rely on drag-only or colour-only mechanics.

## 4. Required automated test coverage

### Frontend unit tests

- Role redirect and route guard.
- Dashboard loading, partial source failures and empty states.
- Subject and lesson filtering.
- Lesson block renderer by supported block type.
- Progress save retry and stale response handling.
- Assessment attempt state transitions.
- Timetable date/time display.
- Notification read state.
- Accessible form validation.

### Frontend integration tests

- Student login and /auth/me revalidation.
- Student dashboard data binding.
- Lesson list to lesson player to resume flow.
- Assessment details to start to save to submit to released summary.
- Live-class session list to join/reconnect.
- Role mismatch and unauthorized responses.
- Network loss and session expiry.

### Backend API tests

See the companion backend test specification. Frontend tests are not a substitute for backend authorization and tenant-isolation tests.

## 5. Manual smoke-test matrix

| Persona/state | Scenario | Expected result |
|---|---|---|
| Student with active enrollment | Login | Student dashboard opens |
| Student with no active enrollment | Login | Clear enrollment state; no fabricated class |
| Student with previous enrollment | Open Revision | Only permitted historical lessons appear |
| Student without future unlock | Open advanced lesson URL | Access denied/not found |
| Student with future unlock | Open granted lesson | Published student-safe lesson opens |
| Student with in-progress lesson | Resume | Last saved position is restored |
| Student with active assessment | Start and submit | Attempt follows server policy |
| Student with unreleased result | Open summary | Result remains unavailable |
| Student outside live session section | Join | Access denied |
| Teacher account | Login | Existing teacher portal remains unchanged |
| Student account | Direct /teacher URL | Teacher workspace is inaccessible |
| Teacher account | Direct /student URL | Student workspace is inaccessible |

## 6. Release checklist

- [ ] Product and messaging policy decisions recorded.
- [ ] Backend API specification implemented and verified.
- [ ] Student route guards verified independently from UI navigation.
- [ ] Teacher regression suite passes.
- [ ] Student integration suite passes.
- [ ] No mock or hard-coded academic data remains.
- [ ] No unpublished lesson, answer key or unreleased grade leaks.
- [ ] Tenant and student IDOR checks pass.
- [ ] Attendance is not represented as a fabricated metric.
- [ ] Mobile and accessibility checks pass.
- [ ] Frontend production build passes.
- [ ] Backend progress ledger and API documentation are synchronized.
