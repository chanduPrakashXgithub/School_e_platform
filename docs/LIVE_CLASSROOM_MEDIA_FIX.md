# Live Classroom Media Fix — Teacher Camera, Microphone & Screen Sharing

## 1. Original Root Causes Identified
Tracing `Teacher Browser → /ws/live-classroom Signaling → Student Browser` uncovered **8 concrete defects** explaining why the teacher's local preview worked while students could not see or hear the teacher's camera, microphone, or shared screen:

1. **No renegotiation on screen share (`useWebRtcClassroom.ts`)**: `replaceOutboundVideoTrack()` called `pc.addTrack()` when no prior camera sender existed **without** creating/sending a new `RTC.OFFER`, so screen sharing never reached students. Even when camera was enabled, `replaceTrack()` overwrote the camera instead of sending camera and screen as separate tracks.
2. **Unbuffered ICE candidates (`InvalidStateError`)**: Incoming `RTC.ICE_CANDIDATE` frames arriving before `pc.setRemoteDescription()` finished threw `InvalidStateError` and were silently swallowed by `catch {}`, stalling ICE connectivity before media flowed.
3. **Offer glare & missing Perfect Negotiation**: `PRESENCE.LIST`, `PRESENCE.JOINED`, and `RTC.PEER_READY` plus unconditional `pc.createOffer()` in `ensureLocalMedia()` collided whenever both peers negotiated simultaneously; failures were silently swallowed.
4. **No `camera` vs `screen` stream separation or metadata**: `pc.ontrack` replaced `remoteStreams` entries strictly by `userId` (`prev.filter((r) => r.userId !== peerId)`), so a second stream (screen share) overwrote the teacher's camera stream (or vice versa), and the backend had no `RTC.TRACK_META` relay to identify which `stream.id` was camera vs screen share.
5. **Missing remote track lifecycle re-renders**: `ParticipantVideoTile` evaluated `stream.getVideoTracks()` only during render, without listening to `track.onunmute`, `track.onmute`, or `track.onended`, leaving tiles stuck on placeholders or frozen when sharing stopped.
6. **Hidden `<video>` suppressing audio & missing `play()` / autoplay unlock**: Setting `display: "none"` on `<video>` when video was absent throttled remote microphone playback and never called `el.play()`, nor surfaced an autoplay unlock control when browsers rejected unmuted playback (`NotAllowedError`).
7. **Infinite HTTP refetch loop in Teacher console (`LiveClassroomPage.tsx`)**: `loadConsoleData` listed `providerInfo` in its `useCallback` dependencies and unconditionally called `setProviderInfo(snap.provider)`, causing repeated snapshot/participant refetches that churned UI state.
8. **Student UI rendering gaps (`StudentLiveClassroomPage.tsx`)**: Hardcoded `isMicMuted={false}` / `isCameraOff={false}` on remote tiles, never fetched `/participants`, used the same `teacherStream` for both camera and screen share, ignored `?sessionId=` deep links, and lacked a fallback state while screen-share video negotiated.

## 2. Files Inspected
- `backend/src/modules/live-classroom/classroom.service.js`
- `backend/src/modules/live-classroom/video-provider.service.js`
- `backend/src/core/realtime/websocket-gateway.js`
- `frontend/src/features/live-classroom/hooks/useWebRtcClassroom.ts`
- `frontend/src/features/live-classroom/components/ParticipantVideoTile.tsx`
- `frontend/src/features/live-classroom/LiveClassroomPage.tsx`
- `frontend/src/features/student/live-classes/StudentLiveClassroomPage.tsx`
- `frontend/src/features/student/api/student-live-classes.api.ts`
- `frontend/src/shared/api/client.ts` & `frontend/vite.config.ts`

## 3. Exact Files Changed
1. **`backend/src/modules/live-classroom/classroom.service.js`**
   - Added authenticated, room-scoped `RTC.TRACK_META` signaling relay (sanitizes `cameraStreamId`, `screenStreamId`, `micEnabled`, `cameraEnabled`, `screenEnabled`) strictly inside `school:{schoolId}:session:{sessionId}`.
2. **`frontend/src/features/live-classroom/hooks/useWebRtcClassroom.ts`**
   - Implemented **Perfect Negotiation** (`isPolitePeer`, `makingOffer`, `ignoreOffer`, `isSettingRemoteAnswerPending`, `pc.onnegotiationneeded`).
   - Added per-peer **ICE candidate queueing** (`pendingCandidates`) flushed immediately after `setRemoteDescription`.
   - Separated **camera/mic senders** (`cameraSenders`) from **screen-share senders** (`screenSenders`) so teachers can keep camera & mic ON while simultaneously sharing their screen; stopping screen share calls `pc.removeTrack()` without affecting camera/mic.
   - Added **`RTC.TRACK_META`** broadcast on connect, peer join, track change, mute/unmute, and screen start/stop.
   - Keyed received streams by `(userId, streamId)` and exposed separate **`remoteStreams`** and **`remoteScreenStreams`** arrays plus live `peerConnectionStates`, `mediaVersion`, `audioBlocked`, and `unlockAudio()`.
   - Wired `track.onunmute`, `track.onmute`, and `track.onended` listeners to trigger immediate UI updates.
