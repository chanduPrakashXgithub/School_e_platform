# Student Portal — Product and Functional Specification

> **Document status:** Proposed product specification for implementation.
> **Feature prefix:** SE (Student Experience).
> **Target users:** Enrolled students in the school's supported classes and sections.

## 1. Product objective

Provide each student with a simple, age-appropriate learning workspace that answers five questions:

1. What should I learn today?
2. Where can I continue a lesson?
3. What assessments or live classes need my attention?
4. What have I understood, and which concepts need revision?
5. Where can I find school messages and important updates?

The portal is a student consumption and participation surface. Teachers remain the owners of lesson authoring, assessment authoring, grading, teaching schedules and classroom controls.

## 2. Student context and eligibility

A student is an authenticated user whose role is STUDENT and who has an active or historically valid student enrollment for the school.

The backend must resolve the student's identity from the JWT-authenticated user. The student frontend must not select an arbitrary student profile or submit a school identifier to switch tenants.

The active enrollment determines the current class, section, academic year and current subject scope. Historical enrollments may be used to allow revision of previously studied material. Future-class content is not automatically visible: it must be explicitly unlocked by an authorized teacher or other approved school authority.

If a student has no active enrollment, show a useful account/enrollment state and contact-school guidance. Do not invent a class, section or subject.

## 3. Navigation and information architecture

Primary navigation:

| Navigation item | Route | Purpose |
|---|---|---|
| Home | /student/dashboard | Daily overview and next actions |
| My Learning | /student/learning | Subject, topic and lesson discovery |
| Assessments | /student/assessments | Assigned assessments and attempts |
| Timetable | /student/timetable | Student's current-section schedule |
| Live Classes | /student/live-classroom | Upcoming and active sessions |
| My Progress | /student/progress | Own learning evidence and concept mastery |
| Notifications | /student/notifications | Alerts and announcements |
| Messages | /student/communication | Approved school communication |
| Profile & Settings | /student/profile | Personal information and preferences |

The Messages item may be hidden until the school communication policy and student-facing backend routes are implemented.

On mobile, use a compact navigation pattern that preserves access to the main learning actions. Do not copy the teacher sidebar one-to-one; student navigation should prioritize learning, today's schedule and upcoming work.

## 4. Feature requirements

### SE-01 — Authentication and role-aware entry

**Priority:** P0

- Sign in using the existing school code, email and password contract.
- Revalidate the access token through the shared /api/v1/auth/me endpoint.
- Route STUDENT users to /student/dashboard.
- Route TEACHER users to the existing /teacher/dashboard.
- Never allow a student to enter /teacher routes or a teacher to enter /student routes.
- Display a clear role/access error rather than silently redirecting a valid student to the teacher login flow.
- Preserve secure logout, session expiry and unauthorized-response handling.

### SE-02 — Student dashboard

**Priority:** P0

The dashboard is a read-only summary, not a second source of truth.

Required sections:

- Greeting and current academic identity: class, section and academic year.
- Today's lessons or next scheduled class.
- Continue Learning card for the most recently active incomplete lesson.
- Upcoming assessments with availability window and attempt status.
- Next live-class session and a Join action when the session is eligible.
- A concise progress snapshot based only on available evidence.
- Recent unread notifications or school announcements.
- Quick links to My Learning, Assessments and Timetable.

Rules:

- Prefer actionable information over decorative KPI cards.
- Each card must navigate to its authoritative feature.
- A missing upstream source must produce an explicit unavailable state.
- No official attendance percentage is to be shown because the attendance domain is not implemented.
- Empty states must explain what the student can do next.

### SE-03 — My Learning

**Priority:** P0

Students can discover learning material based on their enrollment and granted access.

Required experience:

- Show subjects associated with the student's current academic scope.
- Show units, chapters and topics where the curriculum data is available.
- Provide filters for subject, topic and learning state.
- Organize content into Current Learning, Revision and Unlocked Learning.
- Show only published student-visible lesson versions.
- Show lesson title, subject, topic, estimated duration and learning status where available.
- Resume an in-progress lesson from the saved position.
- Do not show teacher drafts or resources whose visibility rules do not include the student.

Access rules:

- Current learning: content assigned or published for the student's enrolled section and academic scope.
- Revision: content connected to the student's valid previous enrollment history.
- Unlocked learning: content explicitly granted by an authorized teacher or approved school rule.
- Future content: hidden by default until an explicit unlock exists.

### SE-04 — Student lesson player

**Priority:** P0

The lesson player consumes the immutable published lesson version. It must not render the teacher's current draft.

Expected behaviour:

- Display the published lesson title, objectives, stages and student-visible content blocks.
- Support the block types delivered by the backend where a safe student renderer exists: text, image, video, audio, formula, diagram, chart, PDF, presentation, animation and interactive activity.
- Follow stage and block order from the published version.
- Respect ALL and STUDENT visibility. Remove TEACHER blocks and speaker notes on the server before returning the student payload.
- Support stage navigation, previous/next block, resume and a clear exit action.
- Save progress using server-authoritative timestamps and idempotent requests.
- Display completion only when the backend's completion rule is satisfied.
- Preserve a clear distinction between viewing a lesson and demonstrating concept understanding.

Learning adaptation:

