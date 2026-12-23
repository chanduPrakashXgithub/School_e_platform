import { useCallback, useEffect, useRef, useState } from "react";
import { loadStoredSession, resolveWsUrl } from "../../../shared/api/client";

export interface PeerPresence {
    userId: string;
    role: string;
    name: string;
}

export interface RemoteTrackMeta {
    cameraStreamId: string | null;
    screenStreamId: string | null;
    micEnabled: boolean;
    cameraEnabled: boolean;
    screenEnabled: boolean;
}

export interface RemoteStreamEntry {
    userId: string;
    name: string;
    role: string;
    stream: MediaStream;
    streamId: string;
    isScreenShare: boolean;
    micEnabled: boolean;
    cameraEnabled: boolean;
    version: number;
}

interface PeerEntry {
    pc: RTCPeerConnection;
    makingOffer: boolean;
    ignoreOffer: boolean;
    isSettingRemoteAnswerPending: boolean;
    pendingCandidates: RTCIceCandidateInit[];
    cameraSenders: { audio: RTCRtpSender | null; video: RTCRtpSender | null };
    screenSenders: { audio: RTCRtpSender | null; video: RTCRtpSender | null };
    syntheticCameraStream: MediaStream | null;
}

export interface UseWebRtcClassroomOptions {
    sessionId: string | null;
    currentUserId: string;
    currentUserName: string;
    currentUserRole: string;
    iceServers?: RTCIceServer[];
    enabled: boolean;
    onRoomEvent?: (evt: { eventType: string; payload?: unknown; fromUserId?: string }) => void;
    onMediaStateChange?: (state: { isMicMuted: boolean; isCameraOff: boolean }) => void;
}

const DEFAULT_ICE: RTCIceServer[] = [
    { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }
];

function isPolitePeer(selfUserId: string, remoteUserId: string): boolean {
    const a = Number(selfUserId);
    const b = Number(remoteUserId);
    if (Number.isFinite(a) && Number.isFinite(b) && a !== b) {
        return a < b;
    }
    return String(selfUserId).localeCompare(String(remoteUserId)) < 0;
}