3. **`frontend/src/features/live-classroom/components/ParticipantVideoTile.tsx`**
   - Kept `<video>` mounted in the DOM (using `opacity` instead of `display: none`) so decoders never stall.
   - Added a dedicated always-mounted **`<audio autoPlay playsInline>`** element for remote streams so teacher microphone audio continues cleanly even when the teacher's camera is off.
   - Explicitly calls `play()` and invokes `onAutoplayBlocked` when browsers block unmuted playback.
4. **`frontend/src/features/live-classroom/LiveClassroomPage.tsx`**
   - Fixed the infinite refetch loop by removing `providerInfo` from `loadConsoleData` dependencies and only updating when values change.
   - Added live **`RTC Peers`** diagnostic badge (`connected/total`).
   - Kept teacher camera tile visible in the grid while local screen share or remote screen share occupies the main stage.
   - Added **`Enable Audio`** autoplay recovery banner.
5. **`frontend/src/features/student/live-classes/StudentLiveClassroomPage.tsx`** & **`student-live-classes.api.ts`**
   - Added `listSessionParticipants`, live `?sessionId=` deep-link auto-join, `Media Peers` diagnostic badge, and **`Click to Enable Audio`** autoplay unlock banner.
   - Prominently renders `remoteScreenStreams[0]` in the main teaching stage **simultaneously** with teacher camera and peer cameras in the grid.
   - Uses real `RTC.TRACK_META` + participant mute/camera/hand-raise states instead of hardcoded `false`.

## 4. Room & Token Consistency Verified
- Both teacher and student join the canonical room `slp-s{schoolId}-cls{sessionId}` (media provider) and `school:{schoolId}:session:{sessionId}` (WebSocket signaling).
- Backend enforces school tenant, teacher host ownership, and active student section enrollment before upgrading `/ws/live-classroom` or relaying any `RTC.*` frame.
- `RTC.OFFER`, `RTC.ANSWER`, `RTC.ICE_CANDIDATE`, and `RTC.TRACK_META` are forwarded only to authorized participants in the exact same room.

## 5. Automated Verification Results
- **Backend test suite (`npm test`):** **158/158 passed** (`0` failed, including `RTC.OFFER` and `RTC.TRACK_META` room-scoped WebSocket signaling relay tests in `backend/test/live-classroom/live-classroom-v2.test.js`).
- **Frontend `tsc --noEmit`:** `0` errors.
- **Frontend `eslint .`:** `0` errors, `0` warnings.
- **Frontend `vitest run`:** **9/9 test files, 34/34 tests passed**.
- **Frontend production build (`npm run build`):** built cleanly in `2.25s`.
- **Manual two-browser media verification:** Required manually in Chrome/Edge over `localhost` or HTTPS (automated Node/jsdom tests do not capture real webcam/microphone/screen hardware streams).

## 6. Remaining Configuration / External Infrastructure
- Currently running in **`WEBRTC_MESH`** mode (no `LIVEKIT_*` or `TURN_*` env vars configured in `backend/.env`).
- Local/same-LAN testing works via STUN (`stun:stun.l.google.com:19302`). Across restrictive corporate/school NATs or mobile networks, configure a **TURN** server (`TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL`).
- For classes larger than ~12 simultaneous participants or server-side cloud recording, configure **LiveKit SFU + Egress** (`LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVE_RECORDING_ENABLED=true`).

## 7. Manual Two-Browser Verification Procedure
1. Start backend (`http://127.0.0.1:5000`) and frontend (`http://localhost:5173`).
2. **Browser A (Chrome/Edge normal window):** Log in as Teacher (`teacher@pilotschool.example` / `Teacher@12345`, school `PILOT-001`) → **Live Classes** → Schedule/Enter a `LIVE` session for Class 1 Section A.
3. **Browser B (Incognito / separate browser profile):** Log in as Student (`student@pilotschool.example` / `Student@12345`, school `PILOT-001`) → **Live Classes** → click **Join Session** on the same session.
4. Confirm both headers show `WS: connected` and `RTC Peers: 1/1` / `Media Peers: 1/1`.
5. On Teacher: click **Start Video** → allow camera → confirm Student sees live teacher video.
6. On Teacher: click **Unmute** → allow mic → confirm Student hears teacher audio (if browser prompts autoplay, click **Click to Enable Audio**).
7. On Teacher: click **Share Screen** → select a window/tab → confirm Student sees the shared screen in the main stage **AND** still sees the teacher camera tile below.
8. On Teacher: click **Stop Share** (or browser Stop sharing bar) → confirm Student's shared-screen stage closes while teacher camera & audio stay active.
9. Test reverse join order (Student joins before Teacher) and page refresh reconnect.
10. On Teacher: click **End Class** → confirm Student receives the session-ended update and local media stops.
