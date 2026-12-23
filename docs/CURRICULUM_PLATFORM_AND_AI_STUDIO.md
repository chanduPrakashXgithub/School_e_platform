# Curriculum Platform, Content Ingestion, AI Studio & Video Pipeline

**Last Verified:** 2026-12-23  
**Migration:** [`013_curriculum_ingestion_ai_media.sql`](file:///E:/School_Learning_platform/backend/src/database/migrations/013_curriculum_ingestion_ai_media.sql)

---

## 1. Core Architectural Rule
**Course Admin controls the official curriculum and approved source materials. Teachers create independent, style-customized lessons using only those approved materials for their assigned sections. Students receive the same curriculum objectives delivered by their own section's teacher.**

---

## 2. Database Schema Extensions (Migration `013`)
1. `class_subject_mappings` — explicit academic-year mapping of classes to subjects (`UNIQUE (school_id, academic_year_id, class_id, subject_id)`).
2. `curriculum_versions` — official curriculum publication snapshots (`DRAFT`, `PUBLISHED`, `ARCHIVED`) per year/class/subject.
3. `curriculum_source_resources` — multi-format source catalog (`MANUAL`, `PDF`, `DOCUMENT`, `EXCEL`, `POWERPOINT`, `VIDEO`, `IMAGE`, `WEBSITE_URL`), processing & approval statuses, checksums, private storage keys.
4. `curriculum_source_versions` — full upload/version history per source resource.
5. `content_processing_jobs` — background extraction queue (`QUEUED`, `PROCESSING`, `COMPLETED`, `FAILED`) with attempt counts and retry support.
6. `extracted_content_chunks` — searchable normalized excerpts (`FULLTEXT KEY ft_ecc_search`) with exact `source_locator` (`Page N`, `Slide N`, `Sheet: Name`, `Section N`) and structured table/probe JSON.
7. `lesson_source_references` — links teacher lessons to exact source resource versions; automatically flagged `needs_review = 1` with teacher notification when Course Admin replaces an approved source.
8. `lesson_generation_jobs` — source-grounded AI generation records, teaching style, mode (`COMPLETE_LESSON`, `TOPIC_EXPLANATION`, `PRESENTATION`, `TEACHING_NOTES`, `ANIMATED_LESSON`, `PRACTICE_ASSESSMENT`, `REVISION_MATERIAL`), provenance, and insufficient-source flags.
9. `animated_video_jobs` — storyboard JSON, real `WEBVTT` subtitles, honest external provider statuses, local `ffmpeg` H.264 MP4 output storage key.
10. `classroom_recordings` — opt-in consent-verified (`consent_confirmed = 1`) live class recordings with `TEACHER_ONLY` or `SECTION_STUDENTS` visibility.

---

## 3. Content Ingestion & Processing Pipeline
- **Manual Content:** Structured text/formulas/tables indexed directly into searchable chunks.
- **DOCX / PPTX / XLSX:** Pure-Node ZIP OOXML reader (`zlib.inflateRawSync` with zip-bomb entry & size bounds) extracting headings/paragraphs (`DOCX`), `Slide N` text (`PPTX`), and selectable worksheets/headers/rows (`XLSX`).
- **CSV:** Full RFC-4180 parser producing structured table headers & rows.
- **PDF:** Pure-Node stream & `FlateDecode` text extractor with `Page N` locators. Image-only scanned PDFs honestly flag `REVIEW_REQUIRED` (`OCR_PROVIDER_NOT_CONFIGURED`).
- **Video (`MP4`/`WEBM`):** Real local `ffprobe` metadata extraction (duration, codec, resolution); honestly reports `TRANSCRIPTION_PROVIDER_NOT_CONFIGURED` for transcripts.
- **Image (`PNG`/`JPEG`/`WEBP`):** Private storage with HMAC-signed preview tickets; OCR flagged unless configured.
- **Website URL (SSRF-Hardened):** Validates HTTP/HTTPS only, rejects embedded credentials, resolves DNS and blocks private/loopback/link-local/cloud-metadata/IPv6-ULA IPs on **every redirect hop** (max 3), 8s timeout, 2 MB cap, strips `<script>`, `<style>`, `<iframe>`, and requires explicit section selection before import.

---

## 4. Source-Grounded AI & Animated Video Boundaries (Honest Provider Status)
| Capability | Environment Key / Binary | Behavior When Unconfigured |
|---|---|---|
| External LLM synthesis | `GEMINI_API_KEY` or `OPENAI_API_KEY` | Runs deterministic `SOURCE_GROUNDED_LOCAL` synthesis using **only** retrieved approved chunks with exact citations; flags `insufficientSource: true` when no approved sources exist |
| Video MP4 export | Local `ffmpeg` binary | **Verified installed on host** (`ffmpeg 8.0`); renders valid `1280x720` H.264/yuv420p MP4 canvas + real `WEBVTT` subtitles |
| AI Voice Narration (TTS) | `TTS_API_KEY` / `ELEVENLABS_API_KEY` | Honestly marks `PROVIDER_UNAVAILABLE` (does not fabricate narration) |
| AI Scene Illustrations | `OPENAI_API_KEY` / `GEMINI_API_KEY` | Honestly marks `PROVIDER_UNAVAILABLE` |
| PDF OCR / Video Transcription | External OCR / Whisper provider | Honestly flags `REVIEW_REQUIRED` / `*_PROVIDER_NOT_CONFIGURED` |

---

## 5. New API Endpoints
- **Course Admin Platform (`/api/v1/course-admin/*`, `CONTENT_ADMIN`):**
  - `GET /platform-overview`
  - `GET/POST /academic/years`, `POST /academic/years/:yearId/activate`
  - `GET/POST /academic/classes`, `POST /academic/sections`
  - `GET/POST/DELETE /academic/class-subject-mappings`
  - `GET /curriculum/versions`, `POST /curriculum/versions/publish`
  - `POST /teacher-assignments/bulk`
  - `GET /content-library`, `GET /content-library/:resourceId`, `POST /content-library/:resourceId/{approve,publish,reject,archive}`, `GET /content-library/download/:token` (HMAC-signed)
  - `POST /content-ingestion/manual`, `POST /content-ingestion/upload` (binary raw), `POST /content-ingestion/url/preview`, `POST /content-ingestion/url/import`
  - `GET /processing-queue`, `POST /processing-queue/:jobId/retry`
  - `GET /live-classes`
- **Teacher AI Lesson Studio (`/api/v1/teacher/lesson-studio/*`, `TEACHER`):**
  - `GET /capabilities`
  - `GET /curriculum-explorer`
  - `GET /approved-sources/:resourceId/chunks`
  - `POST /generate`, `GET /generations`
  - `GET/POST /videos`, `POST /videos/:jobId/render`, `GET /videos/stream/:token` (HMAC-signed)
  - `GET /live-classroom/sessions/:sessionId/attendance`
  - `GET/POST /live-classroom/sessions/:sessionId/recordings`
- **Student Recordings (`/api/v1/student/live-classroom/recordings`, `STUDENT`):**
  - Returns only `READY` recordings with `visibility = 'SECTION_STUDENTS'` matching the student's active enrolled section.