export function useWebRtcClassroom({
    sessionId,
    currentUserId,
    currentUserName,
    currentUserRole,
    iceServers,
    enabled,
    onRoomEvent,
    onMediaStateChange
}: UseWebRtcClassroomOptions) {
    const [wsStatus, setWsStatus] = useState<"idle" | "connecting" | "connected" | "reconnecting" | "error">("idle");
    const [localStream, setLocalStream] = useState<MediaStream | null>(null);
    const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
    const [remoteStreams, setRemoteStreams] = useState<RemoteStreamEntry[]>([]);
    const [remoteScreenStreams, setRemoteScreenStreams] = useState<RemoteStreamEntry[]>([]);
    const [remoteTrackMeta, setRemoteTrackMeta] = useState<Record<string, RemoteTrackMeta>>({});
    const [peerConnectionStates, setPeerConnectionStates] = useState<Record<string, RTCPeerConnectionState>>({});
    const [peers, setPeers] = useState<PeerPresence[]>([]);
    const [isMicMuted, setIsMicMuted] = useState(true);
    const [isCameraOff, setIsCameraOff] = useState(true);
    const [isScreenSharing, setIsScreenSharing] = useState(false);
    const [mediaError, setMediaError] = useState<string | null>(null);
    const [audioBlocked, setAudioBlocked] = useState(false);
    const [activeSpeakerId, setActiveSpeakerId] = useState<string | null>(null);
    const [mediaVersion, setMediaVersion] = useState(0);

    const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
    const [audioInputDevices, setAudioInputDevices] = useState<MediaDeviceInfo[]>([]);
    const [audioOutputDevices, setAudioOutputDevices] = useState<MediaDeviceInfo[]>([]);
    const [selectedVideoDevice, setSelectedVideoDevice] = useState<string>("");
    const [selectedAudioDevice, setSelectedAudioDevice] = useState<string>("");
    const [selectedOutputDevice, setSelectedOutputDevice] = useState<string>("");

    const wsRef = useRef<WebSocket | null>(null);
    const peerEntriesRef = useRef<Map<string, PeerEntry>>(new Map());
    const remoteStreamsMapRef = useRef<Map<string, Map<string, MediaStream>>>(new Map()); // userId -> (streamId -> MediaStream)
    const remoteMetaRef = useRef<Map<string, RemoteTrackMeta>>(new Map());
    const peerMetaRef = useRef<Map<string, PeerPresence>>(new Map());

    const localStreamRef = useRef<MediaStream | null>(null);
    const screenStreamRef = useRef<MediaStream | null>(null);
    const isMicMutedRef = useRef(true);
    const isCameraOffRef = useRef(true);
    const isScreenSharingRef = useRef(false);

    const onRoomEventRef = useRef(onRoomEvent);
    onRoomEventRef.current = onRoomEvent;
    const onMediaStateChangeRef = useRef(onMediaStateChange);
    onMediaStateChangeRef.current = onMediaStateChange;

    const resolvedIceRef = useRef<RTCIceServer[]>(iceServers && iceServers.length > 0 ? iceServers : DEFAULT_ICE);
    useEffect(() => {
        resolvedIceRef.current = iceServers && iceServers.length > 0 ? iceServers : DEFAULT_ICE;
    }, [iceServers]);

    const refreshDevices = useCallback(async () => {
        if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) return;
        try {
            const list = await navigator.mediaDevices.enumerateDevices();
            setVideoDevices(list.filter((d) => d.kind === "videoinput"));
            setAudioInputDevices(list.filter((d) => d.kind === "audioinput"));
            setAudioOutputDevices(list.filter((d) => d.kind === "audiooutput"));
        } catch {
            // Permission may not yet be granted
        }
    }, []);

    useEffect(() => {
        void refreshDevices();
    }, [refreshDevices]);

    const sendSignal = useCallback((msg: Record<string, unknown>) => {
        const ws = wsRef.current;
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(msg));
            return true;
        }
        return false;
    }, []);

    const buildOwnTrackMeta = useCallback((): RemoteTrackMeta => ({
        cameraStreamId: localStreamRef.current?.id ?? null,
        screenStreamId: screenStreamRef.current?.id ?? null,
        micEnabled: !isMicMutedRef.current && Boolean(localStreamRef.current?.getAudioTracks().some((t) => t.readyState === "live" && t.enabled)),
        cameraEnabled: !isCameraOffRef.current && Boolean(localStreamRef.current?.getVideoTracks().some((t) => t.readyState === "live" && t.enabled)),
        screenEnabled: isScreenSharingRef.current && Boolean(screenStreamRef.current?.getVideoTracks().some((t) => t.readyState === "live"))
    }), []);

    const broadcastTrackMeta = useCallback((targetUserId?: string) => {
        const payload = buildOwnTrackMeta();
        if (targetUserId) {
            sendSignal({ type: "RTC.TRACK_META", targetUserId, payload });
        } else {
            sendSignal({ type: "RTC.TRACK_META", payload });
        }
    }, [buildOwnTrackMeta, sendSignal]);

    // Recompute separated camera vs screen remote stream lists deterministically from metadata + received streams
    const rebuildRemoteLists = useCallback(() => {
        const camEntries: RemoteStreamEntry[] = [];
        const screenEntries: RemoteStreamEntry[] = [];
        const nextVersion = Date.now();

        for (const [userId, streamMap] of remoteStreamsMapRef.current.entries()) {
            const pMeta = peerMetaRef.current.get(userId);
            const tMeta = remoteMetaRef.current.get(userId);
            const streams = [...streamMap.values()].filter((s) =>
                s.getTracks().some((t) => t.readyState === "live")
            );
            if (streams.length === 0) continue;

            let cameraStream: MediaStream | null = null;
            let remoteScreen: MediaStream | null = null;

            for (const s of streams) {
                if (tMeta?.screenStreamId && s.id === tMeta.screenStreamId && tMeta.screenEnabled) {
                    remoteScreen = s;
                } else if (tMeta?.cameraStreamId && s.id === tMeta.cameraStreamId) {
                    cameraStream = s;
                }
            }

            // Fallback matching if track metadata hasn't arrived yet
            for (const s of streams) {
                if (s === remoteScreen || s === cameraStream) continue;
                const hasLiveVideo = s.getVideoTracks().some((t) => t.readyState === "live");
                if (!cameraStream) {
                    if (tMeta?.screenEnabled && !tMeta.cameraEnabled && hasLiveVideo && !remoteScreen) {
                        remoteScreen = s;
                    } else {
                        cameraStream = s;
                    }
                } else if (hasLiveVideo && !remoteScreen) {
                    // Second distinct video stream from same peer is treated as screen share
                    remoteScreen = s;
                }
            }

            if (cameraStream) {
                const liveAudio = cameraStream.getAudioTracks().some((t) => t.readyState === "live" && t.enabled && !t.muted);
                const liveVideo = cameraStream.getVideoTracks().some((t) => t.readyState === "live" && t.enabled && !t.muted);
                camEntries.push({
                    userId,
                    name: pMeta?.name || `Participant ${userId}`,
                    role: pMeta?.role || "STUDENT",
                    stream: cameraStream,
                    streamId: cameraStream.id,
                    isScreenShare: false,
                    micEnabled: tMeta ? tMeta.micEnabled : liveAudio,
                    cameraEnabled: tMeta ? tMeta.cameraEnabled : liveVideo,
                    version: nextVersion
                });
            }

            if (remoteScreen) {
                screenEntries.push({
                    userId,
                    name: pMeta?.name || `Participant ${userId}`,
                    role: pMeta?.role || "STUDENT",
                    stream: remoteScreen,
                    streamId: remoteScreen.id,
                    isScreenShare: true,
                    micEnabled: Boolean(tMeta?.micEnabled),
                    cameraEnabled: true,
                    version: nextVersion
                });
            }
        }

        setRemoteStreams(camEntries);
        setRemoteScreenStreams(screenEntries);
    }, []);

    const removePeer = useCallback((peerId: string) => {
        const entry = peerEntriesRef.current.get(peerId);
        if (entry) {
            entry.pc.ontrack = null;
            entry.pc.onicecandidate = null;
            entry.pc.onconnectionstatechange = null;
            entry.pc.onnegotiationneeded = null;
            entry.pc.close();
            peerEntriesRef.current.delete(peerId);
        }
        remoteStreamsMapRef.current.delete(peerId);
        remoteMetaRef.current.delete(peerId);
        setPeerConnectionStates((prev) => {
            if (!(peerId in prev)) return prev;
            const next = { ...prev };
            delete next[peerId];
            return next;
        });
        rebuildRemoteLists();
    }, [rebuildRemoteLists]);

    // Sync local tracks (camera + mic + screen) onto a peer connection without dropping existing senders
    const syncLocalTracksToPeer = useCallback((entry: PeerEntry) => {
        const pc = entry.pc;
        const camStream = localStreamRef.current;
        const scrStream = screenStreamRef.current;

        // Camera audio
        const camAudio = camStream?.getAudioTracks()[0] ?? null;
        if (camAudio && camStream) {
            if (!entry.cameraSenders.audio) {
                entry.cameraSenders.audio = pc.addTrack(camAudio, camStream);
            } else if (entry.cameraSenders.audio.track !== camAudio) {
                void entry.cameraSenders.audio.replaceTrack(camAudio).catch(() => {});
            }
        }

        // Camera video
        const camVideo = camStream?.getVideoTracks()[0] ?? null;
        if (camVideo && camStream) {
            if (!entry.cameraSenders.video) {
                entry.cameraSenders.video = pc.addTrack(camVideo, camStream);
            } else if (entry.cameraSenders.video.track !== camVideo) {
                void entry.cameraSenders.video.replaceTrack(camVideo).catch(() => {});
            }
        }

        // Screen video (SEPARATE sender so camera & screen work simultaneously!)
        const scrVideo = scrStream?.getVideoTracks()[0] ?? null;
        if (scrVideo && scrStream) {
            if (!entry.screenSenders.video) {
                entry.screenSenders.video = pc.addTrack(scrVideo, scrStream);
            } else if (entry.screenSenders.video.track !== scrVideo) {
                void entry.screenSenders.video.replaceTrack(scrVideo).catch(() => {});
            }
        } else if (entry.screenSenders.video) {
            try {
                pc.removeTrack(entry.screenSenders.video);
            } catch { /* sender may already be gone */ }
            entry.screenSenders.video = null;
        }

        // Screen audio (optional browser tab/system audio)
        const scrAudio = scrStream?.getAudioTracks()[0] ?? null;
        if (scrAudio && scrStream) {
            if (!entry.screenSenders.audio) {
                entry.screenSenders.audio = pc.addTrack(scrAudio, scrStream);
            } else if (entry.screenSenders.audio.track !== scrAudio) {
                void entry.screenSenders.audio.replaceTrack(scrAudio).catch(() => {});
            }
        } else if (entry.screenSenders.audio) {
            try {
                pc.removeTrack(entry.screenSenders.audio);
            } catch { /* ignore */ }
            entry.screenSenders.audio = null;
        }
    }, []);

    const negotiateOffer = useCallback(async (peerId: string, entry: PeerEntry) => {
        const pc = entry.pc;
        if (pc.signalingState === "closed") return;
        try {
            entry.makingOffer = true;
            await pc.setLocalDescription();
            if (pc.localDescription) {
                broadcastTrackMeta(peerId);
                sendSignal({
                    type: "RTC.OFFER",
                    targetUserId: peerId,
                    payload: pc.localDescription.toJSON ? pc.localDescription.toJSON() : pc.localDescription
                });
            }
        } catch {
            // Fallback for browsers requiring explicit createOffer
            try {
                const offer = await pc.createOffer();
                if (pc.signalingState !== "stable") return;
                await pc.setLocalDescription(offer);
                broadcastTrackMeta(peerId);
                sendSignal({
                    type: "RTC.OFFER",
                    targetUserId: peerId,
                    payload: offer
                });
            } catch { /* ignore transient race */ }
        } finally {
            entry.makingOffer = false;
        }
    }, [broadcastTrackMeta, sendSignal]);

    const getOrCreatePeer = useCallback((peerId: string): PeerEntry | null => {
        if (typeof RTCPeerConnection === "undefined") return null;
        const existing = peerEntriesRef.current.get(peerId);
        if (existing) return existing;

        const pc = new RTCPeerConnection({ iceServers: resolvedIceRef.current });
        const entry: PeerEntry = {
            pc,
            makingOffer: false,
            ignoreOffer: false,
            isSettingRemoteAnswerPending: false,
            pendingCandidates: [],
            cameraSenders: { audio: null, video: null },
            screenSenders: { audio: null, video: null },
            syntheticCameraStream: null
        };
        peerEntriesRef.current.set(peerId, entry);

        // Attach all currently active local camera/mic/screen tracks BEFORE initial negotiation
        syncLocalTracksToPeer(entry);

        pc.onnegotiationneeded = () => {
            void negotiateOffer(peerId, entry);
        };

        pc.onicecandidate = (ev) => {
            if (ev.candidate) {
                sendSignal({
                    type: "RTC.ICE_CANDIDATE",
                    targetUserId: peerId,
                    payload: ev.candidate.toJSON()
                });
            }
        };

        pc.ontrack = (ev) => {
            let streamMap = remoteStreamsMapRef.current.get(peerId);
            if (!streamMap) {
                streamMap = new Map();
                remoteStreamsMapRef.current.set(peerId, streamMap);
            }

            let targetStream = ev.streams && ev.streams[0] ? ev.streams[0] : null;
            if (!targetStream) {
                if (!entry.syntheticCameraStream) {
                    entry.syntheticCameraStream = new MediaStream();
                }
                if (!entry.syntheticCameraStream.getTracks().some((t) => t.id === ev.track.id)) {
                    entry.syntheticCameraStream.addTrack(ev.track);
                }
                targetStream = entry.syntheticCameraStream;
            }
            streamMap.set(targetStream.id, targetStream);

            // Re-render whenever remote track unmutes, mutes, or ends (critical for camera/screen stop!)
            const onTrackChange = () => {
                if (ev.track.readyState === "ended") {
                    const sm = remoteStreamsMapRef.current.get(peerId);
                    if (sm) {
                        for (const [sid, s] of sm.entries()) {
                            if (!s.getTracks().some((t) => t.readyState === "live")) {
                                sm.delete(sid);
                            }
                        }
                    }
                }
                rebuildRemoteLists();
            };
            ev.track.onunmute = onTrackChange;
            ev.track.onmute = onTrackChange;
            ev.track.onended = onTrackChange;

            rebuildRemoteLists();
        };

        pc.onconnectionstatechange = () => {
            const state = pc.connectionState;
            setPeerConnectionStates((prev) => ({ ...prev, [peerId]: state }));
            if (state === "failed") {
                try {
                    pc.restartIce();
                    void negotiateOffer(peerId, entry);
                } catch { /* ignore */ }
            }
            if (state === "closed") {
                removePeer(peerId);
            }
        };

        return entry;
    }, [negotiateOffer, rebuildRemoteLists, removePeer, sendSignal, syncLocalTracksToPeer]);

    const flushPendingCandidates = useCallback(async (entry: PeerEntry) => {
        if (!entry.pc.remoteDescription) return;
        const queued = entry.pendingCandidates.splice(0, entry.pendingCandidates.length);
        for (const cand of queued) {
            try {
                await entry.pc.addIceCandidate(new RTCIceCandidate(cand));
            } catch { /* stale candidate */ }
        }
    }, []);

    // Real-time signaling + room event WebSocket connection
    useEffect(() => {
        if (!enabled || !sessionId || typeof WebSocket === "undefined") {
            setWsStatus("idle");
            return;
        }
        if (!loadStoredSession()?.accessToken) return;

        let disposed = false;
        let connectTimer: ReturnType<typeof setTimeout> | null = null;
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let attempts = 0;
        const peerEntries = peerEntriesRef.current;
        const remoteStreamsMap = remoteStreamsMapRef.current;
        const remoteMetaMap = remoteMetaRef.current;

        const connect = () => {
            if (disposed) return;
            setWsStatus(attempts === 0 ? "connecting" : "reconnecting");
            let url: string;
            try {
                url = resolveWsUrl("/ws/live-classroom", { sessionId });
            } catch {
                setWsStatus("error");
                return;
            }
            const socket = new WebSocket(url);
            wsRef.current = socket;

            socket.onopen = () => {
                if (disposed) return;
                attempts = 0;
                setWsStatus("connected");
                // Announce readiness + current media metadata so peers immediately know our stream IDs
                socket.send(JSON.stringify({ type: "RTC.PEER_READY" }));
                socket.send(JSON.stringify({ type: "RTC.TRACK_META", payload: buildOwnTrackMeta() }));
            };

            socket.onmessage = async (evt) => {
                if (disposed) return;
                let msg: Record<string, unknown>;
                try {
                    msg = JSON.parse(String(evt.data));
                } catch {
                    return;
                }
                const evType = String(msg.eventType || msg.type || "");
                const fromUserId = msg.fromUserId ? String(msg.fromUserId) : "";

                if (evType === "PRESENCE.LIST") {
                    const list = ((msg.payload as { peers?: PeerPresence[] } | null)?.peers ?? []);
                    peerMetaRef.current.clear();
                    list.forEach((p) => peerMetaRef.current.set(String(p.userId), p));
                    setPeers(list);
                    // Only the impolite peer creates the initial peer connection proactively when entering
                    for (const p of list) {
                        const pid = String(p.userId);
                        if (pid !== String(currentUserId)) {
                            const entry = getOrCreatePeer(pid);
                            if (entry && !isPolitePeer(currentUserId, pid)) {
                                void negotiateOffer(pid, entry);
                            }
                            broadcastTrackMeta(pid);
                        }
                    }
                    return;
                }

                if (evType === "PRESENCE.JOINED") {
                    const p = msg.payload as PeerPresence | undefined;
                    if (p?.userId) {
                        const pid = String(p.userId);
                        peerMetaRef.current.set(pid, p);
                        setPeers((prev) => [...prev.filter((x) => x.userId !== pid), p]);
                        if (pid !== String(currentUserId)) {
                            broadcastTrackMeta(pid);
                            const entry = getOrCreatePeer(pid);
                            if (entry && !isPolitePeer(currentUserId, pid)) {
                                void negotiateOffer(pid, entry);
                            }
                        }
                    }
                    onRoomEventRef.current?.({ eventType: evType, payload: msg.payload });
                    return;
                }

                if (evType === "PRESENCE.LEFT") {
                    const uid = String((msg.payload as { userId?: string } | null)?.userId || "");
                    if (uid) {
                        peerMetaRef.current.delete(uid);
                        setPeers((prev) => prev.filter((x) => x.userId !== uid));
                        removePeer(uid);
                    }
                    onRoomEventRef.current?.({ eventType: evType, payload: msg.payload });
                    return;
                }

                if (evType === "RTC.PEER_READY" && fromUserId && fromUserId !== String(currentUserId)) {
                    peerMetaRef.current.set(fromUserId, {
                        userId: fromUserId,
                        role: String(msg.fromRole || "STUDENT"),
                        name: String(msg.fromName || `User ${fromUserId}`)
                    });
                    broadcastTrackMeta(fromUserId);
                    const entry = getOrCreatePeer(fromUserId);
                    if (entry && !isPolitePeer(currentUserId, fromUserId)) {
                        void negotiateOffer(fromUserId, entry);
                    }
                    return;
                }

                if (evType === "RTC.TRACK_META" && fromUserId && fromUserId !== String(currentUserId) && msg.payload) {
                    const m = msg.payload as RemoteTrackMeta;
                    peerMetaRef.current.set(fromUserId, {
                        userId: fromUserId,
                        role: String(msg.fromRole || peerMetaRef.current.get(fromUserId)?.role || "STUDENT"),
                        name: String(msg.fromName || peerMetaRef.current.get(fromUserId)?.name || `User ${fromUserId}`)
                    });
                    remoteMetaMap.set(fromUserId, m);
                    setRemoteTrackMeta((prev) => ({ ...prev, [fromUserId]: m }));
                    rebuildRemoteLists();
                    return;
                }

                // Perfect Negotiation OFFER / ANSWER handling
                if ((evType === "RTC.OFFER" || evType === "RTC.ANSWER") && fromUserId && msg.payload) {
                    if (msg.fromName || msg.fromRole) {
                        peerMetaRef.current.set(fromUserId, {
                            userId: fromUserId,
                            role: String(msg.fromRole || peerMetaRef.current.get(fromUserId)?.role || "STUDENT"),
                            name: String(msg.fromName || peerMetaRef.current.get(fromUserId)?.name || `User ${fromUserId}`)
                        });
                    }
                    const entry = getOrCreatePeer(fromUserId);
                    if (!entry) return;
                    const pc = entry.pc;
                    const description = msg.payload as RTCSessionDescriptionInit;
                    const polite = isPolitePeer(currentUserId, fromUserId);

                    try {
                        const readyForOffer =
                            !entry.makingOffer &&
                            (pc.signalingState === "stable" || entry.isSettingRemoteAnswerPending);
                        const offerCollision = description.type === "offer" && !readyForOffer;

                        entry.ignoreOffer = !polite && offerCollision;
                        if (entry.ignoreOffer) {
                            return;
                        }

                        entry.isSettingRemoteAnswerPending = description.type === "answer";
                        await pc.setRemoteDescription(new RTCSessionDescription(description));
                        entry.isSettingRemoteAnswerPending = false;

                        await flushPendingCandidates(entry);

                        if (description.type === "offer") {
                            syncLocalTracksToPeer(entry);
                            const answer = await pc.createAnswer();
                            await pc.setLocalDescription(answer);
                            broadcastTrackMeta(fromUserId);
                            sendSignal({
                                type: "RTC.ANSWER",
                                targetUserId: fromUserId,
                                payload: pc.localDescription?.toJSON ? pc.localDescription.toJSON() : answer
                            });
                        }
                    } catch {
                        entry.isSettingRemoteAnswerPending = false;
                    }
                    return;
                }

                if (evType === "RTC.ICE_CANDIDATE" && fromUserId && msg.payload) {
                    const entry = getOrCreatePeer(fromUserId);
                    if (!entry) return;
                    const cand = msg.payload as RTCIceCandidateInit;
                    if (!entry.pc.remoteDescription) {
                        // Queue candidates arriving before remoteDescription is set!
                        if (entry.pendingCandidates.length < 100) {
                            entry.pendingCandidates.push(cand);
                        }
                        return;
                    }
                    try {
                        await entry.pc.addIceCandidate(new RTCIceCandidate(cand));
                    } catch {
                        if (!entry.ignoreOffer) {
                            // Ignore transient ICE candidate mismatch
                        }
                    }
                    return;
                }

                // Force mute event from teacher: turn OFF local mic immediately (never turns ON!)
                if (evType === "PARTICIPANT_MUTED_BY_HOST") {
                    const p = msg.payload as { userId?: string; muteMic?: boolean } | null;
                    if (p && String(p.userId) === String(currentUserId) && p.muteMic) {
                        localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = false; });
                        isMicMutedRef.current = true;
                        setIsMicMuted(true);
                        broadcastTrackMeta();
                    }
                }

                onRoomEventRef.current?.({ eventType: evType, payload: msg.payload, fromUserId });
            };

            socket.onerror = () => {
                // Handled gracefully by onclose
            };

            socket.onclose = (evt) => {
                if (wsRef.current === socket) wsRef.current = null;
                if (disposed) return;
                if (evt.code === 1000 || evt.code === 4001 || evt.code === 4003) {
                    setWsStatus("idle");
                    return;
                }
                if (attempts < 6) {
                    attempts += 1;
                    setWsStatus("reconnecting");
                    reconnectTimer = setTimeout(connect, Math.min(1500 * Math.pow(1.6, attempts), 12000));
                } else {
                    setWsStatus("error");
                }
            };
        };

        connectTimer = setTimeout(connect, 0);

        return () => {
            disposed = true;
            if (connectTimer !== null) clearTimeout(connectTimer);
            if (reconnectTimer !== null) clearTimeout(reconnectTimer);
            if (wsRef.current) {
                const s = wsRef.current;
                wsRef.current = null;
                if (s.readyState === WebSocket.OPEN) s.close(1000, "Leaving classroom");
                else if (s.readyState === WebSocket.CONNECTING) {
                    s.onopen = () => s.close(1000, "Leaving classroom");
                    s.onmessage = null; s.onclose = null; s.onerror = null;
                }
            }
            for (const entry of peerEntries.values()) {
                entry.pc.close();
            }
            peerEntries.clear();
            remoteStreamsMap.clear();
            remoteMetaMap.clear();
            setRemoteStreams([]);
            setRemoteScreenStreams([]);
            setPeerConnectionStates({});
        };
    }, [
        enabled,
        sessionId,
        currentUserId,
        buildOwnTrackMeta,
        broadcastTrackMeta,
        flushPendingCandidates,
        getOrCreatePeer,
        negotiateOffer,
        rebuildRemoteLists,
        removePeer,
        sendSignal,
        syncLocalTracksToPeer
    ]);

    // Real audio-level active speaker indicator
    useEffect(() => {
        if (!localStream || isMicMuted || typeof AudioContext === "undefined") {
            return;
        }
        let ctx: AudioContext | null = null;
        let timer: ReturnType<typeof setInterval> | null = null;
        try {
            ctx = new AudioContext();
            const source = ctx.createMediaStreamSource(localStream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            const data = new Uint8Array(analyser.frequencyBinCount);
            timer = setInterval(() => {
                analyser.getByteFrequencyData(data);
                const avg = data.reduce((a, b) => a + b, 0) / data.length;
                if (avg > 18) setActiveSpeakerId(currentUserId);
                else setActiveSpeakerId((prev) => (prev === currentUserId ? null : prev));
            }, 350);
        } catch {
            // AudioContext blocked until gesture
        }
        return () => {
            if (timer) clearInterval(timer);
            void ctx?.close().catch(() => {});
        };
    }, [localStream, isMicMuted, currentUserId]);

    const pushTracksToAllPeers = useCallback(() => {
        for (const [peerId, entry] of peerEntriesRef.current.entries()) {
            syncLocalTracksToPeer(entry);
            void negotiateOffer(peerId, entry);
        }
        broadcastTrackMeta();
    }, [broadcastTrackMeta, negotiateOffer, syncLocalTracksToPeer]);

    const stopAllLocalMedia = useCallback(() => {
        localStreamRef.current?.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
        setLocalStream(null);
        screenStreamRef.current?.getTracks().forEach((t) => t.stop());
        screenStreamRef.current = null;
        setScreenStream(null);
        isScreenSharingRef.current = false;
        isMicMutedRef.current = true;
        isCameraOffRef.current = true;
        setIsScreenSharing(false);
        setIsMicMuted(true);
        setIsCameraOff(true);
        setMediaVersion((v) => v + 1);
        broadcastTrackMeta();
    }, [broadcastTrackMeta]);

    useEffect(() => {
        if (!enabled) stopAllLocalMedia();
    }, [enabled, stopAllLocalMedia]);

    const ensureLocalMedia = useCallback(async (wantAudio: boolean, wantVideo: boolean) => {
        if (typeof window !== "undefined" && !window.isSecureContext && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
            setMediaError("Camera and microphone require HTTPS (or localhost). Please open the classroom over a secure HTTPS URL.");
            return null;
        }
        if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
            setMediaError("Your browser does not support camera/microphone capture (getUserMedia). Try Chrome or Edge.");
            return null;
        }
        setMediaError(null);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: wantAudio ? (selectedAudioDevice ? { deviceId: { exact: selectedAudioDevice } } : true) : false,
                video: wantVideo ? (selectedVideoDevice ? { deviceId: { exact: selectedVideoDevice } } : true) : false
            });
            if (!localStreamRef.current) {
                localStreamRef.current = new MediaStream();
            }
            for (const track of stream.getTracks()) {
                // Remove any ended track of same kind before adding the fresh track
                localStreamRef.current.getTracks()
                    .filter((old) => old.kind === track.kind && old.readyState === "ended")
                    .forEach((old) => localStreamRef.current!.removeTrack(old));
                localStreamRef.current.addTrack(track);
            }
            setLocalStream(localStreamRef.current);
            setMediaVersion((v) => v + 1);
            void refreshDevices();
            pushTracksToAllPeers();
            return localStreamRef.current;
        } catch (err) {
            const e = err as DOMException;
            if (e?.name === "NotAllowedError") {
                setMediaError("Camera/microphone permission was denied. Allow access in your browser's address bar and try again.");
            } else if (e?.name === "NotFoundError") {
                setMediaError("No camera or microphone device was detected on this device.");
            } else {
                setMediaError(e?.message || "Unable to access camera/microphone.");
            }
            return null;
        }
    }, [pushTracksToAllPeers, refreshDevices, selectedAudioDevice, selectedVideoDevice]);

    const toggleMic = useCallback(async () => {
        const audioTracks = (localStreamRef.current?.getAudioTracks() ?? []).filter((t) => t.readyState === "live");
        if (audioTracks.length === 0) {
            const s = await ensureLocalMedia(true, false);
            if (!s) return;
            isMicMutedRef.current = false;
            setIsMicMuted(false);
            setMediaVersion((v) => v + 1);
            broadcastTrackMeta();
            onMediaStateChangeRef.current?.({ isMicMuted: false, isCameraOff: isCameraOffRef.current });
            return;
        }
        const nextMuted = !isMicMutedRef.current;
        audioTracks.forEach((t) => { t.enabled = !nextMuted; });
        isMicMutedRef.current = nextMuted;
        setIsMicMuted(nextMuted);
        setMediaVersion((v) => v + 1);
        broadcastTrackMeta();
        onMediaStateChangeRef.current?.({ isMicMuted: nextMuted, isCameraOff: isCameraOffRef.current });
    }, [broadcastTrackMeta, ensureLocalMedia]);

    const toggleCamera = useCallback(async () => {
        const videoTracks = (localStreamRef.current?.getVideoTracks() ?? []).filter((t) => t.readyState === "live");
        if (videoTracks.length === 0) {
            const s = await ensureLocalMedia(false, true);
            if (!s) return;
            isCameraOffRef.current = false;
            setIsCameraOff(false);
            setMediaVersion((v) => v + 1);
            broadcastTrackMeta();
            onMediaStateChangeRef.current?.({ isMicMuted: isMicMutedRef.current, isCameraOff: false });
            return;
        }
        const nextOff = !isCameraOffRef.current;
        videoTracks.forEach((t) => { t.enabled = !nextOff; });
        isCameraOffRef.current = nextOff;
        setIsCameraOff(nextOff);
        setMediaVersion((v) => v + 1);
        broadcastTrackMeta();
        onMediaStateChangeRef.current?.({ isMicMuted: isMicMutedRef.current, isCameraOff: nextOff });
    }, [broadcastTrackMeta, ensureLocalMedia]);

    const stopScreenShare = useCallback(async () => {
        const existing = screenStreamRef.current;
        if (existing) {
            existing.getTracks().forEach((t) => t.stop());
            screenStreamRef.current = null;
        }
        isScreenSharingRef.current = false;
        setScreenStream(null);
        setIsScreenSharing(false);
        setMediaVersion((v) => v + 1);
        // Remove screen-share sender tracks while KEEPING camera/mic tracks completely untouched!
        pushTracksToAllPeers();
    }, [pushTracksToAllPeers]);

    const startScreenShare = useCallback(async () => {
        if (typeof navigator === "undefined" || !navigator.mediaDevices?.getDisplayMedia) {
            setMediaError("Screen sharing is not supported in this browser. Please use desktop Chrome, Edge, or Firefox.");
            return false;
        }
        setMediaError(null);
        try {
            const disp = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
            screenStreamRef.current = disp;
            isScreenSharingRef.current = true;
            setScreenStream(disp);
            setIsScreenSharing(true);
            setMediaVersion((v) => v + 1);
            const vTrack = disp.getVideoTracks()[0];
            if (vTrack) {
                vTrack.onended = () => {
                    void stopScreenShare();
                };
            }
            pushTracksToAllPeers();
            return true;
        } catch (err) {
            const e = err as DOMException;
            if (e?.name === "NotAllowedError") {
                setMediaError("Screen sharing permission was cancelled or denied.");
            } else {
                setMediaError(e?.message || "Failed to start screen sharing.");
            }
            return false;
        }
    }, [pushTracksToAllPeers, stopScreenShare]);

    const unlockAudio = useCallback(() => {
        setAudioBlocked(false);
        if (typeof document !== "undefined") {
            document.querySelectorAll("audio, video").forEach((el) => {
                const media = el as HTMLMediaElement;
                if (media.srcObject) {
                    void media.play().catch(() => {});
                }
            });
        }
    }, []);

    return {
        wsStatus,
        peerConnectionStates,
        localStream,
        screenStream,
        remoteStreams,
        remoteScreenStreams,
        remoteTrackMeta,
        peers,
        isMicMuted,
        isCameraOff,
        isScreenSharing,
        mediaVersion,
        mediaError,
        setMediaError,
        audioBlocked,
        setAudioBlocked,
        unlockAudio,
        activeSpeakerId,
        currentUserName,
        currentUserRole,
        videoDevices,
        audioInputDevices,
        audioOutputDevices,
        selectedVideoDevice,
        setSelectedVideoDevice,
        selectedAudioDevice,
        setSelectedAudioDevice,
        selectedOutputDevice,
        setSelectedOutputDevice,
        toggleMic,
        toggleCamera,
        startScreenShare,
        stopScreenShare,
        stopAllLocalMedia,
        refreshDevices
    };
}