- The first release should use authored content and teacher-approved variants.
- A simpler explanation, visual model or alternate modality may be offered when the published lesson contains one.
- Do not claim that an AI model has personalized a lesson unless an approved model, policy, evaluation and API are implemented.
- Future advancement must be based on an explicit access grant, not a client-side query parameter.

### SE-05 — Assessments

**Priority:** P0

Use the existing student assessment APIs. Do not build a second assessment engine in the frontend.

Student workflow:

1. Browse available, upcoming, in-progress and completed assignments.
2. Open assignment details and review instructions, duration, marks, attempt allowance and availability.
3. Start an attempt only when the assignment is available and the student is eligible.
4. Resume an existing in-progress attempt.
5. Save responses and retain the current attempt state.
6. Submit the attempt with confirmation.
7. View the permitted attempt summary or result only when the release policy allows it.

Security and integrity:

- Never send answer keys, rubrics or teacher evaluation hints to the student unless a specific post-release feedback rule permits them.
- Do not let the client decide the attempt limit, timer deadline, eligibility or result release.
- Handle duplicate submission, network interruption, expiry and server rejection safely.
- Display pending manual grading as pending, not as zero marks.

### SE-06 — Student timetable and calendar

**Priority:** P1

- Show schedule entries associated with the student's active section and academic year.
- Support day, week and month views.
- Display subject, teacher where permitted, room, start/end time and lesson/live-session links.
- Respect school timezone, timetable exceptions, holidays and closures.
- Distinguish scheduled, cancelled and completed entries.
- Do not expose schedules or sections belonging to other students or schools.

### SE-07 — Live classroom

**Priority:** P0 integration

Reuse the existing student live-classroom APIs and WebSocket gateway.

Student actions:

- View eligible sessions for the student's enrollment.
- Join an eligible session.
- Wait in the waiting room until admitted when configured.
- View synchronized presentation state.
- Respond to a live activity or poll.
- Submit a classroom question.
- Send or read session chat according to moderation policy.
- Reconnect and recover the latest server snapshot.

Students must never receive teacher presentation controls, participant moderation actions or session administration capabilities.

### SE-08 — My Progress

**Priority:** P1

The student sees only their own learning evidence.

Required sections:

- Overall learning summary with a clearly defined time window.
- Subject-level overview.
- Topic or concept mastery where enough evidence exists.
- Recent released assessment results.
- Lesson engagement/completion history when that tracking is implemented.
- Suggested revision based on evidence and approved rules.

Metric rules:

- Each percentage must have a documented numerator, denominator and source.
- Distinguish NOT_ASSESSED, INSUFFICIENT_DATA, PARTIAL and UNAVAILABLE.
- Do not treat no evidence as failure or zero mastery.
- Do not show unpublished assessment results.
- Do not show teacher-only intervention queues or peer comparisons.
- Official attendance remains unavailable until an attendance domain is commissioned.

### SE-09 — Notifications and announcements

**Priority:** P1

- List notifications addressed to the authenticated student.
- Show unread count and read state.
- Open notification details and navigate to a valid in-portal destination.
- Mark one notification or all notifications as read.
- List announcements whose audience includes the student's school/class/section.
- Display expiry and acknowledgment requirements.
- Do not expose teacher-only announcements or another user's notification records.

### SE-10 — Communication

**Priority:** P2, policy-dependent

Proposed capabilities:

- Student-to-authorized-teacher direct conversation.
- School or class announcements through a controlled channel.
- Conversation history, read state and message reporting.
- Safe attachment handling only if school policy and media scanning support it.

Before release, decide who students may contact, whether class-group replies are allowed, moderation and reporting escalation, message retention and age-appropriate safeguarding. Direct student-to-student messaging and guardian conversations are not part of the first release. Guardian accounts are not currently supported by the platform.

### SE-11 — Profile and settings

**Priority:** P1

- Display the student's basic identity and school enrollment information.
- Clearly mark school-managed fields such as admission number, roll number, class, section and enrollment as read-only.
- Allow only explicitly approved self-editable fields.
- Reuse shared password/session security flows.
- Support theme, language, date/time and accessibility preferences where the backend accepts them.
- Do not expose guardian contact information, emergency contact, address or health-related profile fields in the general student profile by default.

## 5. Global experience requirements

Every feature must provide:

- Initial loading state.
- Empty state.
- Error and retry state.
- Permission-denied or unavailable state.
- Responsive desktop, tablet and mobile layout.
- Keyboard operation and visible focus.
- Screen-reader labels and semantic headings.
- Text alternatives for meaningful images and media controls.
- Status communication that does not rely on colour alone.
- Respect for reduced-motion and high-contrast preferences.

## 6. Release priorities

| Release | Features |
|---|---|
| P0 — Student learning MVP | SE-01 authentication, SE-02 dashboard, SE-03 My Learning, SE-04 lesson player and progress persistence, SE-05 assessments, SE-07 live-classroom integration |
| P1 — Student operations | SE-06 timetable, SE-08 progress, SE-09 notifications/announcements, SE-11 profile/settings |
| P2 — Governed collaboration and adaptation | SE-10 messaging, richer teacher-unlocked future learning, authored adaptive variants and optional AI-assisted learning after approval |

## 7. Out of scope for this specification

- Official attendance capture or attendance percentages.
- Fees, payments, transport and library circulation.
- Guardian login.
- Student-to-student social networking.
- Student grade editing or teacher grading controls.
- AI-generated lesson content without a governed implementation.
