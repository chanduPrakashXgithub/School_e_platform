import { useCallback, useEffect, useState } from "react";
import { LogOut, MessageSquare, Radio, RefreshCw, Send, Users } from "lucide-react";
import { resolveWsUrl } from "../../../shared/api/client";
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
import { usePreferences } from "../../preferences/preferencesContextDef";
import {
    studentLiveClassesApi,
    type StudentLiveActivityRow,
    type StudentLiveChatRow,
    type StudentLiveQuestionRow
} from "../api/student-live-classes.api";
import { formatErrorMessage } from "../utils/student-helpers";

export function StudentLiveClassroomPage() {
    const { formatDate, formatTime } = usePreferences();

    const [statusFilter, setStatusFilter] = useState<"ALL" | "LIVE" | "WAITING" | "CREATED" | "COMPLETED" | "CANCELLED">("ALL");
    const [page, setPage] = useState(1);
    const [sessions, setSessions] = useState<StudentLiveSessionItem[]>([]);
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
    const [questionInput, setQuestionInput] = useState("");
    const [chatInput, setChatInput] = useState("");
    const [activityAnswers, setActivityAnswers] = useState<Record<string, string>>({});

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
            const res = await studentLiveClassesApi.listSessions({ status: statusFilter, page, limit: 12 });
            setSessions(res.sessions ?? []);
            setPagination(res.pagination ?? null);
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
            const [snap, acts, qs, msgs] = await Promise.all([
                studentLiveClassesApi.getSnapshot(sessionId),
                studentLiveClassesApi.listActivities(sessionId),
                studentLiveClassesApi.listQuestions(sessionId),
                studentLiveClassesApi.listMessages(sessionId, 50)
            ]);
            setSnapshot(snap);
            setActivities(acts.activities ?? []);
            setQuestions(qs.questions ?? []);
            setMessages(msgs.messages ?? []);
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to sync live classroom snapshot."));
        }
    }, []);

    // WebSocket sync when inside an active session
    useEffect(() => {
        if (!activeSessionId || typeof WebSocket === "undefined") return;
        let ws: WebSocket | null = null;
        try {
            ws = new WebSocket(resolveWsUrl("/ws/live-classroom", { sessionId: activeSessionId }));
            ws.onmessage = () => {
                void loadRoomState(activeSessionId);
            };
        } catch {
            // Manual / reconnect fallback stays available
        }
        return () => {
            if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
                ws.close();
            }
        };
    }, [activeSessionId, loadRoomState]);

    const handleJoin = async (sessionId: string) => {
        setError(null);
        setNotice(null);
        try {
            const joined = await studentLiveClassesApi.joinSession(sessionId);
            setActiveSessionId(sessionId);
            setParticipantStatus(joined.participantStatus);
            if (joined.participantStatus === "WAITING") {
                setNotice("You are in the waiting room. Live presentation and activities will sync as soon as your teacher admits you.");
            } else {
                await loadRoomState(sessionId);
            }
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to join this live session."));
        }
    };

    const handleReconnect = async () => {
        if (!activeSessionId) return;
        setError(null);
        try {
            const snap = await studentLiveClassesApi.reconnectSession(activeSessionId);
            setSnapshot(snap);
            await loadRoomState(activeSessionId);
            setNotice("Session snapshot synchronized.");
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to reconnect to session."));
        }
    };

    const handleLeave = async () => {
        if (!activeSessionId) return;
        try {
            await studentLiveClassesApi.leaveSession(activeSessionId);
            setActiveSessionId(null);
            setSnapshot(null);
            setNotice("Left the classroom session.");
            void loadSessions();
        } catch (err) {
            setError(formatErrorMessage(err, "Failed to leave session cleanly."));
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
            await studentLiveClassesApi.submitActivityResponse(activeSessionId, activityId, { answer: answerText });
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

    return (
        <div className="stack-lg">
            {error ? <ErrorBanner message={error.message} code={error.code} onRetry={() => void loadSessions()} /> : null}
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
                <section className="card stack-md" aria-live="polite">
                    <div className="row-between" style={{ flexWrap: "wrap" }}>
                        <div>
                            <div className="row-wrap" style={{ gap: "8px" }}>
                                <span className="badge badge-coral">Active Classroom #{activeSessionId}</span>
                                <StatusBadge status={participantStatus} />
                                {snapshot?.session?.sessionStatus ? <StatusBadge status={snapshot.session.sessionStatus} /> : null}
                            </div>
                            <h2 className="card-title" style={{ marginTop: "6px" }}>
                                {snapshot?.session?.sessionTitle || "Live Session"}
                            </h2>
                        </div>

                        <div className="row-wrap">
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleReconnect()}>
                                <RefreshCw size={14} aria-hidden="true" /> Sync Snapshot
                            </button>
                            <button type="button" className="btn btn-accent btn-sm" onClick={() => void handleLeave()}>
                                <LogOut size={14} aria-hidden="true" /> Leave Session
                            </button>
                        </div>
                    </div>

                    {participantStatus === "WAITING" ? (
                        <UnavailableNotice
                            label="Waiting Room"
                            reason="Waiting for teacher admission. Click Sync Snapshot after your teacher opens the room."
                            onRetry={() => void handleReconnect()}
                        />
                    ) : (
                        <div className="dashboard-main-grid">
                            <div className="stack-md">
                                {/* Synchronized Slide Pointer / Presentation View */}
                                <div className="card-elevated stack-sm">
                                    <strong>Live Lesson Pointer</strong>
                                    <p className="card-subtitle" style={{ margin: 0 }}>
                                        Current Slide / Stage:{" "}
                                        {snapshot?.presentationState?.currentSlideId
                                            ? `Slide ${snapshot.presentationState.currentSlideId}`
                                            : snapshot?.presentationState?.currentStageId
                                                ? `Stage ${snapshot.presentationState.currentStageId}`
                                                : "Waiting for presenter navigation"}
                                    </p>
                                </div>

                                {/* Live Activities & Polls */}
                                <div className="card-elevated stack-sm">
                                    <strong>Classroom Activities &amp; Polls</strong>
                                    {activities.length === 0 ? (
                                        <p className="card-subtitle" style={{ margin: 0 }}>No polls or live activities opened yet.</p>
                                    ) : (
                                        activities.map((act) => {
                                            const actId = act.activityId || act.id || "";
                                            const actStatus = act.activityStatus || act.status || "OPEN";
                                            return (
                                                <div key={actId} className="card stack-sm" style={{ padding: "12px" }}>
                                                    <div className="row-between">
                                                        <strong>{act.activityConfig?.prompt || act.activityType}</strong>
                                                        <StatusBadge status={actStatus} />
                                                    </div>
                                                    {actStatus !== "CLOSED" ? (
                                                        <div className="row-wrap">
                                                            {Array.isArray(act.activityConfig?.options) && act.activityConfig.options.length > 0 ? (
                                                                act.activityConfig.options.map((opt) => (
                                                                    <button
                                                                        key={opt}
                                                                        type="button"
                                                                        className={`btn btn-sm ${activityAnswers[actId] === opt ? "btn-primary" : "btn-secondary"}`}
                                                                        onClick={() => setActivityAnswers((p) => ({ ...p, [actId]: opt }))}
                                                                    >
                                                                        {opt}
                                                                    </button>
                                                                ))
                                                            ) : (
                                                                <input
                                                                    type="text"
                                                                    className="input"
                                                                    placeholder="Enter your response..."
                                                                    value={activityAnswers[actId] || ""}
                                                                    onChange={(e) => setActivityAnswers((p) => ({ ...p, [actId]: e.target.value }))}
                                                                />
                                                            )}
                                                            <button
                                                                type="button"
                                                                className="btn btn-primary btn-sm"
                                                                onClick={() => void handleSubmitActivity(actId)}
                                                            >
                                                                Submit Response
                                                            </button>
                                                        </div>
                                                    ) : null}
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>

                            {/* Q&A + Chat */}
                            <div className="stack-md">
                                <div className="card-elevated stack-sm">
                                    <strong>Questions &amp; Answers</strong>
                                    <form onSubmit={handleAskQuestion} className="row-wrap">
                                        <input
                                            type="text"
                                            className="input"
                                            style={{ flex: 1 }}
                                            placeholder="Ask the teacher a question..."
                                            value={questionInput}
                                            onChange={(e) => setQuestionInput(e.target.value)}
                                        />
                                        <button type="submit" className="btn btn-primary btn-sm">Ask</button>
                                    </form>
                                    <div className="stack-sm" style={{ maxHeight: "180px", overflowY: "auto" }}>
                                        {questions.map((q) => (
                                            <div key={q.questionId || q.id} style={{ fontSize: "0.84rem", padding: "6px 0", borderBottom: "1px solid var(--border-subtle)" }}>
                                                <strong>{q.questionText}</strong>
                                                {q.answerText ? (
                                                    <div style={{ color: "var(--status-success-text)", marginTop: "2px" }}>
                                                        Answer: {q.answerText}
                                                    </div>
                                                ) : null}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="card-elevated stack-sm">
                                    <strong><MessageSquare size={14} style={{ verticalAlign: "middle", marginRight: "4px" }} /> Class Chat</strong>
                                    <div className="stack-sm" style={{ maxHeight: "180px", overflowY: "auto" }}>
                                        {messages.length === 0 ? (
                                            <span className="card-subtitle">No chat messages yet.</span>
                                        ) : (
                                            messages.map((m) => (
                                                <div key={m.messageId || m.id} style={{ fontSize: "0.84rem" }}>
                                                    <strong>{m.senderName || "Participant"}:</strong> {m.messageText}
                                                </div>
                                            ))
                                        )}
                                    </div>
                                    <form onSubmit={handleSendChat} className="row-wrap">
                                        <input
                                            type="text"
                                            className="input"
                                            style={{ flex: 1 }}
                                            placeholder="Message class..."
                                            value={chatInput}
                                            onChange={(e) => setChatInput(e.target.value)}
                                        />
                                        <button type="submit" className="btn btn-secondary btn-sm" aria-label="Send chat message">
                                            <Send size={14} aria-hidden="true" />
                                        </button>
                                    </form>
                                </div>
                            </div>
                        </div>
                    )}
                </section>
            ) : null}

            {/* Sessions List */}
            <section className="card stack-md">
                <div className="row-between" style={{ flexWrap: "wrap" }}>
                    <div>
                        <h2 className="card-title">Eligible Live Sessions</h2>
                        <p className="card-subtitle">Sessions scheduled for your enrolled active section</p>
                    </div>
                    <div className="student-filter-pills" role="tablist" aria-label="Live session status filter">
                        {(["ALL", "LIVE", "WAITING", "CREATED", "COMPLETED", "CANCELLED"] as const).map((st) => (
                            <button
                                key={st}
                                type="button"
                                role="tab"
                                aria-selected={statusFilter === st}
                                className={`btn btn-sm ${statusFilter === st ? "btn-primary" : "btn-secondary"}`}
                                onClick={() => {
                                    setStatusFilter(st);
                                    setPage(1);
                                }}
                            >
                                {st}
                            </button>
                        ))}
                    </div>
                </div>

                {loading ? (
                    <LoadingSkeleton rows={4} height={24} />
                ) : sessions.length === 0 ? (
                    <EmptyState
                        icon={<Radio size={20} />}
                        title="No live classroom sessions"
                        description="Sessions created by your teachers for your enrolled section will appear here."
                    />
                ) : (
                    <>
                        <div className="grid-2">
                            {sessions.map((sess) => {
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
                                            <span className="card-subtitle">
                                                Scheduled {formatDate(sess.scheduledStartAt)} {formatTime(sess.scheduledStartAt)}
                                            </span>
                                        ) : null}
                                        <div className="row-between" style={{ marginTop: "8px", paddingTop: "8px", borderTop: "1px solid var(--border-subtle)" }}>
                                            {joinable ? (
                                                <button
                                                    type="button"
                                                    className="btn btn-accent btn-sm"
                                                    onClick={() => void handleJoin(sess.sessionId)}
                                                >
                                                    <Radio size={14} aria-hidden="true" /> Join Session
                                                </button>
                                            ) : (
                                                <span className="card-subtitle">Session {sess.sessionStatus.toLowerCase()}</span>
                                            )}
                                            <button
                                                type="button"
                                                className="btn btn-secondary btn-sm"
                                                onClick={() => void handleViewSummary(sess.sessionId)}
                                            >
                                                <Users size={14} aria-hidden="true" /> Summary
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                        {pagination ? (
                            <PaginationControls
                                page={pagination.page}
                                totalPages={pagination.totalPages}
                                total={pagination.total}
                                onPageChange={setPage}
                            />
                        ) : null}
                    </>
                )}
            </section>

            {/* Session Summary Modal */}
            <ModalDialog
                open={Boolean(summaryModal)}
                title={summaryModal ? `Session Summary — ${summaryModal.session.sessionTitle}` : "Session Summary"}
                onClose={() => setSummaryModal(null)}
            >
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
                        <UnavailableNotice
                            label="Official Attendance"
                            reason="Live classroom participation does not compute official school attendance."
                        />
                    </div>
                ) : null}
            </ModalDialog>
        </div>
    );
}
