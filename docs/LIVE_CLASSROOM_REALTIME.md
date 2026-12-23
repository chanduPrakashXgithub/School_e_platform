# Real-Time Live Classroom & Teaching Studio Integration

## Overview
The Live Classroom module (`backend/src/modules/live-classroom/` + `frontend/src/features/live-classroom/` + `frontend/src/features/student/live-classes/`) provides real-time online classes integrated directly with **Teaching Studio** lessons, **screen sharing**, **camera/microphone**, **raise hand**, **chat**, **live polls & Q&A**, **attendance tracking**, and **optional recording**.

## Presentation Methods
- **Method A (Direct Teaching Studio Presentation):** Teachers attach any owned Teaching Studio lesson (`teacher_lesson_sections`) or published Classic Studio lesson inside the live room. Navigating sections/slides and zoom level synchronizes in real time over `/ws/live-classroom`. Only the host teacher can control presentation state.
- **Method B (Download & Screen Share):** Teachers export prepared Teaching Studio lessons to **PDF** (`pdfkit`) or **PPTX** (`pptxgenjs`) via `GET /api/v1/teacher/workspace/lessons/:lessonId/export?format=pdf|pptx` and share their screen via `navigator.mediaDevices.getDisplayMedia`. Screen sharing swaps the outbound video track via `RTCRtpSender.replaceTrack()` so audio/video stays connected without dropping peers.

## Video Provider Architecture
Implemented in `backend/src/modules/live-classroom/video-provider.service.js`:
| Provider | Selection | Best For |
| --- | --- | --- |
| `LIVEKIT` | Set `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | Production multi-participant SFU (100+ users) + LiveKit Egress recording |
| `JITSI` | Set `JITSI_DOMAIN` (optional `JITSI_APP_ID` / `JITSI_APP_SECRET`) | Self-hosted or managed Jitsi rooms |
| `WEBRTC_MESH` | Default when no external credentials are set | Local dev, LAN & small groups (up to ~12 participants) using built-in `/ws/live-classroom` signaling + configurable STUN/TURN |

### Environment Variables (optional)
```env
VIDEO_PROVIDER=auto            # auto | webrtc_mesh | livekit | jitsi
LIVEKIT_URL=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
JITSI_DOMAIN=
JITSI_APP_ID=
JITSI_APP_SECRET=
WEBRTC_ICE_SERVERS_JSON=       # JSON array of RTCIceServer objects
TURN_URL=
TURN_USERNAME=
TURN_CREDENTIAL=
LIVE_RECORDING_ENABLED=false   # Requires LiveKit Egress credentials
```

## Database Migration `015_live_classroom_realtime_v2.sql`
- Extends `classroom_sessions` (description, meeting_instructions, topic_id, expected_duration_minutes, video_provider, provider_room_name, recording_enabled, student media permissions).
- Extends `classroom_session_state` (`presentation_mode`, `active_section_index`, `active_presenter_user_id`, `screen_sharing_user_id`, `zoom_level`).
- Extends `classroom_session_participants` (`is_mic_muted`, `is_camera_off`, `is_hand_raised`, `hand_raised_at`, `can_speak`, `total_duration_seconds`, `rejoin_count`, `attendance_status`).
- Adds `classroom_attendance_events` (`JOIN`, `LEAVE`, `REJOIN`, `REMOVED`, `SESSION_END`) so reconnects never duplicate participant rows.
- Extends `classroom_recordings` (`provider_egress_id`, `error_message`).

## Security & Authorization
- Every WebSocket upgrade and REST call verifies JWT, tenant `school_id`, teacher assignment or active student section enrollment.
- WebRTC signaling (`RTC.OFFER`, `RTC.ANSWER`, `RTC.ICE_CANDIDATE`) relays strictly inside the same `school:{schoolId}:session:{sessionId}` room.
- Students cannot end sessions, control presentation mode/slides, mute peers, or access recordings not marked `SECTION_STUDENTS` + `READY`.
- Teachers can mute/revoke `can_speak` on students, never silently turn ON a student's microphone or camera.
- Server-side recording explicitly requires consent confirmation and returns `422 RECORDING_PROVIDER_UNAVAILABLE` when LiveKit Egress is not configured (never fabricates fake recordings).

## Browser Requirements
- Camera, microphone, and screen sharing require a secure context (**HTTPS** or `localhost` / `127.0.0.1`) and explicit user permission.
- Screen sharing uses desktop Chrome/Edge/Firefox `getDisplayMedia`; audio sharing depends on OS/browser tab capture support.

## Verification Status
- Backend integration test suite: `backend/test/live-classroom/live-classroom-v2.test.js`.
- Frontend Vitest suite: `frontend/src/test/live-classroom-v2.test.tsx`.
- **External services not verified in local env:** LiveKit SFU/Egress recording and TURN relay (no credentials set in `backend/.env`).
