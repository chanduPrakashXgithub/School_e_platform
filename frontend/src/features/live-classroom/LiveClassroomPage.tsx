import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import {
    Calendar,
    CircleDot,
    Hand,
    MessageSquare,
    Mic,
    MicOff,
    MonitorOff,
    MonitorUp,
    Play,
    Plus,
    Presentation,
    Radio,
    Settings,
    Square,
    UserCheck,
    UserX,
    Users,
    Video,
    VideoOff
} from "lucide-react";
import { apiRequest } from "../../shared/api/client";
import { useAuth } from "../auth/authContextDef";
import { usePreferences } from "../preferences/preferencesContextDef";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    ModalDialog,
    PaginationControls,
    StatusBadge
} from "../../shared/components/StateViews";
import type {
    LiveClassroomProviderInfo,
    LiveClassroomSession,
    LiveClassroomSnapshot,
    PaginationMeta,
    StudioContextData
} from "../../shared/types/api";
import {
    liveClassroomApi,
    type AttendanceReport,
    type RecordingItem,
    type StudioLaunchLesson
} from "./api/live-classroom.api";
import { useWebRtcClassroom } from "./hooks/useWebRtcClassroom";
import { ParticipantVideoTile } from "./components/ParticipantVideoTile";
import { LessonPresentationStage } from "./components/LessonPresentationStage";

interface ParticipantRow {
    participantId?: string;
    id?: string;
    userId: string;
    name?: string;
    userName?: string;
    participantRole?: string;
    participantStatus: string;
    connectionStatus?: string;
    isMicMuted?: boolean | number;
    isCameraOff?: boolean | number;
    isHandRaised?: boolean | number;
    canSpeak?: boolean | number;
    totalDurationSeconds?: number;
}

interface QuestionRow {
    questionId?: string;
    id?: string;
    studentName?: string;
    questionText: string;
    questionStatus?: string;
    status?: string;
    answerText?: string | null;
}

interface ChatRow {
    messageId?: string;
    id?: string;
    senderName?: string;
    senderRole?: string;
    messageText: string;
    messageType: string;
    createdAt?: string;
}

interface ActivityRow {
    activityId?: string;
    id?: string;
    activityType: string;
    activityStatus?: string;
    status?: string;
    activityConfig?: { prompt?: string; question?: string };
}

