import React, { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { MessageSquare, Play, Plus, Radio, Square, UserCheck, Users } from "lucide-react";
import { apiRequest, resolveWsUrl } from "../../shared/api/client";
import { usePreferences } from "../preferences/preferencesContextDef";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    ModalDialog,
    PaginationControls,
    StatusBadge
} from "../../shared/components/StateViews";
import type { LiveClassroomSession, LiveClassroomSnapshot, PaginationMeta, StudioContextData } from "../../shared/types/api";

interface ParticipantRow {
    participantId?: string;
    id?: string;
    userId: string;
    name?: string;
    userName?: string;
    participantStatus: string;
    connectionStatus?: string;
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
    messageText: string;
    messageType: string;
}

interface ActivityRow {
    activityId?: string;
    id?: string;
    activityType: string;
    activityStatus?: string;
    status?: string;
    activityConfig?: { prompt?: string };
}

export function LiveClassroomPage() {
    const location = useLocation();
    const { formatDate, formatTime } = usePreferences();

    const [sessions, setSessions] = useState<LiveClassroomSession[]>([]);
    const [pagination, setPagination] = useState<PaginationMeta | null>(null);
    const [page, setPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const [createOpen, setCreateOpen] = useState(() => location.pathname.endsWith("/classroom/start"));
    const [studioCtx, setStudioCtx] = useState<StudioContextData | null>(null);
    const [launchLessons, setLaunchLessons] = useState<Array<{ lessonId: string; title: string; currentPublishedVersionId: string | null }>>([]);
    const [newTitle, setNewTitle] = useState("");
    const [newSectionId, setNewSectionId] = useState("");
    const [newSubjectId, setNewSubjectId] = useState("");
    const [newLessonPair, setNewLessonPair] = useState("");
    const [waitingRoomEnabled, setWaitingRoomEnabled] = useState(false);

    const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
    const [snapshot, setSnapshot] = useState<LiveClassroomSnapshot | null>(null);
    const [participants, setParticipants] = useState<ParticipantRow[]>([]);
    const [questions, setQuestions] = useState<QuestionRow[]>([]);
    const [messages, setMessages] = useState<ChatRow[]>([]);
    const [activities, setActivities] = useState<ActivityRow[]>([]);
    const [chatText, setChatText] = useState("");
    const [pollPrompt, setPollPrompt] = useState("");

    const loadSessions = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await apiRequest<{ sessions: LiveClassroomSession[]; pagination: PaginationMeta }>("/api/v1/teacher/live-classroom/sessions", {
                query: { status: statusFilter, page, limit: 15 }
            });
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
            const [opts, ctx] = await Promise.all([
                apiRequest<{ publishedLessons: typeof launchLessons }>("/api/v1/teacher/live-classroom/launch-options"),
                apiRequest<StudioContextData>("/api/v1/teacher/teaching-context")
            ]);
            setLaunchLessons(opts.publishedLessons ?? []);
            setStudioCtx(ctx);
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
            const [snap, parts, qList, mList, aList] = await Promise.all([
                apiRequest<LiveClassroomSnapshot>(`/api/v1/live-classroom/sessions/${sessionId}/snapshot`),
                apiRequest<ParticipantRow[] | { items?: ParticipantRow[] }>(`/api/v1/live-classroom/sessions/${sessionId}/participants`).catch(() => []),
                apiRequest<QuestionRow[] | { items?: QuestionRow[] }>(`/api/v1/live-classroom/sessions/${sessionId}/questions`).catch(() => []),
                apiRequest<{ messages?: ChatRow[]; items?: ChatRow[] }>(`/api/v1/live-classroom/sessions/${sessionId}/messages`).catch(() => ({ messages: [] as ChatRow[], items: [] as ChatRow[] })),
                apiRequest<ActivityRow[] | { items?: ActivityRow[] }>(`/api/v1/live-classroom/sessions/${sessionId}/activities`).catch(() => [])
            ]);
            setSnapshot(snap);
            setParticipants(Array.isArray(parts) ? parts : parts.items ?? []);
            setQuestions(Array.isArray(qList) ? qList : qList.items ?? []);
            setMessages(mList.messages ?? mList.items ?? []);
            setActivities(Array.isArray(aList) ? aList : aList.items ?? []);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to load live session console");
        }
    }, []);

    useEffect(() => {
        if (!activeSessionId) return;
        void loadConsoleData(activeSessionId);

        if (typeof WebSocket === "undefined") return;
        let ws: WebSocket | null = null;
        try {
            ws = new WebSocket(resolveWsUrl("/ws/live-classroom", { sessionId: activeSessionId }));
            ws.onmessage = () => {
                void loadConsoleData(activeSessionId);
            };
        } catch {
            // Manual & action refreshes handle updates cleanly
        }
        return () => {
            if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
                ws.close();
            }
        };
    }, [activeSessionId, loadConsoleData]);

    const handleCreateSession = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        const [lessonId, lessonVersionId] = newLessonPair ? newLessonPair.split(":") : [null, null];
        try {
            const created = await apiRequest<{ session?: LiveClassroomSession; sessionId?: string }>("/api/v1/teacher/live-classroom/sessions", {
                method: "POST",
                body: {
                    sectionId: newSectionId,
                    subjectId: newSubjectId,
                    lessonId: lessonId || null,
                    lessonVersionId: lessonVersionId || null,
                    sessionTitle: newTitle.trim(),
                    waitingRoomEnabled
                }
            });
            setCreateOpen(false);
            setNewTitle("");
            const id = created.session?.sessionId || created.sessionId;
            setNotice("Live Classroom session created.");
            await loadSessions();
            if (id) setActiveSessionId(id);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create live classroom session");
        }
    };

    const runLifecycleAction = async (sessionId: string, action: "open" | "start" | "end" | "cancel", revision?: number) => {
        setError(null);
        try {
            await apiRequest(`/api/v1/live-classroom/sessions/${sessionId}/${action}`, {
                method: "POST",
                body: revision !== undefined ? { expectedRevision: revision } : {}
            });
            setNotice(`Session transition '${action}' executed.`);
            await loadSessions();
            if (activeSessionId === sessionId) await loadConsoleData(sessionId);
        } catch (err) {
            setError(err instanceof Error ? err.message : `Failed to ${action} session`);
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
                    activityConfig: {
                        prompt: pollPrompt.trim(),
                        options: ["Understood", "Need an example", "Revisit step"],
                        showResultsToStudents: true
                    }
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

    return (
        <div className="stack-lg">
            {error ? <ErrorBanner message={error} /> : null}
            {notice ? (
                <div role="status" className="card" style={{ backgroundColor: "var(--status-success-bg)", borderColor: "var(--status-success-border)", color: "var(--status-success-text)", padding: "12px 16px" }}>
                    {notice}
                </div>
            ) : null}

            <section className="card">
                <div className="row-between" style={{ flexWrap: "wrap", gap: "10px" }}>
                    <select aria-label="Filter sessions by status" className="select" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} style={{ width: "auto" }}>
                        <option value="ALL">All Session States</option>
                        <option value="CREATED">Created</option>
                        <option value="WAITING">Waiting Lobby</option>
                        <option value="LIVE">Live Now</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="CANCELLED">Cancelled</option>
                    </select>

                    <button type="button" className="btn btn-accent" onClick={() => setCreateOpen(true)}>
                        <Plus size={16} /> Start Live Session
                    </button>
                </div>
            </section>

            <div className="dashboard-main-grid" style={{ gridTemplateColumns: "minmax(280px, 1fr) minmax(0, 1.85fr)" }}>
                <section className="card">
                    <div className="card-header">
                        <h2 className="card-title">Classroom Sessions</h2>
                    </div>
                    {loading ? (
                        <LoadingSkeleton rows={4} />
                    ) : sessions.length === 0 ? (
                        <EmptyState
                            icon={<Radio size={18} />}
                            title="No classroom sessions yet"
                            description="Launch a live session connected to one of your assigned sections and an optional published Studio lesson."
                        />
                    ) : (
                        <div className="stack-sm">
                            {sessions.map((s) => (
                                <button
                                    key={s.sessionId}
                                    type="button"
                                    onClick={() => setActiveSessionId(s.sessionId)}
                                    style={{
                                        textAlign: "left",
                                        padding: "12px",
                                        borderRadius: "var(--radius-sm)",
                                        border: activeSessionId === s.sessionId ? "2px solid var(--brand-navy)" : "1px solid var(--border-subtle)",
                                        backgroundColor: activeSessionId === s.sessionId ? "var(--brand-surface-elevated)" : "var(--brand-cream-soft)"
                                    }}
                                >
                                    <div className="row-between">
                                        <strong style={{ fontSize: "0.92rem" }}>{s.sessionTitle}</strong>
                                        <StatusBadge status={s.sessionStatus} />
                                    </div>
                                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "3px" }}>
                                        {s.subjectName || "Subject"} · {s.className || ""} {s.sectionName || ""}
                                    </div>
                                    {s.actualStartedAt ? (
                                        <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                                            Started {formatDate(s.actualStartedAt)} {formatTime(s.actualStartedAt)}
                                        </div>
                                    ) : null}
                                </button>
                            ))}
                            {pagination ? (
                                <PaginationControls page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} onPageChange={setPage} />
                            ) : null}
                        </div>
                    )}
                </section>

                <section className="card">
                    {!snapshot ? (
                        <EmptyState title="Select a live session" description="Pick a session on the left to manage waiting-room admission, polls, Q&A, and classroom chat." />
                    ) : (
                        <div className="stack-md">
                            <div className="row-between" style={{ flexWrap: "wrap", gap: "10px" }}>
                                <div>
                                    <div className="row-wrap" style={{ gap: "6px" }}>
                                        <StatusBadge status={snapshot.session.sessionStatus} />
                                        <span className="badge badge-neutral">Rev {snapshot.session.controlRevision}</span>
                                    </div>
                                    <h2 className="card-title" style={{ marginTop: "6px" }}>{snapshot.session.sessionTitle}</h2>
                                </div>

                                <div className="row-wrap" style={{ gap: "6px" }}>
                                    {snapshot.session.sessionStatus === "CREATED" ? (
                                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void runLifecycleAction(snapshot.session.sessionId, "open", snapshot.session.controlRevision)}>
                                            Open Waiting Lobby
                                        </button>
                                    ) : null}
                                    {(snapshot.session.sessionStatus === "CREATED" || snapshot.session.sessionStatus === "WAITING") ? (
                                        <button type="button" className="btn btn-accent btn-sm" onClick={() => void runLifecycleAction(snapshot.session.sessionId, "start", snapshot.session.controlRevision)}>
                                            <Play size={13} /> Go Live
                                        </button>
                                    ) : null}
                                    {(snapshot.session.sessionStatus === "LIVE" || snapshot.session.sessionStatus === "RECONNECTING") ? (
                                        <button type="button" className="btn btn-primary btn-sm" onClick={() => void runLifecycleAction(snapshot.session.sessionId, "end", snapshot.session.controlRevision)}>
                                            <Square size={13} /> End Session
                                        </button>
                                    ) : null}
                                </div>
                            </div>

                            <div className="grid-2">
                                <div className="card-elevated stack-sm">
                                    <strong><Users size={15} /> Participants ({participants.length})</strong>
                                    {participants.length === 0 ? (
                                        <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>No students joined yet.</span>
                                    ) : (
                                        participants.map((p) => {
                                            const pid = p.participantId || p.id || p.userId;
                                            return (
                                                <div key={pid} className="row-between" style={{ fontSize: "0.84rem" }}>
                                                    <span>{p.userName || p.name || `User #${p.userId}`}</span>
                                                    <div className="row-wrap" style={{ gap: "4px" }}>
                                                        <StatusBadge status={p.participantStatus} />
                                                        {p.participantStatus === "WAITING" ? (
                                                            <button
                                                                type="button"
                                                                className="btn btn-primary btn-sm"
                                                                onClick={async () => {
                                                                    await apiRequest(`/api/v1/live-classroom/sessions/${snapshot.session.sessionId}/participants/${pid}/admit`, { method: "POST", body: {} });
                                                                    await loadConsoleData(snapshot.session.sessionId);
                                                                }}
                                                            >
                                                                <UserCheck size={12} /> Admit
                                                            </button>
                                                        ) : null}
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>

                                <div className="card-elevated stack-sm">
                                    <strong>Live Quick Poll</strong>
                                    <form onSubmit={handleLaunchPoll} className="row-wrap">
                                        <input className="input" style={{ flex: 1 }} placeholder="Ask the class a check-in question..." value={pollPrompt} onChange={(e) => setPollPrompt(e.target.value)} />
                                        <button type="submit" className="btn btn-secondary btn-sm">Launch</button>
                                    </form>
                                    {activities.map((a) => {
                                        const aid = a.activityId || a.id || "";
                                        const st = a.activityStatus || a.status || "ACTIVE";
                                        return (
                                            <div key={aid} className="row-between" style={{ fontSize: "0.82rem" }}>
                                                <span>{a.activityConfig?.prompt || a.activityType}</span>
                                                <div className="row-wrap" style={{ gap: "4px" }}>
                                                    <StatusBadge status={st} />
                                                    {st === "ACTIVE" ? (
                                                        <button
                                                            type="button"
                                                            className="btn btn-ghost btn-sm"
                                                            onClick={async () => {
                                                                await apiRequest(`/api/v1/live-classroom/sessions/${snapshot.session.sessionId}/activities/${aid}/close`, { method: "POST", body: {} });
                                                                await loadConsoleData(snapshot.session.sessionId);
                                                            }}
                                                        >
                                                            Close
                                                        </button>
                                                    ) : null}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="grid-2">
                                <div className="card-elevated stack-sm">
                                    <strong>Student Questions ({questions.length})</strong>
                                    {questions.length === 0 ? (
                                        <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>No Q&A questions yet.</span>
                                    ) : (
                                        questions.map((q) => {
                                            const qid = q.questionId || q.id || "";
                                            const qStatus = q.questionStatus || q.status || "SUBMITTED";
                                            return (
                                                <div key={qid} style={{ padding: "8px", backgroundColor: "var(--brand-cream-soft)", borderRadius: "var(--radius-xs)", fontSize: "0.84rem" }}>
                                                    <div className="row-between">
                                                        <strong>{q.studentName || "Student"}</strong>
                                                        <StatusBadge status={qStatus} />
                                                    </div>
                                                    <div>{q.questionText}</div>
                                                    {qStatus === "SUBMITTED" || qStatus === "REVIEWED" ? (
                                                        <button
                                                            type="button"
                                                            className="btn btn-secondary btn-sm"
                                                            style={{ marginTop: "6px" }}
                                                            onClick={async () => {
                                                                await apiRequest(`/api/v1/live-classroom/sessions/${snapshot.session.sessionId}/questions/${qid}/resolve`, { method: "POST", body: { answerText: "Addressed live" } });
                                                                await loadConsoleData(snapshot.session.sessionId);
                                                            }}
                                                        >
                                                            Mark Resolved
                                                        </button>
                                                    ) : null}
                                                </div>
                                            );
                                        })
                                    )}
                                </div>

                                <div className="card-elevated stack-sm">
                                    <strong><MessageSquare size={14} /> Session Chat</strong>
                                    <div className="stack-sm" style={{ maxHeight: "160px", overflowY: "auto" }}>
                                        {messages.map((m) => (
                                            <div key={m.messageId || m.id} style={{ fontSize: "0.84rem" }}>
                                                <strong>{m.senderName || "Participant"}:</strong> {m.messageText}
                                            </div>
                                        ))}
                                    </div>
                                    <form onSubmit={handleSendChat} className="row-wrap">
                                        <input className="input" style={{ flex: 1 }} placeholder="Send class message..." value={chatText} onChange={(e) => setChatText(e.target.value)} />
                                        <button type="submit" className="btn btn-primary btn-sm">Send</button>
                                    </form>
                                </div>
                            </div>
                        </div>
                    )}
                </section>
            </div>

            <ModalDialog open={createOpen} title="Create Live Classroom Session" onClose={() => setCreateOpen(false)}>
                <form onSubmit={handleCreateSession} className="stack-md">
                    <label className="field">
                        <span className="field-label">Session Title</span>
                        <input className="input" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. Algebra Interactive Session" required />
                    </label>
                    <div className="grid-2">
                        <label className="field">
                            <span className="field-label">Section</span>
                            <select className="select" value={newSectionId} onChange={(e) => setNewSectionId(e.target.value)} required>
                                {(studioCtx?.sections ?? []).map((s) => (
                                    <option key={s.sectionId} value={s.sectionId}>{s.className} {s.sectionName}</option>
                                ))}
                            </select>
                        </label>
                        <label className="field">
                            <span className="field-label">Subject</span>
                            <select className="select" value={newSubjectId} onChange={(e) => setNewSubjectId(e.target.value)} required>
                                {(studioCtx?.subjects ?? []).map((s) => (
                                    <option key={s.subjectId} value={s.subjectId}>{s.subjectName}</option>
                                ))}
                            </select>
                        </label>
                    </div>
                    <label className="field">
                        <span className="field-label">Optional Published Lesson</span>
                        <select className="select" value={newLessonPair} onChange={(e) => setNewLessonPair(e.target.value)}>
                            <option value="">Freeform session (no lesson attached)</option>
                            {launchLessons.filter((l) => l.currentPublishedVersionId).map((l) => (
                                <option key={l.lessonId} value={`${l.lessonId}:${l.currentPublishedVersionId}`}>{l.title}</option>
                            ))}
                        </select>
                    </label>
                    <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.9rem" }}>
                        <input type="checkbox" checked={waitingRoomEnabled} onChange={(e) => setWaitingRoomEnabled(e.target.checked)} />
                        Enable waiting room admission
                    </label>
                    <div className="row-wrap" style={{ justifyContent: "flex-end" }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
                        <button type="submit" className="btn btn-primary">Create Session</button>
                    </div>
                </form>
            </ModalDialog>
        </div>
    );
}
