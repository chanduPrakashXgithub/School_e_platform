import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
    Hand,
    LogOut,
    MessageSquare,
    Mic,
    MicOff,
    PlayCircle,
    Radio,
    RefreshCw,
    Send,
    Users,
    Video,
    VideoOff
} from "lucide-react";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    ModalDialog,
    PaginationControls,
    StatusBadge,
    UnavailableNotice
} from "../../../shared/components/StateViews";
import type {
    LiveClassroomSnapshot,
    PaginationMeta,
    StudentLiveSessionItem
} from "../../../shared/types/api";
import { useAuth } from "../../auth/authContextDef";
import { usePreferences } from "../../preferences/preferencesContextDef";
import { useWebRtcClassroom } from "../../live-classroom/hooks/useWebRtcClassroom";
import { ParticipantVideoTile } from "../../live-classroom/components/ParticipantVideoTile";
import { LessonPresentationStage } from "../../live-classroom/components/LessonPresentationStage";
import {
    studentLiveClassesApi,
    type StudentLiveActivityRow,
    type StudentLiveChatRow,
    type StudentLiveQuestionRow
} from "../api/student-live-classes.api";
import { formatErrorMessage } from "../utils/student-helpers";

export function StudentLiveClassroomPage() {
    const [searchParams] = useSearchParams();
    const { user } = useAuth();
    const { formatDate, formatTime } = usePreferences();

    const [viewTab, setViewTab] = useState<"upcoming" | "past" | "recordings">("upcoming");
    const [statusFilter, setStatusFilter] = useState<"ALL" | "LIVE" | "WAITING" | "CREATED" | "COMPLETED" | "CANCELLED">("ALL");
    const [page, setPage] = useState(1);
    const [sessions, setSessions] = useState<StudentLiveSessionItem[]>([]);
    const [recordings, setRecordings] = useState<Array<{ id: string; sessionId: string; title: string; sessionTitle: string; subjectName: string; teacherName: string; externalUrl?: string | null; durationSeconds?: number | null; createdAt: string }>>([]);
    const [pagination, setPagination] = useState<PaginationMeta | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<{ message: string; code?: string } | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
    const [participantStatus, setParticipantStatus] = useState<string>("JOINED");
    const [snapshot, setSnapshot] = useState<LiveClassroomSnapshot | null>(null);
    const [activities, setActivities] = useState<StudentLiveActivityRow[]>([]);
    const [questions, setQuestions] = useState<StudentLiveQuestionRow[]>([]);
    const [messages, setMessages] = useState<StudentLiveChatRow[]>([]);
    const [participants, setParticipants] = useState<Array<{ userId: string; name?: string; participantRole?: string; isMicMuted?: boolean | number; isCameraOff?: boolean | number; isHandRaised?: boolean | number }>>([]);
    const [questionInput, setQuestionInput] = useState("");
    const [chatInput, setChatInput] = useState("");
    const [activityAnswers, setActivityAnswers] = useState<Record<string, string>>({});
    const [handRaised, setHandRaised] = useState(false);

    const [summaryModal, setSummaryModal] = useState<{
        session: StudentLiveSessionItem;
        participantCount: number;
        questionCount: number;
        activityCount: number;
        officialAttendanceStatus: "UNAVAILABLE";
    } | null>(null);

    const loadSessions = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [res, recRes] = await Promise.all([
                studentLiveClassesApi.listSessions({ status: statusFilter, page, limit: 16 }),
                studentLiveClassesApi.listAllRecordings().catch(() => ({ items: [] }))
            ]);
            setSessions(res.sessions ?? []);
            setPagination(res.pagination ?? null);
            setRecordings(recRes.items ?? []);
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to load live classroom sessions."));
        } finally {
            setLoading(false);
        }
    }, [statusFilter, page]);

    useEffect(() => {
        void loadSessions();
    }, [loadSessions]);

    const loadRoomState = useCallback(async (sessionId: string) => {
        try {
            const [snap, acts, qs, msgs, parts] = await Promise.all([
                studentLiveClassesApi.getSnapshot(sessionId),
                studentLiveClassesApi.listActivities(sessionId),
                studentLiveClassesApi.listQuestions(sessionId),
                studentLiveClassesApi.listMessages(sessionId, 50),
                studentLiveClassesApi.listSessionParticipants
                    ? studentLiveClassesApi.listSessionParticipants(sessionId).catch(() => [])
                    : Promise.resolve([])
            ]);
            setSnapshot(snap);
            setActivities(acts.activities ?? []);
            setQuestions(qs.questions ?? []);
            setMessages(msgs.messages ?? []);
            setParticipants(Array.isArray(parts) ? parts : []);
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to sync live classroom snapshot."));
        }
    }, []);

    const rtc = useWebRtcClassroom({
        sessionId: activeSessionId,
        currentUserId: user?.id || "0",
        currentUserName: user?.name || "Student",
        currentUserRole: "STUDENT",
        iceServers: snapshot?.provider?.iceServers,
        enabled: Boolean(activeSessionId && participantStatus === "JOINED"),
        onRoomEvent: (evt) => {
            if (evt.eventType === "SESSION_COMPLETED") {
                setNotice("Your teacher has ended the live classroom session.");
                rtc.stopAllLocalMedia();
            }
            if (activeSessionId && participantStatus === "JOINED") {
                void loadRoomState(activeSessionId);
            }
        },
        onMediaStateChange: (state) => {
            if (activeSessionId) {
                void studentLiveClassesApi.updateMediaState(activeSessionId, state).catch(() => {});
            }
        }
    });

    const handleJoin = useCallback(async (sessionId: string) => {
        setError(null);
        setNotice(null);
        try {
            const joined = await studentLiveClassesApi.joinSession(sessionId);
            setActiveSessionId(sessionId);
            setParticipantStatus(joined.participantStatus);
            setHandRaised(false);
            if (joined.participantStatus === "WAITING") {
                setNotice("You are in the waiting room. Live presentation and video will start once your teacher admits you.");
            } else {
                await loadRoomState(sessionId);
            }
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to join this live session."));
        }
    }, [loadRoomState]);

    // Auto-join when opened directly from a notification deep-link (?sessionId=...)
    const deepLinkSessionId = searchParams.get("sessionId");
    useEffect(() => {
        if (deepLinkSessionId && !activeSessionId) {
            void handleJoin(deepLinkSessionId);
        }
    }, [deepLinkSessionId, activeSessionId, handleJoin]);

    const handleReconnect = async () => {
        if (!activeSessionId) return;
        setError(null);
        try {
            const snap = await studentLiveClassesApi.reconnectSession(activeSessionId);
            if (snap) setSnapshot(snap);
            await loadRoomState(activeSessionId);
            setNotice("Session snapshot synchronized.");
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to reconnect to session."));
        }
    };

    const handleLeave = async () => {
        if (!activeSessionId) return;
        try {
            rtc.stopAllLocalMedia();
            await studentLiveClassesApi.leaveSession(activeSessionId);
            setActiveSessionId(null);
            setSnapshot(null);
            setHandRaised(false);
            setNotice("Left the classroom session.");
            void loadSessions();
        } catch (err) {
            setError(formatErrorMessage(err, "Failed to leave session cleanly."));
        }
    };

    const handleToggleHand = async () => {
        if (!activeSessionId) return;
        const next = !handRaised;
        try {
            await studentLiveClassesApi.setHandState(activeSessionId, next);
            setHandRaised(next);
        } catch (err) {
            setError(formatErrorMessage(err, "Could not update hand-raise state."));
        }
    };

    const handleViewSummary = async (sessionId: string) => {
        setError(null);
        try {
            const res = await studentLiveClassesApi.getSessionSummary(sessionId);
            setSummaryModal(res);
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to load session summary."));
        }
    };

    const handleSubmitActivity = async (activityId: string) => {
        if (!activeSessionId) return;
        const answerText = (activityAnswers[activityId] || "").trim();
        if (!answerText) return;
        try {
            await studentLiveClassesApi.submitActivityResponse(activeSessionId, activityId, { selectedOption: answerText, answer: answerText });
            setNotice("Activity response submitted.");
            await loadRoomState(activeSessionId);
        } catch (err) {
            setError(formatErrorMessage(err, "Could not submit activity response."));
        }
    };

    const handleAskQuestion = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeSessionId || !questionInput.trim()) return;
        try {
            await studentLiveClassesApi.submitQuestion(activeSessionId, questionInput.trim());
            setQuestionInput("");
            await loadRoomState(activeSessionId);
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to send question."));
        }
    };

    const handleSendChat = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeSessionId || !chatInput.trim()) return;
        try {
            await studentLiveClassesApi.sendMessage(activeSessionId, chatInput.trim());
            setChatInput("");
            await loadRoomState(activeSessionId);
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to send chat message."));
        }
    };

    const presentationMode = snapshot?.presentationState.presentationMode || "CAMERA";
    const remoteScreen = rtc.remoteScreenStreams[0] ?? null;
    const connectedRtcCount = Object.values(rtc.peerConnectionStates).filter((s) => s === "connected").length;
    const visibleSessions = sessions.filter((s) =>
        viewTab === "past" ? ["COMPLETED", "CANCELLED"].includes(s.sessionStatus) : !["COMPLETED", "CANCELLED"].includes(s.sessionStatus)
    );

    return (
        <div className="stack-lg">
            {error ? <ErrorBanner message={error.message} code={error.code} onRetry={() => void loadSessions()} /> : null}
            {rtc.mediaError ? <ErrorBanner message={rtc.mediaError} /> : null}
            {notice ? (
                <div className="student-dashboard-note" role="status">
                    <div>
                        <strong>Live Classroom Update</strong>
                        <p>{notice}</p>
                    </div>
                </div>
            ) : null}

            {/* Active Classroom Room */}
            {activeSessionId ? (
                <section className="card stack-md" style={{ border: "2px solid #14213D" }} aria-live="polite">
                    <div className="row-between" style={{ flexWrap: "wrap", gap: "8px", paddingBottom: "8px", borderBottom: "1px solid var(--border-subtle)" }}>
                        <div>
                            <div className="row-wrap" style={{ gap: "8px" }}>
                                <span className="badge badge-coral">Live Room</span>
                                <StatusBadge status={participantStatus} />
                                {snapshot?.session?.sessionStatus ? <StatusBadge status={snapshot.session.sessionStatus} /> : null}
                                <span className="badge badge-neutral">WS: {rtc.wsStatus}</span>
                                <span className="badge badge-neutral">Media Peers: {connectedRtcCount}/{Math.max(0, rtc.peers.length - 1)}</span>
                            </div>
                            <h2 className="card-title" style={{ marginTop: "6px", marginBottom: 0 }}>
                                {snapshot?.session?.sessionTitle || "Live Session"}
                            </h2>
                            {snapshot?.session?.teacherName ? (
                                <span className="card-subtitle">{snapshot.session.className} · Sec {snapshot.session.sectionName} · {snapshot.session.subjectName} · {snapshot.session.teacherName}</span>
                            ) : null}
                        </div>

                        <div className="row-wrap" style={{ gap: "6px" }}>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleReconnect()}>
                                <RefreshCw size={14} aria-hidden="true" /> Sync
                            </button>
                            <button type="button" className="btn btn-accent btn-sm" onClick={() => void handleLeave()}>
                                <LogOut size={14} aria-hidden="true" /> Leave Class
                            </button>
                        </div>
                    </div>

                    {participantStatus === "WAITING" ? (
                        <UnavailableNotice
                            label="Waiting Room"
                            reason="Waiting for teacher admission. Click Sync after your teacher admits you."
                            onRetry={() => void handleReconnect()}
                        />
                    ) : (
                        <>
                            {rtc.audioBlocked ? (
                                <div className="card row-between" style={{ borderLeft: "4px solid #FF6B5B", padding: "10px 14px", background: "var(--brand-cream)" }}>
                                    <span style={{ fontSize: "0.86rem", fontWeight: 600 }}>Your browser blocked autoplay for live teacher audio.</span>
                                    <button type="button" className="btn btn-accent btn-sm" onClick={rtc.unlockAudio}>Click to Enable Audio</button>
                                </div>
                            ) : null}

                            <div className="dashboard-main-grid" style={{ gridTemplateColumns: "minmax(0, 2fr) minmax(260px, 1fr)" }}>
                                <div className="stack-md">
                                    {/* Main Teaching Stage: Remote Screen Share takes immediate priority when live, else Teaching Studio Presentation */}
                                    {remoteScreen ? (
                                        <ParticipantVideoTile
                                            name={`${remoteScreen.name} (Shared Screen)`}
                                            role={remoteScreen.role}
                                            stream={remoteScreen.stream}
                                            streamVersion={remoteScreen.version}
                                            isMicMuted={!remoteScreen.micEnabled}
                                            isCameraOff={false}
                                            isScreenShare
                                            onAutoplayBlocked={() => rtc.setAudioBlocked(true)}
                                        />
                                    ) : presentationMode === "LESSON_STUDIO" ? (
                                        <LessonPresentationStage
                                            lessonTitle={snapshot?.session.lessonTitle || "Live Lesson Presentation"}
                                            studioSections={snapshot?.studioSections ?? []}
                                            classicStages={snapshot?.lesson?.stages}
                                            activeSectionIndex={snapshot?.presentationState.activeSectionIndex ?? 0}
                                            zoomLevel={snapshot?.presentationState.zoomLevel ?? 100}
                                            isPresenter={false}
                                        />
                                    ) : presentationMode === "SCREEN_SHARE" ? (
                                        <div className="card-elevated" style={{ padding: "32px 20px", textAlign: "center", background: "#14213D", color: "#F4EDE0" }}>
                                            <strong>Teacher started screen sharing</strong>
                                            <p style={{ fontSize: "0.84rem", opacity: 0.85, margin: "6px 0 0" }}>
                                                Connecting to screen-share video stream... If this persists, click <strong>Sync</strong>.
                                            </p>
                                        </div>
                                    ) : null}

                                    {/* Participant Video Grid (BOTH teacher camera AND student cameras remain visible even during screen share!) */}
                                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "10px" }}>
                                        {rtc.remoteStreams.map((rs) => {
                                            const part = participants.find((p) => String(p.userId) === String(rs.userId));
                                            const metaMicMuted = !rs.micEnabled;
                                            const metaCamOff = !rs.cameraEnabled;
                                            return (
                                                <ParticipantVideoTile
                                                    key={rs.userId}
                                                    name={rs.name}
                                                    role={rs.role}
                                                    stream={rs.stream}
                                                    streamVersion={rs.version}
                                                    isMicMuted={part ? Boolean(part.isMicMuted) && metaMicMuted : metaMicMuted}
                                                    isCameraOff={metaCamOff}
                                                    isHandRaised={Boolean(part?.isHandRaised)}
                                                    compact={Boolean(remoteScreen) || presentationMode !== "CAMERA"}
                                                    onAutoplayBlocked={() => rtc.setAudioBlocked(true)}
                                                />
                                            );
                                        })}
                                        <ParticipantVideoTile
                                            name={user?.name || "You"}
                                            role="STUDENT"
                                            stream={rtc.localStream}
                                            streamVersion={rtc.mediaVersion}
                                            muted
                                            isMicMuted={rtc.isMicMuted}
                                            isCameraOff={rtc.isCameraOff}
                                            isHandRaised={handRaised}
                                            compact={Boolean(remoteScreen) || presentationMode !== "CAMERA"}
                                        />
                                    </div>

                                    {/* Live Activities & Polls */}
                                    {activities.length > 0 ? (
                                        <div className="card-elevated stack-sm">
                                            <strong>Classroom Activities &amp; Polls</strong>
                                            {activities.map((act) => {
                                                const actId = act.activityId || act.id || "";
                                                const actStatus = act.activityStatus || act.status || "ACTIVE";
                                                return (
                                                    <div key={actId} className="card stack-sm" style={{ padding: "10px" }}>
                                                        <div className="row-between">
                                                            <strong>{act.activityConfig?.prompt || act.activityConfig?.question || act.activityType}</strong>
                                                            <StatusBadge status={actStatus} />
                                                        </div>
                                                        {actStatus !== "CLOSED" ? (
                                                            <div className="row-wrap" style={{ gap: "6px" }}>
                                                                {Array.isArray(act.activityConfig?.options) && act.activityConfig.options.length > 0 ? (
                                                                    act.activityConfig.options.map((opt) => (
                                                                        <button key={opt} type="button" className={`btn btn-sm ${activityAnswers[actId] === opt ? "btn-primary" : "btn-secondary"}`} onClick={() => setActivityAnswers((p) => ({ ...p, [actId]: opt }))}>
                                                                            {opt}
                                                                        </button>
                                                                    ))
                                                                ) : (
                                                                    <input type="text" className="input" placeholder="Your response..." value={activityAnswers[actId] || ""} onChange={(e) => setActivityAnswers((p) => ({ ...p, [actId]: e.target.value }))} />
                                                                )}
                                                                <button type="button" className="btn btn-primary btn-sm" onClick={() => void handleSubmitActivity(actId)}>Submit</button>
                                                            </div>
                                                        ) : null}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : null}
                                </div>

                                {/* Q&A + Chat */}
                                <div className="stack-md">
                                    <div className="card-elevated stack-sm">
                                        <strong><MessageSquare size={14} style={{ verticalAlign: "middle", marginRight: "4px" }} /> Class Chat</strong>
                                        <div className="stack-sm" style={{ maxHeight: "200px", overflowY: "auto" }}>
                                            {messages.length === 0 ? <span className="card-subtitle">No chat messages yet.</span> : messages.map((m) => (
                                                <div key={m.messageId || m.id} style={{ fontSize: "0.83rem" }}>
                                                    <strong>{m.senderName || "Participant"}:</strong> {m.messageText}
                                                </div>
                                            ))}
                                        </div>
                                        <form onSubmit={handleSendChat} className="row-wrap" style={{ gap: "6px" }}>
                                            <input type="text" className="input" style={{ flex: 1 }} placeholder="Message class..." value={chatInput} onChange={(e) => setChatInput(e.target.value)} />
                                            <button type="submit" className="btn btn-secondary btn-sm" aria-label="Send chat message"><Send size={14} aria-hidden="true" /></button>
                                        </form>
                                    </div>

                                    <div className="card-elevated stack-sm">
                                        <strong>Questions &amp; Answers</strong>
                                        <form onSubmit={handleAskQuestion} className="row-wrap" style={{ gap: "6px" }}>
                                            <input type="text" className="input" style={{ flex: 1 }} placeholder="Ask the teacher..." value={questionInput} onChange={(e) => setQuestionInput(e.target.value)} />
                                            <button type="submit" className="btn btn-primary btn-sm">Ask</button>
                                        </form>
                                        <div className="stack-sm" style={{ maxHeight: "180px", overflowY: "auto" }}>
                                            {questions.map((q) => (
                                                <div key={q.questionId || q.id} style={{ fontSize: "0.82rem", padding: "5px 0", borderBottom: "1px solid var(--border-subtle)" }}>
                                                    <strong>{q.questionText}</strong>
                                                    {q.answerText ? <div style={{ color: "var(--status-success-text)" }}>Answer: {q.answerText}</div> : null}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Student Bottom Controls */}
                            <div className="row-wrap" style={{ background: "#14213D", borderRadius: "var(--radius-md)", padding: "10px 16px", gap: "8px", justifyContent: "space-between" }}>
                                <div className="row-wrap" style={{ gap: "8px" }}>
                                    <button type="button" className={`btn btn-sm ${rtc.isMicMuted ? "btn-secondary" : "btn-accent"}`} onClick={() => void rtc.toggleMic()}>
                                        {rtc.isMicMuted ? <><MicOff size={15} /> Unmute</> : <><Mic size={15} /> Mute</>}
                                    </button>
                                    <button type="button" className={`btn btn-sm ${rtc.isCameraOff ? "btn-secondary" : "btn-accent"}`} onClick={() => void rtc.toggleCamera()}>
                                        {rtc.isCameraOff ? <><VideoOff size={15} /> Camera On</> : <><Video size={15} /> Camera Off</>}
                                    </button>
                                    <button type="button" className={`btn btn-sm ${handRaised ? "btn-accent" : "btn-secondary"}`} onClick={() => void handleToggleHand()}>
                                        <Hand size={15} /> {handRaised ? "Lower Hand" : "Raise Hand"}
                                    </button>
                                </div>
                                <button type="button" className="btn btn-sm" style={{ background: "#B91C1C", color: "#fff" }} onClick={() => void handleLeave()}>
                                    <LogOut size={15} /> Leave Class
                                </button>
                            </div>
                        </>
                    )}
                </section>
            ) : null}

            {/* Tabs + Sessions / Recordings List */}
            <section className="card stack-md">
                <div className="row-between" style={{ flexWrap: "wrap", gap: "10px" }}>
                    <div className="row-wrap" style={{ gap: "6px" }}>
                        <button type="button" className={`btn btn-sm ${viewTab === "upcoming" ? "btn-primary" : "btn-secondary"}`} onClick={() => setViewTab("upcoming")}>Live & Upcoming</button>
                        <button type="button" className={`btn btn-sm ${viewTab === "past" ? "btn-primary" : "btn-secondary"}`} onClick={() => setViewTab("past")}>Past Classes</button>
                        <button type="button" className={`btn btn-sm ${viewTab === "recordings" ? "btn-primary" : "btn-secondary"}`} onClick={() => setViewTab("recordings")}>
                            <PlayCircle size={14} /> Recordings ({recordings.length})
                        </button>
                    </div>
                    {viewTab !== "recordings" ? (
                        <div className="student-filter-pills" role="tablist" aria-label="Live session status filter">
                            {(["ALL", "LIVE", "WAITING", "CREATED", "COMPLETED", "CANCELLED"] as const).map((st) => (
                                <button key={st} type="button" role="tab" aria-selected={statusFilter === st} className={`btn btn-sm ${statusFilter === st ? "btn-primary" : "btn-secondary"}`} onClick={() => { setStatusFilter(st); setPage(1); }}>
                                    {st}
                                </button>
                            ))}
                        </div>
                    ) : null}
                </div>

                {viewTab === "recordings" ? (
                    recordings.length === 0 ? (
                        <EmptyState icon={<PlayCircle size={20} />} title="No published recordings yet" description="Recordings published by your section teachers will appear here." />
                    ) : (
                        <div className="grid-2">
                            {recordings.map((r) => (
                                <article key={r.id} className="card-elevated stack-xs" style={{ padding: "14px" }}>
                                    <span className="badge badge-navy">{r.subjectName}</span>
                                    <strong>{r.title}</strong>
                                    <span className="card-subtitle">{r.sessionTitle} · {r.teacherName}</span>
                                    {r.externalUrl ? (
                                        <a href={r.externalUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm" style={{ width: "fit-content" }}>Watch Recording</a>
                                    ) : <span className="card-subtitle">Processing complete</span>}
                                </article>
                            ))}
                        </div>
                    )
                ) : loading ? (
                    <LoadingSkeleton rows={4} height={24} />
                ) : visibleSessions.length === 0 ? (
                    <EmptyState icon={<Radio size={20} />} title="No live classroom sessions" description="Sessions created by your teachers for your enrolled section will appear here." />
                ) : (
                    <>
                        <div className="grid-2">
                            {visibleSessions.map((sess) => {
                                const joinable = ["CREATED", "WAITING", "LIVE", "RECONNECTING"].includes(sess.sessionStatus);
                                return (
                                    <article key={sess.sessionId} className="card-elevated stack-sm" style={{ padding: "16px" }}>
                                        <div className="row-between">
                                            <span className="badge badge-navy">{sess.subjectName || "Subject"}</span>
                                            <StatusBadge status={sess.sessionStatus} />
                                        </div>
                                        <strong style={{ fontSize: "1.02rem" }}>{sess.sessionTitle}</strong>
                                        <span className="card-subtitle">
                                            {sess.className} · Section {sess.sectionName}
                                            {sess.teacherName ? ` · ${sess.teacherName}` : ""}
                                        </span>
                                        {sess.scheduledStartAt ? (
                                            <span className="card-subtitle">Scheduled {formatDate(sess.scheduledStartAt)} {formatTime(sess.scheduledStartAt)}</span>
                                        ) : null}
                                        {sess.meetingInstructions ? <span className="card-subtitle" style={{ fontStyle: "italic" }}>{sess.meetingInstructions}</span> : null}
                                        <div className="row-between" style={{ marginTop: "8px", paddingTop: "8px", borderTop: "1px solid var(--border-subtle)" }}>
                                            {joinable ? (
                                                <button type="button" className="btn btn-accent btn-sm" onClick={() => void handleJoin(sess.sessionId)}>
                                                    <Radio size={14} aria-hidden="true" /> Join Session
                                                </button>
                                            ) : <span className="card-subtitle">Session {sess.sessionStatus.toLowerCase()}</span>}
                                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleViewSummary(sess.sessionId)}>
                                                <Users size={14} aria-hidden="true" /> Summary
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                        {pagination ? (
                            <PaginationControls page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} onPageChange={setPage} />
                        ) : null}
                    </>
                )}
            </section>

            {/* Session Summary Modal */}
            <ModalDialog open={Boolean(summaryModal)} title={summaryModal ? `Session Summary — ${summaryModal.session.sessionTitle}` : "Session Summary"} onClose={() => setSummaryModal(null)}>
                {summaryModal ? (
                    <div className="stack-md">
                        <div className="kpi-grid">
                            <div className="card-elevated">
                                <span className="card-subtitle">Students Joined</span>
                                <div className="kpi-value" style={{ fontSize: "1.35rem" }}>{summaryModal.participantCount}</div>
                            </div>
                            <div className="card-elevated">
                                <span className="card-subtitle">Activities</span>
                                <div className="kpi-value" style={{ fontSize: "1.35rem" }}>{summaryModal.activityCount}</div>
                            </div>
                            <div className="card-elevated">
                                <span className="card-subtitle">Questions</span>
                                <div className="kpi-value" style={{ fontSize: "1.35rem" }}>{summaryModal.questionCount}</div>
                            </div>
                        </div>
                    </div>
                ) : null}
            </ModalDialog>
        </div>
    );
}
