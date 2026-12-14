import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Bell, CheckCheck, Megaphone, MessageSquare, Send, ShieldAlert } from "lucide-react";
import { apiRequest, ApiClientError } from "../../shared/api/client";
import { usePreferences } from "../preferences/preferencesContextDef";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    ModalDialog,
    PaginationControls,
    StatusBadge
} from "../../shared/components/StateViews";
import type { AnnouncementItem, ConversationItem, NotificationItem, PaginationMeta, TimetableFilterMeta } from "../../shared/types/api";

export function CommunicationPage() {
    const { announcementId: routeAnnouncementId } = useParams();
    const { formatDate, formatTime } = usePreferences();

    const [tab, setTab] = useState<"notifications" | "messages" | "announcements">(
        routeAnnouncementId ? "announcements" : "notifications"
    );

    const [overview, setOverview] = useState<{
        unreadNotifications: number;
        unacknowledgedAnnouncements: number;
        activeConversations: number;
        unreadMessages: number;
    } | null>(null);

    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [notifPagination, setNotifPagination] = useState<PaginationMeta | null>(null);
    const [notifPage, setNotifPage] = useState(1);
    const [notifUnreadOnly, setNotifUnreadOnly] = useState(false);

    const [notifPrefs, setNotifPrefs] = useState<{
        channels: { IN_APP: boolean; EMAIL: boolean; PUSH: boolean };
        categories: Record<string, boolean>;
    } | null>(null);

    const [conversations, setConversations] = useState<ConversationItem[]>([]);
    const [activeConvId, setActiveConvId] = useState<string | null>(null);
    const [convMessages, setConvMessages] = useState<Array<{ messageId?: string; id?: string; senderName: string; body: string; createdAt: string }>>([]);
    const [replyBody, setReplyBody] = useState("");
    const [newThreadOpen, setNewThreadOpen] = useState(false);
    const [studentRecipients, setStudentRecipients] = useState<Array<{ userId: string; name: string; className: string; sectionName: string; sectionId: string }>>([]);
    const [guardianDirectory, setGuardianDirectory] = useState<Array<{ studentName: string; guardianName: string | null; guardianPhone: string | null; guardianEmail: string | null }>>([]);
    const [selectedRecipientId, setSelectedRecipientId] = useState("");
    const [initialMessageText, setInitialMessageText] = useState("");
    const [broadcastSectionId, setBroadcastSectionId] = useState("");
    const [broadcastBody, setBroadcastBody] = useState("");
    const [sectionsMeta, setSectionsMeta] = useState<TimetableFilterMeta["sections"]>([]);

    const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
    const [selectedAnnouncement, setSelectedAnnouncement] = useState<AnnouncementItem | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const loadOverview = useCallback(async () => {
        try {
            const ov = await apiRequest<typeof overview>("/api/v1/teacher/communication/overview");
            setOverview(ov);
        } catch {
            // Optional summary
        }
    }, []);

    const loadNotificationsTab = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [list, prefs] = await Promise.all([
                apiRequest<{ items: NotificationItem[]; pagination: PaginationMeta }>("/api/v1/teacher/notifications", {
                    query: { status: notifUnreadOnly ? "UNREAD" : "ALL", page: notifPage, limit: 12 }
                }),
                apiRequest<typeof notifPrefs>("/api/v1/teacher/notification-preferences")
            ]);
            setNotifications(list.items ?? []);
            setNotifPagination(list.pagination);
            setNotifPrefs(prefs);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load notifications");
        } finally {
            setLoading(false);
        }
    }, [notifUnreadOnly, notifPage]);

    const loadMessagesTab = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [convs, stRecips, gRecips, secMeta] = await Promise.all([
                apiRequest<{ items: ConversationItem[] }>("/api/v1/teacher/conversations", { query: { page: 1, limit: 30 } }),
                apiRequest<{ items: typeof studentRecipients }>("/api/v1/teacher/communication/recipients/students").catch(() => ({ items: [] })),
                apiRequest<{ items: typeof guardianDirectory }>("/api/v1/teacher/communication/recipients/guardians").catch(() => ({ items: [] })),
                apiRequest<TimetableFilterMeta>("/api/v1/teacher/timetable/filters").catch(() => ({ sections: [], subjects: [], eventTypes: [] }))
            ]);
            setConversations(convs.items ?? []);
            setStudentRecipients(stRecips.items ?? []);
            setGuardianDirectory(gRecips.items ?? []);
            setSectionsMeta(secMeta.sections ?? []);
            if (secMeta.sections.length > 0 && !broadcastSectionId) {
                setBroadcastSectionId(secMeta.sections[0].sectionId);
            }
            if ((stRecips.items ?? []).length > 0 && !selectedRecipientId) {
                setSelectedRecipientId(stRecips.items[0].userId);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load conversations");
        } finally {
            setLoading(false);
        }
    }, [broadcastSectionId, selectedRecipientId]);

    const loadAnnouncementsTab = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await apiRequest<{ items: AnnouncementItem[] }>("/api/v1/teacher/announcements");
            setAnnouncements(res.items ?? []);
            if (routeAnnouncementId) {
                const detail = await apiRequest<AnnouncementItem>(`/api/v1/teacher/announcements/${routeAnnouncementId}`).catch(() => null);
                if (detail) setSelectedAnnouncement(detail);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load announcements");
        } finally {
            setLoading(false);
        }
    }, [routeAnnouncementId]);

    useEffect(() => {
        void loadOverview();
        if (tab === "notifications") void loadNotificationsTab();
        else if (tab === "messages") void loadMessagesTab();
        else void loadAnnouncementsTab();
    }, [tab, loadOverview, loadNotificationsTab, loadMessagesTab, loadAnnouncementsTab]);

    const openConversation = async (convId: string) => {
        setActiveConvId(convId);
        try {
            const msgs = await apiRequest<{ items: typeof convMessages }>(`/api/v1/teacher/conversations/${convId}/messages`);
            setConvMessages(msgs.items ?? []);
            await apiRequest(`/api/v1/teacher/conversations/${convId}/read`, { method: "POST", body: {} });
            await loadOverview();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load conversation messages");
        }
    };

    const handleSendReply = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeConvId || !replyBody.trim()) return;
        try {
            await apiRequest(`/api/v1/teacher/conversations/${activeConvId}/messages`, {
                method: "POST",
                body: { messageType: "TEXT", body: replyBody.trim() }
            });
            setReplyBody("");
            await openConversation(activeConvId);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to send message");
        }
    };

    const handleStartDirectConversation = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedRecipientId || !initialMessageText.trim()) return;
        setError(null);
        try {
            const res = await apiRequest<{ conversationId: string }>("/api/v1/teacher/conversations", {
                method: "POST",
                body: {
                    conversationType: "DIRECT",
                    recipientUserId: selectedRecipientId,
                    initialMessage: initialMessageText.trim()
                }
            });
            setNewThreadOpen(false);
            setInitialMessageText("");
            setNotice("Conversation started with student.");
            await loadMessagesTab();
            if (res.conversationId) await openConversation(res.conversationId);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not start conversation");
        }
    };

    const handleClassBroadcast = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!broadcastSectionId || !broadcastBody.trim()) return;
        setError(null);
        try {
            await apiRequest("/api/v1/teacher/class-messages", {
                method: "POST",
                body: {
                    sectionId: broadcastSectionId,
                    body: broadcastBody.trim()
                }
            });
            setBroadcastBody("");
            setNotice("Section announcement message broadcast sent.");
            await loadMessagesTab();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Broadcast failed");
        }
    };

    const togglePreference = async (scope: "channels" | "categories", key: string, nextVal: boolean) => {
        setError(null);
        try {
            const updated = await apiRequest<typeof notifPrefs>("/api/v1/teacher/notification-preferences", {
                method: "PATCH",
                body: { [scope]: { [key]: nextVal } }
            });
            setNotifPrefs(updated);
            setNotice("Notification preferences updated.");
        } catch (err) {
            setError(err instanceof ApiClientError ? err.message : "Preference update blocked");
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

            {/* Overview KPI Strip + Tabs */}
            <section className="card">
                <div className="row-between" style={{ flexWrap: "wrap", gap: "12px" }}>
                    <div className="row-wrap" role="tablist">
                        <button type="button" role="tab" aria-selected={tab === "notifications"} className={tab === "notifications" ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"} onClick={() => setTab("notifications")}>
                            <Bell size={14} /> Notifications ({overview?.unreadNotifications ?? 0})
                        </button>
                        <button type="button" role="tab" aria-selected={tab === "messages"} className={tab === "messages" ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"} onClick={() => setTab("messages")}>
                            <MessageSquare size={14} /> Conversations ({overview?.activeConversations ?? 0})
                        </button>
                        <button type="button" role="tab" aria-selected={tab === "announcements"} className={tab === "announcements" ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"} onClick={() => setTab("announcements")}>
                            <Megaphone size={14} /> Announcements ({overview?.unacknowledgedAnnouncements ?? 0} pending)
                        </button>
                    </div>
                </div>
            </section>

            {loading ? (
                <LoadingSkeleton rows={5} height={24} />
            ) : tab === "notifications" ? (
                <div className="dashboard-main-grid">
                    <section className="card">
                        <div className="card-header">
                            <h2 className="card-title">Notification Inbox</h2>
                            <div className="row-wrap" style={{ gap: "6px" }}>
                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setNotifUnreadOnly((v) => !v); setNotifPage(1); }}>
                                    {notifUnreadOnly ? "Show All" : "Unread Only"}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={async () => {
                                        await apiRequest("/api/v1/teacher/notifications/read-all", { method: "POST", body: {} });
                                        window.dispatchEvent(new CustomEvent("teacher:notifications-changed", { detail: { unreadCount: 0 } }));
                                        await loadNotificationsTab();
                                        await loadOverview();
                                    }}
                                >
                                    <CheckCheck size={14} /> Mark All Read
                                </button>
                            </div>
                        </div>

                        {notifications.length === 0 ? (
                            <EmptyState title="No notifications found" description="Platform alerts and reminders appear here." />
                        ) : (
                            <div className="stack-sm">
                                {notifications.map((n) => (
                                    <div key={n.id} className="card-elevated">
                                        <div className="row-between">
                                            <div className="row-wrap" style={{ gap: "6px" }}>
                                                <StatusBadge status={n.category} />
                                                {!n.isRead ? <span className="badge badge-coral">Unread</span> : null}
                                            </div>
                                            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                                                {formatDate(n.createdAt)} {formatTime(n.createdAt)}
                                            </span>
                                        </div>
                                        <div style={{ fontWeight: 700, marginTop: "6px" }}>{n.title}</div>
                                        <p style={{ margin: "4px 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>{n.body}</p>
                                    </div>
                                ))}
                                {notifPagination ? (
                                    <PaginationControls page={notifPagination.page} totalPages={notifPagination.totalPages} total={notifPagination.total} onPageChange={setNotifPage} />
                                ) : null}
                            </div>
                        )}
                    </section>

                    <section className="card">
                        <div className="card-header">
                            <div>
                                <h2 className="card-title">Delivery Preferences</h2>
                                <p className="card-subtitle">Mandatory IN_APP &amp; SYSTEM alerts remain locked on for safety.</p>
                            </div>
                        </div>
                        {notifPrefs ? (
                            <div className="stack-md">
                                <div className="stack-sm">
                                    <div className="field-label">Channels</div>
                                    {(["IN_APP", "EMAIL", "PUSH"] as const).map((ch) => (
                                        <label key={ch} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.9rem" }}>
                                            <input type="checkbox" checked={notifPrefs.channels[ch]} onChange={(e) => void togglePreference("channels", ch, e.target.checked)} />
                                            <span>{ch}</span>
                                        </label>
                                    ))}
                                </div>
                                <div className="stack-sm">
                                    <div className="field-label">Categories</div>
                                    {Object.entries(notifPrefs.categories).map(([cat, enabled]) => (
                                        <label key={cat} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.9rem" }}>
                                            <input type="checkbox" checked={enabled} onChange={(e) => void togglePreference("categories", cat, e.target.checked)} />
                                            <span>{cat}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        ) : null}
                    </section>
                </div>
            ) : tab === "messages" ? (
                <div className="stack-lg">
                    <div className="dashboard-main-grid" style={{ gridTemplateColumns: "minmax(260px, 1fr) minmax(0, 1.8fr)" }}>
                        <section className="card stack-md">
                            <div className="row-between">
                                <h2 className="card-title">Threads</h2>
                                <button type="button" className="btn btn-accent btn-sm" onClick={() => setNewThreadOpen(true)}>
                                    New Direct Thread
                                </button>
                            </div>
                            {conversations.length === 0 ? (
                                <EmptyState title="No conversations yet" description="Message actively enrolled students or broadcast to a section." />
                            ) : (
                                <div className="stack-sm">
                                    {conversations.map((c) => (
                                        <button
                                            key={c.conversationId}
                                            type="button"
                                            onClick={() => void openConversation(c.conversationId)}
                                            style={{
                                                textAlign: "left",
                                                padding: "10px 12px",
                                                borderRadius: "var(--radius-sm)",
                                                border: activeConvId === c.conversationId ? "2px solid var(--brand-navy)" : "1px solid var(--border-subtle)",
                                                backgroundColor: activeConvId === c.conversationId ? "var(--brand-surface-elevated)" : "var(--brand-cream-soft)"
                                            }}
                                        >
                                            <div className="row-between">
                                                <strong>{c.title || c.conversationType}</strong>
                                                {c.unreadCount > 0 ? <span className="badge badge-coral">{c.unreadCount}</span> : null}
                                            </div>
                                            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{c.className || ""} {c.sectionName || ""}</div>
                                        </button>
                                    ))}
                                </div>
                            )}

                            <form onSubmit={handleClassBroadcast} className="card-elevated stack-sm">
                                <strong>Section Class Broadcast</strong>
                                <select className="select" value={broadcastSectionId} onChange={(e) => setBroadcastSectionId(e.target.value)} aria-label="Broadcast section">
                                    {sectionsMeta.map((s) => <option key={s.sectionId} value={s.sectionId}>{s.className} {s.sectionName}</option>)}
                                </select>
                                <textarea className="textarea" rows={2} placeholder="Broadcast message to section..." value={broadcastBody} onChange={(e) => setBroadcastBody(e.target.value)} />
                                <button type="submit" className="btn btn-primary btn-sm">Send Class Broadcast</button>
                            </form>
                        </section>

                        <section className="card stack-md">
                            {!activeConvId ? (
                                <EmptyState title="Select a conversation" description="View thread history and reply directly." />
                            ) : (
                                <>
                                    <div className="stack-sm" style={{ maxHeight: "360px", overflowY: "auto" }}>
                                        {convMessages.map((m, idx) => (
                                            <div key={m.messageId || m.id || idx} className="card-elevated" style={{ padding: "10px 12px" }}>
                                                <div className="row-between">
                                                    <strong>{m.senderName}</strong>
                                                    <span style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>{formatTime(m.createdAt)}</span>
                                                </div>
                                                <div style={{ fontSize: "0.88rem", marginTop: "4px" }}>{m.body}</div>
                                            </div>
                                        ))}
                                    </div>
                                    <form onSubmit={handleSendReply} className="row-wrap">
                                        <input className="input" style={{ flex: 1 }} placeholder="Write a reply..." value={replyBody} onChange={(e) => setReplyBody(e.target.value)} />
                                        <button type="submit" className="btn btn-primary btn-sm"><Send size={14} /> Send</button>
                                    </form>
                                </>
                            )}
                        </section>
                    </div>

                    {/* Guardian Contact Directory + Explicit In-App Thread Boundary */}
                    <section className="card">
                        <div className="card-header">
                            <div>
                                <h2 className="card-title">Guardian Contact Directory (Read-Only)</h2>
                                <p className="card-subtitle">Guardian contacts from student enrollments. Direct in-app Guardian threads require provisioned guardian accounts (GUARDIAN_MESSAGING_UNAVAILABLE).</p>
                            </div>
                            <ShieldAlert size={18} color="var(--brand-navy)" />
                        </div>
                        {guardianDirectory.length === 0 ? (
                            <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)" }}>No student guardian contact records found for your sections.</p>
                        ) : (
                            <div className="grid-3">
                                {guardianDirectory.map((g, i) => (
                                    <div key={i} className="card-elevated">
                                        <div style={{ fontWeight: 700 }}>{g.guardianName || "Guardian"}</div>
                                        <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>Student: {g.studentName}</div>
                                        <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{g.guardianPhone || g.guardianEmail || "No contact info"}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            ) : (
                <section className="card">
                    <div className="card-header">
                        <h2 className="card-title">School Announcements</h2>
                    </div>
                    {announcements.length === 0 ? (
                        <EmptyState title="No school announcements" description="Published institutional and section announcements will appear here." />
                    ) : (
                        <div className="stack-sm">
                            {announcements.map((a) => (
                                <div key={a.id} className="card-elevated">
                                    <div className="row-between">
                                        <div className="row-wrap" style={{ gap: "6px" }}>
                                            <StatusBadge status={a.priority} />
                                            <StatusBadge status={a.audienceScope} tone="neutral" />
                                            {a.acknowledgedAt ? <span className="badge badge-success">Acknowledged</span> : a.requiresAcknowledgment ? <span className="badge badge-coral">Requires Ack</span> : null}
                                        </div>
                                        <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{formatDate(a.createdAt)}</span>
                                    </div>
                                    <h3 style={{ margin: "8px 0 4px", fontSize: "1rem" }}>{a.title}</h3>
                                    <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-secondary)" }}>{a.body}</p>
                                    {a.requiresAcknowledgment && !a.acknowledgedAt ? (
                                        <button
                                            type="button"
                                            className="btn btn-primary btn-sm"
                                            style={{ marginTop: "10px" }}
                                            onClick={async () => {
                                                await apiRequest(`/api/v1/teacher/announcements/${a.id}/acknowledge`, { method: "POST", body: {} });
                                                await loadAnnouncementsTab();
                                                await loadOverview();
                                            }}
                                        >
                                            Acknowledge Circular
                                        </button>
                                    ) : null}
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            <ModalDialog open={newThreadOpen} title="Start Direct Student Conversation" onClose={() => setNewThreadOpen(false)}>
                {studentRecipients.length === 0 ? (
                    <EmptyState title="No eligible enrolled students" description="Students must be actively enrolled in your assigned sections to start a direct thread." />
                ) : (
                    <form onSubmit={handleStartDirectConversation} className="stack-md">
                        <label className="field">
                            <span className="field-label">Recipient Student</span>
                            <select className="select" value={selectedRecipientId} onChange={(e) => setSelectedRecipientId(e.target.value)} required>
                                {studentRecipients.map((s) => (
                                    <option key={s.userId} value={s.userId}>{s.name} ({s.className} {s.sectionName})</option>
                                ))}
                            </select>
                        </label>
                        <label className="field">
                            <span className="field-label">Initial Message</span>
                            <textarea className="textarea" rows={3} value={initialMessageText} onChange={(e) => setInitialMessageText(e.target.value)} required />
                        </label>
                        <div className="row-wrap" style={{ justifyContent: "flex-end" }}>
                            <button type="button" className="btn btn-secondary" onClick={() => setNewThreadOpen(false)}>Cancel</button>
                            <button type="submit" className="btn btn-primary">Send & Start Thread</button>
                        </div>
                    </form>
                )}
            </ModalDialog>

            <ModalDialog open={Boolean(selectedAnnouncement)} title={selectedAnnouncement?.title || "Announcement"} onClose={() => setSelectedAnnouncement(null)}>
                {selectedAnnouncement ? (
                    <div className="stack-sm">
                        <StatusBadge status={selectedAnnouncement.priority} />
                        <p style={{ margin: 0, fontSize: "0.92rem" }}>{selectedAnnouncement.body}</p>
                    </div>
                ) : null}
            </ModalDialog>
        </div>
    );
}