function formatDuration(sec: number) {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return h > 0 ? `${h}h ${m}m` : `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function LiveClassroomPage() {
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const { user } = useAuth();
    const { formatDate, formatTime } = usePreferences();

    const [viewTab, setViewTab] = useState<"upcoming" | "past">("upcoming");
    const [sessions, setSessions] = useState<LiveClassroomSession[]>([]);
    const [pagination, setPagination] = useState<PaginationMeta | null>(null);
    const [page, setPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const [providerInfo, setProviderInfo] = useState<LiveClassroomProviderInfo | null>(null);
    const [studioCtx, setStudioCtx] = useState<StudioContextData | null>(null);
    const [studioLessons, setStudioLessons] = useState<StudioLaunchLesson[]>([]);
    const [classicLessons, setClassicLessons] = useState<Array<{ lessonId: string; title: string; currentPublishedVersionId: string | null }>>([]);

    const [createOpen, setCreateOpen] = useState(() => location.pathname.endsWith("/classroom/start") || Boolean(searchParams.get("lessonId")));
    const [newTitle, setNewTitle] = useState("");
    const [newDesc, setNewDesc] = useState("");
    const [newInstructions, setNewInstructions] = useState("");
    const [newSectionId, setNewSectionId] = useState("");
    const [newSubjectId, setNewSubjectId] = useState("");
    const [newLessonPair, setNewLessonPair] = useState("");
    const [newScheduledDate, setNewScheduledDate] = useState("");
    const [newScheduledTime, setNewScheduledTime] = useState("10:00");
    const [newDuration, setNewDuration] = useState(45);
    const [waitingRoomEnabled, setWaitingRoomEnabled] = useState(false);
    const [allowStudentMic, setAllowStudentMic] = useState(true);
    const [allowStudentCamera, setAllowStudentCamera] = useState(true);
    const [allowStudentScreenShare, setAllowStudentScreenShare] = useState(false);

    const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
    const [snapshot, setSnapshot] = useState<LiveClassroomSnapshot | null>(null);
    const [participants, setParticipants] = useState<ParticipantRow[]>([]);
    const [questions, setQuestions] = useState<QuestionRow[]>([]);
    const [messages, setMessages] = useState<ChatRow[]>([]);
    const [activities, setActivities] = useState<ActivityRow[]>([]);
    const [recordings, setRecordings] = useState<RecordingItem[]>([]);
    const [attendance, setAttendance] = useState<AttendanceReport | null>(null);

    const [sideTab, setSideTab] = useState<"participants" | "chat" | "qa" | "attendance">("participants");
    const [lessonPickerOpen, setLessonPickerOpen] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [recordingModalOpen, setRecordingModalOpen] = useState(false);
    const [consentChecked, setConsentChecked] = useState(false);
    const [chatText, setChatText] = useState("");
    const [pollPrompt, setPollPrompt] = useState("");
    const [elapsedSec, setElapsedSec] = useState(0);

    const loadSessions = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const effectiveStatus = statusFilter !== "ALL" ? statusFilter : "ALL";
            const res = await liveClassroomApi.listTeacherSessions({ status: effectiveStatus, page, limit: 20 });
            setSessions(res.sessions ?? []);
            setPagination(res.pagination);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load live classroom sessions");
        } finally {
            setLoading(false);
        }
    }, [statusFilter, page]);

    const loadLaunchOptions = useCallback(async () => {
        try {
            const [opts, ctx, pCfg] = await Promise.all([
                liveClassroomApi.getLaunchOptions(),
                apiRequest<StudioContextData>("/api/v1/teacher/teaching-context"),
                liveClassroomApi.getProviderConfig().catch(() => null)
            ]);
            setClassicLessons(opts.publishedLessons ?? []);
            setStudioLessons(opts.studioLessons ?? []);
            setStudioCtx(ctx);
            if (pCfg) setProviderInfo(pCfg);
            if (ctx.sections.length > 0 && !newSectionId) setNewSectionId(ctx.sections[0].sectionId);
            if (ctx.subjects.length > 0 && !newSubjectId) setNewSubjectId(ctx.subjects[0].subjectId);
        } catch {
            // Optional metadata
        }
    }, [newSectionId, newSubjectId]);

    useEffect(() => {
        void loadSessions();
        void loadLaunchOptions();
    }, [loadSessions, loadLaunchOptions]);

    const loadConsoleData = useCallback(async (sessionId: string) => {
        try {
            const [snap, parts, qList, mList, aList, recRes] = await Promise.all([
                liveClassroomApi.getSnapshot(sessionId),
                apiRequest<ParticipantRow[] | { items?: ParticipantRow[] }>(`/api/v1/live-classroom/sessions/${sessionId}/participants`).catch(() => []),
                apiRequest<QuestionRow[] | { items?: QuestionRow[] }>(`/api/v1/live-classroom/sessions/${sessionId}/questions`).catch(() => []),
                apiRequest<{ messages?: ChatRow[]; items?: ChatRow[] }>(`/api/v1/live-classroom/sessions/${sessionId}/messages`).catch(() => ({ messages: [] as ChatRow[], items: [] as ChatRow[] })),
                apiRequest<ActivityRow[] | { items?: ActivityRow[] }>(`/api/v1/live-classroom/sessions/${sessionId}/activities`).catch(() => []),
                liveClassroomApi.listRecordings(sessionId).catch(() => ({ provider: null, items: [] as RecordingItem[] }))
            ]);
            setSnapshot(snap);
            if (snap.provider) {
                setProviderInfo((prev) => (prev && prev.provider === snap.provider!.provider && prev.supportsRecording === snap.provider!.supportsRecording ? prev : snap.provider!));
            }
            setParticipants(Array.isArray(parts) ? parts : parts.items ?? []);
            setQuestions(Array.isArray(qList) ? qList : qList.items ?? []);
            setMessages(mList.messages ?? mList.items ?? []);
            setActivities(Array.isArray(aList) ? aList : aList.items ?? []);
            setRecordings(recRes.items ?? []);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to load live session console");
        }
    }, []);

    const loadAttendance = useCallback(async (sessionId: string) => {
        try {
            const rep = await liveClassroomApi.getAttendanceReport(sessionId);
            setAttendance(rep);
        } catch {
            setAttendance(null);
        }
    }, []);

    useEffect(() => {
        if (!activeSessionId) return;
        void loadConsoleData(activeSessionId);
        void loadAttendance(activeSessionId);
    }, [activeSessionId, loadConsoleData, loadAttendance]);

    // Live session timer
    useEffect(() => {
        if (!snapshot?.session.actualStartedAt || snapshot.session.sessionStatus !== "LIVE") {
            setElapsedSec(0);
            return;
        }
        const startMs = new Date(snapshot.session.actualStartedAt).getTime();
        const tick = () => setElapsedSec(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
        tick();
        const timer = setInterval(tick, 1000);
        return () => clearInterval(timer);
    }, [snapshot?.session.actualStartedAt, snapshot?.session.sessionStatus]);

    const rtc = useWebRtcClassroom({
        sessionId: activeSessionId,
        currentUserId: user?.id || "0",
        currentUserName: user?.name || "Teacher",
        currentUserRole: "TEACHER",
        iceServers: providerInfo?.iceServers,
        enabled: Boolean(activeSessionId && snapshot && ["CREATED", "WAITING", "LIVE", "RECONNECTING"].includes(snapshot.session.sessionStatus)),
        onRoomEvent: () => {
            if (activeSessionId) {
                void loadConsoleData(activeSessionId);
                if (sideTab === "attendance") void loadAttendance(activeSessionId);
            }
        },
        onMediaStateChange: (state) => {
            if (activeSessionId) {
                void liveClassroomApi.updateMediaState(activeSessionId, state).catch(() => {});
            }
        }
    });

    const handleCreateSession = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        const [lessonId, lessonVersionId] = newLessonPair && newLessonPair.includes(":") ? newLessonPair.split(":") : [null, null];
        const scheduledIso = newScheduledDate ? new Date(`${newScheduledDate}T${newScheduledTime || "10:00"}:00`).toISOString() : null;
        try {
            const created = await liveClassroomApi.createSession({
                sectionId: newSectionId,
                subjectId: newSubjectId,
                lessonId: lessonId || null,
                lessonVersionId: lessonVersionId || null,
                sessionTitle: newTitle.trim(),
                description: newDesc.trim() || null,
                meetingInstructions: newInstructions.trim() || null,
                waitingRoomEnabled,
                scheduledStartAt: scheduledIso,
                expectedDurationMinutes: newDuration,
                allowStudentMic,
                allowStudentCamera,
                allowStudentScreenShare
            });
            setCreateOpen(false);
            setNewTitle("");
            setNewDesc("");
            setNotice("Live Classroom session scheduled.");
            await loadSessions();
            const pendingStudioLesson = searchParams.get("lessonId");
            if (created.sessionId) {
                setActiveSessionId(created.sessionId);
                if (pendingStudioLesson && !lessonId) {
                    await liveClassroomApi.attachStudioLesson(created.sessionId, { lessonId: pendingStudioLesson, startPresenting: true }).catch(() => {});
                }
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create live classroom session");
        }
    };

    const runLifecycleAction = async (sessionId: string, action: "open" | "start" | "end" | "cancel", revision?: number) => {
        setError(null);
        try {
            await liveClassroomApi.transitionSession(sessionId, action, revision);
            if (action === "end") rtc.stopAllLocalMedia();
            setNotice(`Session transition '${action}' executed.`);
            await loadSessions();
            if (activeSessionId === sessionId) {
                await loadConsoleData(sessionId);
                await loadAttendance(sessionId);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : `Failed to ${action} session`);
        }
    };

    const handleToggleScreenShare = async () => {
        if (!activeSessionId) return;
        if (rtc.isScreenSharing) {
            await rtc.stopScreenShare();
            await liveClassroomApi.setPresentationMode(activeSessionId, { mode: "CAMERA" }).catch(() => {});
        } else {
            const ok = await rtc.startScreenShare();
            if (ok) {
                await liveClassroomApi.setPresentationMode(activeSessionId, { mode: "SCREEN_SHARE" }).catch(() => {});
            }
        }
        await loadConsoleData(activeSessionId);
    };

    const handlePresentMode = async (mode: "CAMERA" | "LESSON_STUDIO" | "SCREEN_SHARE" | "VIDEO") => {
        if (!activeSessionId) return;
        if (mode !== "SCREEN_SHARE" && rtc.isScreenSharing) {
            await rtc.stopScreenShare();
        }
        await liveClassroomApi.setPresentationMode(activeSessionId, { mode });
        await loadConsoleData(activeSessionId);
    };

    const handleAttachStudioLesson = async (lessonId: string) => {
        if (!activeSessionId) return;
        setError(null);
        try {
            await liveClassroomApi.attachStudioLesson(activeSessionId, { lessonId, startPresenting: true });
            setLessonPickerOpen(false);
            setNotice("Teaching Studio lesson attached and synced live to students.");
            await loadConsoleData(activeSessionId);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to attach Teaching Studio lesson");
        }
    };

    const handleLaunchPoll = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeSessionId || !pollPrompt.trim()) return;
        setError(null);
        try {
            await apiRequest(`/api/v1/live-classroom/sessions/${activeSessionId}/activities/0/start`, {
                method: "POST",
                body: {
                    activityType: "POLL",
                    activityConfig: { prompt: pollPrompt.trim(), options: ["Understood", "Need an example", "Revisit step"], showResultsToStudents: true }
                }
            });
            setPollPrompt("");
            await loadConsoleData(activeSessionId);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not launch poll");
        }
    };

    const handleSendChat = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeSessionId || !chatText.trim()) return;
        setError(null);
        try {
            await apiRequest(`/api/v1/live-classroom/sessions/${activeSessionId}/messages`, {
                method: "POST",
                body: { messageType: "CHAT", messageText: chatText.trim() }
            });
            setChatText("");
            await loadConsoleData(activeSessionId);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to send chat message");
        }
    };

    const filteredSessions = sessions.filter((s) => {
        if (viewTab === "past") return ["COMPLETED", "CANCELLED"].includes(s.sessionStatus);
        return !["COMPLETED", "CANCELLED"].includes(s.sessionStatus);
    });

    const raisedHandsCount = participants.filter((p) => Boolean(p.isHandRaised)).length;
    const presentationMode = snapshot?.presentationState.presentationMode || "CAMERA";
    const studioSections = snapshot?.studioSections ?? [];
    const activeSectionIdx = snapshot?.presentationState.activeSectionIndex ?? 0;
    const zoomLevel = snapshot?.presentationState.zoomLevel ?? 100;

    return (
        <div className="stack-lg">
            {error ? <ErrorBanner message={error} /> : null}
            {rtc.mediaError ? <ErrorBanner message={rtc.mediaError} /> : null}
            {notice ? (
                <div role="status" className="card" style={{ backgroundColor: "var(--status-success-bg)", borderColor: "var(--status-success-border)", color: "var(--status-success-text)", padding: "10px 16px" }}>
                    {notice}
                </div>
            ) : null}

            {/* Top Action Bar & Provider Status */}
            <section className="card row-between" style={{ flexWrap: "wrap", gap: "10px" }}>
                <div className="row-wrap" style={{ gap: "8px" }}>
                    <button type="button" className={`btn btn-sm ${viewTab === "upcoming" ? "btn-primary" : "btn-secondary"}`} onClick={() => setViewTab("upcoming")}>
                        <Calendar size={14} /> Upcoming & Live
                    </button>
                    <button type="button" className={`btn btn-sm ${viewTab === "past" ? "btn-primary" : "btn-secondary"}`} onClick={() => setViewTab("past")}>
                        Past Sessions
                    </button>
                    <select aria-label="Filter sessions by status" className="select" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} style={{ width: "auto" }}>
                        <option value="ALL">All States</option>
                        <option value="CREATED">Scheduled</option>
                        <option value="WAITING">Waiting Lobby</option>
                        <option value="LIVE">Live Now</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="CANCELLED">Cancelled</option>
                    </select>
                </div>

                <div className="row-wrap" style={{ gap: "8px" }}>
                    {providerInfo ? (
                        <span className="badge badge-navy" title={providerInfo.scaleNotice || undefined}>
                            Provider: {providerInfo.provider}
                        </span>
                    ) : null}
                    <button type="button" className="btn btn-accent" onClick={() => setCreateOpen(true)}>
                        <Plus size={16} /> Schedule Live Class
                    </button>
                </div>
            </section>

            {/* Full Virtual Classroom View when a session is active */}
            {activeSessionId && snapshot ? (
                <section className="card stack-md" style={{ border: "2px solid #14213D", padding: "16px" }}>
                    {/* Classroom Header */}
                    <div className="row-between" style={{ flexWrap: "wrap", gap: "10px", paddingBottom: "10px", borderBottom: "1px solid var(--border-subtle)" }}>
                        <div>
                            <div className="row-wrap" style={{ gap: "6px" }}>
                                <StatusBadge status={snapshot.session.sessionStatus} />
                                <span className="badge badge-navy">{snapshot.session.className} · Sec {snapshot.session.sectionName}</span>
                                <span className="badge badge-neutral">{snapshot.session.subjectName}</span>
                                {snapshot.session.sessionStatus === "LIVE" ? (
                                    <span className="badge badge-coral">{formatDuration(elapsedSec)}</span>
                                ) : null}
                                <span className="badge badge-neutral">WS: {rtc.wsStatus}</span>
                                <span className="badge badge-neutral">RTC Peers: {Object.values(rtc.peerConnectionStates).filter((s) => s === "connected").length}/{Math.max(0, rtc.peers.length - 1)}</span>
                            </div>
                            <h2 className="card-title" style={{ marginTop: "6px", marginBottom: 0 }}>{snapshot.session.sessionTitle}</h2>
                        </div>

                        <div className="row-wrap" style={{ gap: "6px" }}>
                            {snapshot.session.sessionStatus === "CREATED" ? (
                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => void runLifecycleAction(snapshot.session.sessionId, "open", snapshot.session.controlRevision)}>Open Lobby</button>
                            ) : null}
                            {(snapshot.session.sessionStatus === "CREATED" || snapshot.session.sessionStatus === "WAITING") ? (
                                <button type="button" className="btn btn-accent btn-sm" onClick={() => void runLifecycleAction(snapshot.session.sessionId, "start", snapshot.session.controlRevision)}>
                                    <Play size={13} /> Go Live
                                </button>
                            ) : null}
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { rtc.stopAllLocalMedia(); setActiveSessionId(null); setSnapshot(null); }}>
                                Close Room View
                            </button>
                            {(snapshot.session.sessionStatus === "LIVE" || snapshot.session.sessionStatus === "RECONNECTING") ? (
                                <button type="button" className="btn btn-primary btn-sm" style={{ background: "#B91C1C" }} onClick={() => void runLifecycleAction(snapshot.session.sessionId, "end", snapshot.session.controlRevision)}>
                                    <Square size={13} /> End Class
                                </button>
                            ) : null}
                        </div>
                    </div>

                    {rtc.audioBlocked ? (
                        <div className="card row-between" style={{ borderLeft: "4px solid #FF6B5B", padding: "8px 12px" }}>
                            <span style={{ fontSize: "0.84rem" }}>Browser autoplay blocked participant audio.</span>
                            <button type="button" className="btn btn-accent btn-sm" onClick={rtc.unlockAudio}>Enable Audio</button>
                        </div>
                    ) : null}

                    {/* Main Stage + Side Panel */}
                    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 2.3fr) minmax(280px, 1fr)", gap: "14px", alignItems: "start" }}>
                        <div className="stack-md">
                            {/* Main Teaching Area */}
                            {rtc.isScreenSharing && rtc.screenStream ? (
                                <ParticipantVideoTile
                                    name="Your Shared Screen (Live to Students)"
                                    role="TEACHER"
                                    stream={rtc.screenStream}
                                    streamVersion={rtc.mediaVersion}
                                    muted
                                    isMicMuted={rtc.isMicMuted}
                                    isCameraOff={false}
                                    isScreenShare
                                />
                            ) : rtc.remoteScreenStreams.length > 0 ? (
                                <ParticipantVideoTile
                                    name={`${rtc.remoteScreenStreams[0].name}'s Shared Screen`}
                                    role={rtc.remoteScreenStreams[0].role}
                                    stream={rtc.remoteScreenStreams[0].stream}
                                    streamVersion={rtc.remoteScreenStreams[0].version}
                                    isMicMuted={!rtc.remoteScreenStreams[0].micEnabled}
                                    isCameraOff={false}
                                    isScreenShare
                                    outputDeviceId={rtc.selectedOutputDevice}
                                    onAutoplayBlocked={() => rtc.setAudioBlocked(true)}
                                />
                            ) : presentationMode === "LESSON_STUDIO" ? (
                                <LessonPresentationStage
                                    lessonTitle={snapshot.session.lessonTitle || "Teaching Studio Lesson"}
                                    studioSections={studioSections}
                                    classicStages={snapshot.lesson?.stages}
                                    activeSectionIndex={activeSectionIdx}
                                    zoomLevel={zoomLevel}
                                    isPresenter
                                    onNavigateIndex={(idx) => void liveClassroomApi.setPresentationMode(snapshot.session.sessionId, { mode: "LESSON_STUDIO", activeSectionIndex: idx }).then(() => loadConsoleData(snapshot.session.sessionId))}
                                    onZoomChange={(z) => void liveClassroomApi.setPresentationMode(snapshot.session.sessionId, { mode: "LESSON_STUDIO", zoomLevel: z }).then(() => loadConsoleData(snapshot.session.sessionId))}
                                    onSwitchLesson={() => setLessonPickerOpen(true)}
                                />
                            ) : null}

                            {/* Video Grid (Teacher + Remote Students) */}
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: "10px" }}>
                                <ParticipantVideoTile
                                    name={user?.name || "You"}
                                    role="TEACHER"
                                    stream={rtc.localStream}
                                    streamVersion={rtc.mediaVersion}
                                    muted
                                    isMicMuted={rtc.isMicMuted}
                                    isCameraOff={rtc.isCameraOff}
                                    isActiveSpeaker={rtc.activeSpeakerId === user?.id}
                                    compact={rtc.isScreenSharing || presentationMode !== "CAMERA"}
                                />
                                {rtc.remoteStreams.map((rs) => {
                                    const part = participants.find((p) => String(p.userId) === String(rs.userId));
                                    return (
                                        <ParticipantVideoTile
                                            key={rs.userId}
                                            name={rs.name}
                                            role={rs.role}
                                            stream={rs.stream}
                                            streamVersion={rs.version}
                                            isMicMuted={!rs.micEnabled}
                                            isCameraOff={!rs.cameraEnabled}
                                            isHandRaised={Boolean(part?.isHandRaised)}
                                            outputDeviceId={rtc.selectedOutputDevice}
                                            compact={rtc.isScreenSharing || presentationMode !== "CAMERA"}
                                            onAutoplayBlocked={() => rtc.setAudioBlocked(true)}
                                        />
                                    );
                                })}
                            </div>
                        </div>

                        {/* Classroom Side Panel */}
                        <aside className="card-elevated stack-sm" style={{ padding: "12px" }}>
                            <div className="row-wrap" style={{ gap: "4px" }}>
                                <button type="button" className={`btn btn-sm ${sideTab === "participants" ? "btn-primary" : "btn-secondary"}`} onClick={() => setSideTab("participants")}>
                                    <Users size={13} /> {participants.length}
                                    {raisedHandsCount > 0 ? <span style={{ marginLeft: "4px", color: "#FBBF24" }}>({raisedHandsCount} <Hand size={11} />)</span> : null}
                                </button>
                                <button type="button" className={`btn btn-sm ${sideTab === "chat" ? "btn-primary" : "btn-secondary"}`} onClick={() => setSideTab("chat")}>
                                    <MessageSquare size={13} /> Chat
                                </button>
                                <button type="button" className={`btn btn-sm ${sideTab === "qa" ? "btn-primary" : "btn-secondary"}`} onClick={() => setSideTab("qa")}>
                                    Polls/Q&A
                                </button>
                                <button type="button" className={`btn btn-sm ${sideTab === "attendance" ? "btn-primary" : "btn-secondary"}`} onClick={() => { setSideTab("attendance"); void loadAttendance(snapshot.session.sessionId); }}>
                                    Attendance
                                </button>
                            </div>

                            {sideTab === "participants" ? (
                                <div className="stack-xs" style={{ maxHeight: "360px", overflowY: "auto" }}>
                                    {participants.map((p) => {
                                        const pid = p.participantId || p.id || p.userId;
                                        return (
                                            <div key={pid} className="row-between" style={{ padding: "6px 8px", borderRadius: "var(--radius-xs)", background: p.isHandRaised ? "rgba(245,158,11,0.14)" : "var(--brand-cream-soft)", fontSize: "0.82rem", gap: "6px" }}>
                                                <div style={{ minWidth: 0 }}>
                                                    <div style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: "4px" }}>
                                                        {p.userName || p.name || `User #${p.userId}`}
                                                        {p.isHandRaised ? <Hand size={12} style={{ color: "#D97706" }} /> : null}
                                                    </div>
                                                    <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>{p.participantStatus} · {p.isMicMuted ? "Muted" : "Unmuted"}</div>
                                                </div>
                                                <div className="row-wrap" style={{ gap: "3px" }}>
                                                    {p.participantStatus === "WAITING" ? (
                                                        <button type="button" className="btn btn-primary btn-sm" onClick={async () => { await liveClassroomApi.admitParticipant(snapshot.session.sessionId, pid); await loadConsoleData(snapshot.session.sessionId); }} title="Admit"><UserCheck size={12} /></button>
                                                    ) : null}
                                                    {p.isHandRaised ? (
                                                        <button type="button" className="btn btn-secondary btn-sm" onClick={async () => { await liveClassroomApi.setHandState(snapshot.session.sessionId, false, p.userId); await loadConsoleData(snapshot.session.sessionId); }} title="Lower hand">Lower</button>
                                                    ) : null}
                                                    {p.participantRole === "STUDENT" ? (
                                                        <>
                                                            <button type="button" className="btn btn-secondary btn-sm" onClick={async () => { await liveClassroomApi.muteParticipant(snapshot.session.sessionId, pid, { canSpeak: Boolean(!p.canSpeak), muteMic: Boolean(p.canSpeak) }); await loadConsoleData(snapshot.session.sessionId); }} title={p.canSpeak ? "Mute student" : "Allow speak"}>
                                                                {p.canSpeak ? <MicOff size={12} /> : <Mic size={12} />}
                                                            </button>
                                                            <button type="button" className="btn btn-ghost btn-sm" onClick={async () => { await liveClassroomApi.removeParticipant(snapshot.session.sessionId, pid, "Removed by host"); await loadConsoleData(snapshot.session.sessionId); }} title="Remove"><UserX size={12} /></button>
                                                        </>
                                                    ) : null}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : null}

                            {sideTab === "chat" ? (
                                <div className="stack-sm">
                                    <div className="stack-xs" style={{ maxHeight: "280px", overflowY: "auto" }}>
                                        {messages.length === 0 ? <span className="text-muted" style={{ fontSize: "0.82rem" }}>No chat messages yet.</span> : messages.map((m) => (
                                            <div key={m.messageId || m.id} style={{ fontSize: "0.82rem", padding: "5px 8px", borderRadius: "var(--radius-xs)", background: "var(--brand-cream-soft)" }}>
                                                <strong>{m.senderName || "Participant"}:</strong> {m.messageText}
                                            </div>
                                        ))}
                                    </div>
                                    <form onSubmit={handleSendChat} className="row-wrap" style={{ gap: "6px" }}>
                                        <input className="input" style={{ flex: 1 }} placeholder="Send class message..." value={chatText} onChange={(e) => setChatText(e.target.value)} />
                                        <button type="submit" className="btn btn-primary btn-sm">Send</button>
                                    </form>
                                </div>
                            ) : null}

                            {sideTab === "qa" ? (
                                <div className="stack-sm" style={{ maxHeight: "360px", overflowY: "auto" }}>
                                    <form onSubmit={handleLaunchPoll} className="row-wrap" style={{ gap: "6px" }}>
                                        <input className="input" style={{ flex: 1 }} placeholder="Launch quick poll..." value={pollPrompt} onChange={(e) => setPollPrompt(e.target.value)} />
                                        <button type="submit" className="btn btn-secondary btn-sm">Ask</button>
                                    </form>
                                    {activities.map((a) => {
                                        const aid = a.activityId || a.id || "";
                                        const st = a.activityStatus || a.status || "ACTIVE";
                                        return (
                                            <div key={aid} className="row-between" style={{ fontSize: "0.8rem", padding: "6px", background: "var(--brand-cream-soft)", borderRadius: "var(--radius-xs)" }}>
                                                <span>{a.activityConfig?.prompt || a.activityConfig?.question || a.activityType}</span>
                                                <StatusBadge status={st} />
                                            </div>
                                        );
                                    })}
                                    {questions.map((q) => {
                                        const qid = q.questionId || q.id || "";
                                        const st = q.questionStatus || q.status || "SUBMITTED";
                                        return (
                                            <div key={qid} style={{ fontSize: "0.8rem", padding: "6px", background: "var(--brand-cream-soft)", borderRadius: "var(--radius-xs)" }}>
                                                <strong>{q.studentName || "Student"}:</strong> {q.questionText}
                                                {st === "SUBMITTED" ? (
                                                    <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: "4px", display: "block" }} onClick={async () => { await apiRequest(`/api/v1/live-classroom/sessions/${snapshot.session.sessionId}/questions/${qid}/resolve`, { method: "POST", body: { answerText: "Addressed live" } }); await loadConsoleData(snapshot.session.sessionId); }}>Resolve</button>
                                                ) : null}
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : null}

                            {sideTab === "attendance" ? (
                                <div className="stack-xs" style={{ maxHeight: "360px", overflowY: "auto", fontSize: "0.8rem" }}>
                                    {!attendance ? <span className="text-muted">Loading attendance...</span> : (
                                        <>
                                            <div className="row-wrap" style={{ gap: "6px", marginBottom: "4px" }}>
                                                <span className="badge badge-neutral">Enrolled: {attendance.summary.totalEnrolled}</span>
                                                <span className="badge badge-coral">Joined: {attendance.summary.totalJoined}</span>
                                            </div>
                                            {attendance.roster.map((r) => (
                                                <div key={r.userId} className="row-between" style={{ padding: "5px 6px", background: "var(--brand-cream-soft)", borderRadius: "var(--radius-xs)" }}>
                                                    <span><strong>{r.name}</strong><br /><span className="text-muted">{formatDuration(r.totalDurationSeconds)} · {r.rejoinCount} rejoin</span></span>
                                                    <StatusBadge status={r.attendanceStatus} />
                                                </div>
                                            ))}
                                        </>
                                    )}
                                </div>
                            ) : null}
                        </aside>
                    </div>

                    {/* Bottom Classroom Controls */}
                    <div className="row-between" style={{ background: "#14213D", borderRadius: "var(--radius-md)", padding: "10px 16px", flexWrap: "wrap", gap: "8px" }}>
                        <div className="row-wrap" style={{ gap: "8px" }}>
                            <button type="button" className={`btn btn-sm ${rtc.isMicMuted ? "btn-secondary" : "btn-accent"}`} onClick={() => void rtc.toggleMic()}>
                                {rtc.isMicMuted ? <><MicOff size={15} /> Unmute</> : <><Mic size={15} /> Mute</>}
                            </button>
                            <button type="button" className={`btn btn-sm ${rtc.isCameraOff ? "btn-secondary" : "btn-accent"}`} onClick={() => void rtc.toggleCamera()}>
                                {rtc.isCameraOff ? <><VideoOff size={15} /> Start Video</> : <><Video size={15} /> Stop Video</>}
                            </button>
                            <button type="button" className={`btn btn-sm ${rtc.isScreenSharing ? "btn-accent" : "btn-secondary"}`} onClick={() => void handleToggleScreenShare()}>
                                {rtc.isScreenSharing ? <><MonitorOff size={15} /> Stop Share</> : <><MonitorUp size={15} /> Share Screen</>}
                            </button>
                            <button
                                type="button"
                                className={`btn btn-sm ${presentationMode === "LESSON_STUDIO" ? "btn-accent" : "btn-secondary"}`}
                                onClick={() => {
                                    if (snapshot.session.lessonId) void handlePresentMode(presentationMode === "LESSON_STUDIO" ? "CAMERA" : "LESSON_STUDIO");
                                    else setLessonPickerOpen(true);
                                }}
                            >
                                <Presentation size={15} /> {presentationMode === "LESSON_STUDIO" ? "Back to Video" : "Present Lesson"}
                            </button>
                        </div>

                        <div className="row-wrap" style={{ gap: "8px" }}>
                            <button type="button" className="btn btn-sm btn-secondary" onClick={() => setRecordingModalOpen(true)}>
                                <CircleDot size={15} /> Record ({recordings.filter((r) => r.status === "RECORDING").length > 0 ? "LIVE" : providerInfo?.supportsRecording ? "Ready" : "Unavailable"})
                            </button>
                            <button type="button" className="btn btn-sm btn-secondary" onClick={() => setSettingsOpen(true)}>
                                <Settings size={15} /> Settings
                            </button>
                        </div>
                    </div>
                </section>
            ) : null}

            {/* Sessions List */}
            <section className="card">
                <div className="card-header">
                    <h2 className="card-title">{viewTab === "past" ? "Past Classroom Sessions" : "Live & Upcoming Classes"}</h2>
                </div>
                {loading ? (
                    <LoadingSkeleton rows={4} />
                ) : filteredSessions.length === 0 ? (
                    <EmptyState icon={<Radio size={18} />} title={viewTab === "past" ? "No past sessions yet" : "No upcoming live classes"} description="Schedule a live class linked to one of your assigned sections and a prepared Teaching Studio lesson." />
                ) : (
                    <div className="grid-2">
                        {filteredSessions.map((s) => (
                            <article key={s.sessionId} className="card-elevated stack-xs" style={{ padding: "14px", border: activeSessionId === s.sessionId ? "2px solid #FF6B5B" : undefined }}>
                                <div className="row-between">
                                    <span className="badge badge-navy">{s.subjectName || "Subject"}</span>
                                    <StatusBadge status={s.sessionStatus} />
                                </div>
                                <strong style={{ fontSize: "0.98rem" }}>{s.sessionTitle}</strong>
                                <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                                    {s.className} · Section {s.sectionName}{s.lessonTitle ? ` · Lesson: ${s.lessonTitle}` : ""}
                                </div>
                                {s.scheduledStartAt ? (
                                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                                        Scheduled {formatDate(s.scheduledStartAt)} {formatTime(s.scheduledStartAt)} ({s.expectedDurationMinutes || 45} min)
                                    </div>
                                ) : null}
                                <div className="row-wrap" style={{ gap: "6px", marginTop: "6px" }}>
                                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setActiveSessionId(s.sessionId)}>
                                        {["LIVE", "WAITING"].includes(s.sessionStatus) ? "Enter Classroom" : "Open Console"}
                                    </button>
                                    {s.sessionStatus === "CREATED" ? (
                                        <button type="button" className="btn btn-accent btn-sm" onClick={() => void runLifecycleAction(s.sessionId, "start", s.controlRevision)}>
                                            <Play size={12} /> Start
                                        </button>
                                    ) : null}
                                    {["CREATED", "WAITING"].includes(s.sessionStatus) ? (
                                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void runLifecycleAction(s.sessionId, "cancel", s.controlRevision)}>Cancel</button>
                                    ) : null}
                                </div>
                            </article>
                        ))}
                    </div>
                )}
                {pagination ? (
                    <div style={{ marginTop: "12px" }}>
                        <PaginationControls page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} onPageChange={setPage} />
                    </div>
                ) : null}
            </section>

            {/* Schedule Class Modal */}
            <ModalDialog open={createOpen} title="Schedule Live Classroom Session" onClose={() => setCreateOpen(false)} maxWidth="640px">
                <form onSubmit={handleCreateSession} className="stack-md">
                    <label className="field">
                        <span className="field-label">Session Title</span>
                        <input className="input" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. Algebra Interactive Class" required />
                    </label>
                    <div className="grid-2">
                        <label className="field">
                            <span className="field-label">Section</span>
                            <select className="select" value={newSectionId} onChange={(e) => setNewSectionId(e.target.value)} required>
                                {(studioCtx?.sections ?? []).map((s) => <option key={s.sectionId} value={s.sectionId}>{s.className} {s.sectionName}</option>)}
                            </select>
                        </label>
                        <label className="field">
                            <span className="field-label">Subject</span>
                            <select className="select" value={newSubjectId} onChange={(e) => setNewSubjectId(e.target.value)} required>
                                {(studioCtx?.subjects ?? []).map((s) => <option key={s.subjectId} value={s.subjectId}>{s.subjectName}</option>)}
                            </select>
                        </label>
                    </div>
                    <div className="grid-3">
                        <label className="field">
                            <span className="field-label">Date (optional)</span>
                            <input type="date" className="input" value={newScheduledDate} onChange={(e) => setNewScheduledDate(e.target.value)} />
                        </label>
                        <label className="field">
                            <span className="field-label">Start Time</span>
                            <input type="time" className="input" value={newScheduledTime} onChange={(e) => setNewScheduledTime(e.target.value)} />
                        </label>
                        <label className="field">
                            <span className="field-label">Duration (min)</span>
                            <input type="number" min={10} max={240} className="input" value={newDuration} onChange={(e) => setNewDuration(Number(e.target.value) || 45)} />
                        </label>
                    </div>
                    <label className="field">
                        <span className="field-label">Published Lesson (optional — or attach any Teaching Studio lesson inside room)</span>
                        <select className="select" value={newLessonPair} onChange={(e) => setNewLessonPair(e.target.value)}>
                            <option value="">Attach Teaching Studio lesson inside classroom</option>
                            {classicLessons.filter((l) => l.currentPublishedVersionId).map((l) => (
                                <option key={l.lessonId} value={`${l.lessonId}:${l.currentPublishedVersionId}`}>{l.title}</option>
                            ))}
                        </select>
                    </label>
                    <label className="field">
                        <span className="field-label">Meeting Instructions (optional)</span>
                        <input className="input" value={newInstructions} onChange={(e) => setNewInstructions(e.target.value)} placeholder="Bring your notebook / textbook Chapter 3" />
                    </label>
                    <div className="row-wrap" style={{ gap: "14px", fontSize: "0.86rem" }}>
                        <label><input type="checkbox" checked={waitingRoomEnabled} onChange={(e) => setWaitingRoomEnabled(e.target.checked)} /> Waiting room</label>
                        <label><input type="checkbox" checked={allowStudentMic} onChange={(e) => setAllowStudentMic(e.target.checked)} /> Allow student mic</label>
                        <label><input type="checkbox" checked={allowStudentCamera} onChange={(e) => setAllowStudentCamera(e.target.checked)} /> Allow student camera</label>
                        <label><input type="checkbox" checked={allowStudentScreenShare} onChange={(e) => setAllowStudentScreenShare(e.target.checked)} /> Allow student share</label>
                    </div>
                    <div className="row-wrap" style={{ justifyContent: "flex-end", gap: "8px" }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
                        <button type="submit" className="btn btn-primary">Schedule Session</button>
                    </div>
                </form>
            </ModalDialog>

            {/* Teaching Studio Lesson Picker Modal */}
            <ModalDialog open={lessonPickerOpen} title="Present Teaching Studio Lesson" onClose={() => setLessonPickerOpen(false)}>
                <div className="stack-sm">
                    {studioLessons.length === 0 ? (
                        <p className="text-muted">No lessons authored yet in Teaching Studio. Create one first or use Screen Share with a downloaded PDF/PPTX.</p>
                    ) : studioLessons.map((l) => (
                        <div key={l.lessonId} className="row-between" style={{ padding: "10px", background: "var(--brand-cream-soft)", borderRadius: "var(--radius-sm)" }}>
                            <div>
                                <strong>{l.title}</strong>
                                <div className="text-muted" style={{ fontSize: "0.78rem" }}>{l.className} · {l.subjectName} · {l.sectionCount} section(s)</div>
                            </div>
                            <button type="button" className="btn btn-accent btn-sm" onClick={() => void handleAttachStudioLesson(l.lessonId)}>Present Live</button>
                        </div>
                    ))}
                </div>
            </ModalDialog>

            {/* Device Settings Modal */}
            <ModalDialog open={settingsOpen} title="Audio & Video Device Settings" onClose={() => setSettingsOpen(false)}>
                <div className="stack-md">
                    {providerInfo?.scaleNotice ? <div className="card" style={{ borderLeft: "4px solid var(--status-warning-text)", fontSize: "0.82rem" }}>{providerInfo.scaleNotice}</div> : null}
                    <label className="field">
                        <span className="field-label">Camera</span>
                        <select className="select" value={rtc.selectedVideoDevice} onChange={(e) => rtc.setSelectedVideoDevice(e.target.value)}>
                            <option value="">Default camera</option>
                            {rtc.videoDevices.map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Camera ${d.deviceId.slice(0, 6)}`}</option>)}
                        </select>
                    </label>
                    <label className="field">
                        <span className="field-label">Microphone</span>
                        <select className="select" value={rtc.selectedAudioDevice} onChange={(e) => rtc.setSelectedAudioDevice(e.target.value)}>
                            <option value="">Default microphone</option>
                            {rtc.audioInputDevices.map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Mic ${d.deviceId.slice(0, 6)}`}</option>)}
                        </select>
                    </label>
                    <label className="field">
                        <span className="field-label">Speaker / Output</span>
                        <select className="select" value={rtc.selectedOutputDevice} onChange={(e) => rtc.setSelectedOutputDevice(e.target.value)}>
                            <option value="">Default speaker</option>
                            {rtc.audioOutputDevices.map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Speaker ${d.deviceId.slice(0, 6)}`}</option>)}
                        </select>
                    </label>
                    {snapshot ? (
                        <div className="stack-xs" style={{ fontSize: "0.85rem", borderTop: "1px solid var(--border-subtle)", paddingTop: "10px" }}>
                            <strong>Student Permissions</strong>
                            <label><input type="checkbox" checked={Boolean(snapshot.session.allowStudentMic)} onChange={(e) => void liveClassroomApi.updatePermissions(snapshot.session.sessionId, { allowStudentMic: e.target.checked }).then(() => loadConsoleData(snapshot.session.sessionId))} /> Allow student microphones</label>
                            <label><input type="checkbox" checked={Boolean(snapshot.session.allowStudentCamera)} onChange={(e) => void liveClassroomApi.updatePermissions(snapshot.session.sessionId, { allowStudentCamera: e.target.checked }).then(() => loadConsoleData(snapshot.session.sessionId))} /> Allow student cameras</label>
                        </div>
                    ) : null}
                </div>
            </ModalDialog>

            {/* Recording Modal (honest provider status) */}
            <ModalDialog open={recordingModalOpen} title="Session Recording" onClose={() => setRecordingModalOpen(false)}>
                <div className="stack-md">
                    {!providerInfo?.supportsRecording ? (
                        <div className="card" style={{ borderLeft: "4px solid var(--status-warning-text)", fontSize: "0.86rem" }}>
                            {providerInfo?.recordingReason || "Server-side recording is not configured on this server."}
                        </div>
                    ) : (
                        <div className="stack-sm">
                            <label style={{ fontSize: "0.86rem" }}><input type="checkbox" checked={consentChecked} onChange={(e) => setConsentChecked(e.target.checked)} /> I confirm participant recording consent per school policy.</label>
                            <button type="button" className="btn btn-accent" disabled={!consentChecked || !activeSessionId} onClick={() => activeSessionId && void liveClassroomApi.startRecording(activeSessionId, true).then(() => { setNotice("Recording started."); void loadConsoleData(activeSessionId); }).catch((e) => setError(e instanceof Error ? e.message : "Could not start recording"))}>Start Recording</button>
                        </div>
                    )}
                    {recordings.map((r) => (
                        <div key={r.id} className="row-between" style={{ padding: "8px", background: "var(--brand-cream-soft)", borderRadius: "var(--radius-sm)", fontSize: "0.84rem" }}>
                            <span><strong>{r.title}</strong> ({r.status} · {r.visibility})</span>
                            <div className="row-wrap" style={{ gap: "4px" }}>
                                {r.status === "RECORDING" && activeSessionId ? (
                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => void liveClassroomApi.stopRecording(activeSessionId, r.id).then(() => loadConsoleData(activeSessionId))}>Stop</button>
                                ) : null}
                                {r.status === "READY" && r.visibility === "TEACHER_ONLY" && activeSessionId ? (
                                    <button type="button" className="btn btn-primary btn-sm" onClick={() => void liveClassroomApi.publishRecording(activeSessionId, r.id).then(() => loadConsoleData(activeSessionId))}>Publish to Section</button>
                                ) : null}
                            </div>
                        </div>
                    ))}
                </div>
            </ModalDialog>
        </div>
    );
}
