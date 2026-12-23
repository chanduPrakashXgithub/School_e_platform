# Google Gemini AI Integration

## Architecture
The platform integrates the official **`@google/genai` SDK (`3.12.0`)** via the **Interactions API** (`client.interactions.create(...)`) inside **`backend/src/modules/lesson-studio/gemini-ai.service.js`**.
All calls execute exclusively on the backend with `store: false`, strict JSON Schema `response_format`, Zod validation, XSS sanitization, and hourly quota enforcement via `ai_usage_logs`.

## Environment Configuration
Set in `backend/.env` (never in `frontend/.env`; `.env` is ignored by Git; placeholders live in `backend/.env.example`):
```env
AI_PROVIDER=gemini
GEMINI_API_KEY=
GEMINI_MODEL=
AI_REQUEST_TIMEOUT_MS=60000
AI_TEACHER_HOURLY_LIMIT=30
AI_STUDENT_HOURLY_LIMIT=20
```
- The API key is never exposed in HTTP responses, frontend bundles, logs, or error messages.
- Configured live model tested: `gemini-helium`.

## API Endpoints
### Teacher (Teaching Studio Workspace)
- `GET /api/v1/teacher/workspace/ai/status` — provider, model, configured boolean, hourly remaining quota (no secrets).
- `GET /api/v1/teacher/workspace/ai/usage` — teacher's usage totals (requests, tokens, estimated cost).
- `POST /api/v1/teacher/workspace/lessons/:lessonId/ai/generate` — generate complete structured lesson grounded in authorized approved Teaching Resources (all 11 teaching styles, difficulty, depth, language, duration, knowledge level, objectives, additional instructions). Preserves teacher-authored sections and **never auto-publishes**.
- `POST /api/v1/teacher/workspace/lessons/:lessonId/ai/section-action` — single-section actions (`SECTION_GENERATE`, `SECTION_REGENERATE`, `SIMPLIFY`, `EXPAND`, `MORE_EXAMPLES`, `PRACTICE_QUESTIONS`, `QUIZ`, `REVISION_NOTES`, `IMPROVE`, `TRANSLATE`, `ACTIVITIES`).

### Student (Lesson Player)
- `POST /api/v1/student/learning/lessons/:lessonId/ai-assist` — `EXPLAIN_SIMPLER`, `SUMMARIZE`, or `PRACTICE_QUESTIONS`. Strictly authorized against published lessons assigned to the student's enrolled section; blocks unpublished drafts and private notes.

## Source Grounding & Safety
- When approved Teaching Resources are selected, extracted chunks with resource ID, version, title, and locator are passed to Gemini. Sections grounded in source text are tagged `SOURCE_DERIVED`; AI additions are tagged `AI_GENERATED`. Gaps trigger `insufficientSource=true` and `missingInfoNotes`.
- When no resource is selected, generation is clearly flagged `unverifiedGeneral=true`.
- Every Gemini response is parsed as JSON, validated with Zod, and stripped of `<script>`, `<style>`, `<iframe>`, and inline event handlers.
- Failed generations always preserve the teacher's existing lesson sections.

## Usage Tracking & Free-Tier Quota Considerations
Migration `016_gemini_ai_usage_tracking.sql` adds `ai_usage_logs` capturing `user_id`, `user_role`, `operation_type`, `model_name`, `input_tokens`, `output_tokens`, `thought_tokens`, `total_tokens`, `estimated_cost_usd`, `duration_ms`, `status`, and `error_category`.
Both Express rate limiting and hourly per-user DB quotas prevent accidental quota exhaustion. Upstream `429 / RESOURCE_EXHAUSTED` returns a friendly retry message (`AI_QUOTA_EXCEEDED`).

## Error Mapping
| Condition | HTTP | Code |
| --- | --- | --- |
| Missing `GEMINI_API_KEY` | `503` | `AI_NOT_CONFIGURED` |
| Missing/invalid `GEMINI_MODEL` | `503` | `AI_INVALID_MODEL` |
| Upstream quota / hourly limit | `429` | `AI_QUOTA_EXCEEDED` / `AI_RATE_LIMIT_EXCEEDED` |
| Request timeout | `504` | `AI_TIMEOUT` |
| Malformed JSON / schema mismatch / empty output | `502` | `AI_INVALID_OUTPUT` |
| Safety refusal | `422` | `AI_REFUSED` |

## Testing Summary (Mocked vs Live)
- **Mocked automated backend suite (`npm test` → `backend/test/gemini-ai/gemini-ai.test.js`):** **165/165 passed** (`0` failed), covering missing key/model (`503`), HTML stripping, source-grounded vs unverified general, invalid JSON (`502`), quota (`429`), timeout (`504`), hourly limit (`429`), teacher ownership RBAC (`403`), unapproved resource rejection (`403`), draft preservation, and student draft restriction (`403`/`404`).
- **Mocked frontend Vitest (`frontend/src/test/gemini-ai-studio.test.tsx`):** **10/10 files, 35/35 tests passed**; verifies status badge (no key leak), AI modal generation, unverified-general warning, and preservation of teacher-authored sections.
- **Production frontend checks:** `tsc --noEmit` (`0` errors), `eslint .` (`0` errors, `0` warnings), `npm run build` (`2.41s`).
- **Live Gemini API verification (`@google/genai` `3.12.0`, `GEMINI_MODEL=gemini-helium`):** **PASSED** — `generateCompleteLesson` returned **14 Zod-validated structured lesson sections** grounded in the supplied `Algebra Notes` excerpt (`unverifiedGeneral: false`, `inputTokens: 824`, `outputTokens: 3049`, `totalTokens: 8061`).

## Manual Verification Steps
1. Open **Teacher → Teaching Studio** (`/teacher/studio-workspace`).
2. Confirm the header badge shows `Gemini: gemini-helium (X/30 left)`.
3. Select or create a lesson draft, click **Generate with AI**, optionally check approved Teaching Resources, choose a teaching style/difficulty/language, and click **Generate Lesson Draft**.
4. Confirm structured sections appear with `SOURCE_DERIVED` / `AI_GENERATED` badges and the lesson stays a **Draft** (not auto-published).
5. Click **Simplify** / **Quiz** / **Examples** on a single section and confirm only that section updates.
6. Preview, publish to an assigned section, then open **Student → My Learning → Lesson** and test the **AI Study Assistant** card (**Explain Simpler**, **Summarize**, **Practice Questions**).
