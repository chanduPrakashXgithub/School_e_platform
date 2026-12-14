import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Bell, CheckCheck, Megaphone, SlidersHorizontal } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    ModalDialog,
    PaginationControls,
    StatusBadge
} from "../../../shared/components/StateViews";
import type { AnnouncementItem, NotificationItem, PaginationMeta } from "../../../shared/types/api";
import { usePreferences } from "../../preferences/preferencesContextDef";
import {
    studentNotificationsApi,
    type StudentNotificationPreferences
} from "../api/student-notifications.api";
import { formatErrorMessage, resolveSafeStudentActionPath } from "../utils/student-helpers";

const CATEGORIES = ["ALL", "ASSESSMENT", "LIVE_CLASSROOM", "TIMETABLE", "ANNOUNCEMENT", "SYSTEM"];

export function StudentNotificationsPage() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { formatDate, formatTime } = usePreferences();

    const initialTab = searchParams.get("tab") === "announcements"
        ? "announcements"
        : searchParams.get("tab") === "preferences"
            ? "preferences"
            : "inbox";

    const [tab, setTab] = useState<"inbox" | "announcements" | "preferences">(initialTab);
    const [statusFilter, setStatusFilter] = useState<"ALL" | "UNREAD" | "READ">("ALL");
    const [categoryFilter, setCategoryFilter] = useState("ALL");
    const [notifPage, setNotifPage] = useState(1);
    const [annPage, setAnnPage] = useState(1);

    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [notifPag, setNotifPag] = useState<PaginationMeta | null>(null);

    const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
    const [annPag, setAnnPag] = useState<PaginationMeta | null>(null);
    const [selectedAnnouncement, setSelectedAnnouncement] = useState<AnnouncementItem | null>(null);

    const [prefs, setPrefs] = useState<StudentNotificationPreferences | null>(null);
    const [savingPrefs, setSavingPrefs] = useState(false);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<{ message: string; code?: string } | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const switchTab = (next: "inbox" | "announcements" | "preferences") => {
        setTab(next);
        setNotice(null);
        setError(null);
        if (next === "inbox") setSearchParams({});
        else setSearchParams({ tab: next });
    };

    const loadInbox = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await studentNotificationsApi.listNotifications({
                status: statusFilter,
                category: categoryFilter === "ALL" ? undefined : categoryFilter,
                page: notifPage,
                limit: 15
            });
            setNotifications(res.items ?? []);
            setUnreadCount(Number(res.unreadCount ?? 0));
            setNotifPag(res.pagination ?? null);
            window.dispatchEvent(new CustomEvent("student:notifications-changed", { detail: { unreadCount: res.unreadCount } }));
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to load notifications."));
        } finally {
            setLoading(false);
        }
    }, [statusFilter, categoryFilter, notifPage]);

    const loadAnnouncements = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await studentNotificationsApi.listAnnouncements({ page: annPage, limit: 12 });
            setAnnouncements(res.items ?? []);
            setAnnPag(res.pagination ?? null);
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to load school announcements."));
        } finally {
            setLoading(false);
        }
    }, [annPage]);

    const loadPreferences = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await studentNotificationsApi.getNotificationPreferences();
            setPrefs(res);
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to load notification preferences."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (tab === "inbox") void loadInbox();
        else if (tab === "announcements") void loadAnnouncements();
        else void loadPreferences();
    }, [tab, loadInbox, loadAnnouncements, loadPreferences]);

    const handleMarkRead = async (item: NotificationItem) => {
        setError(null);
        try {
            const res = await studentNotificationsApi.markRead(item.id);
            setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
            setUnreadCount(res.unreadCount);
            window.dispatchEvent(new CustomEvent("student:notifications-changed", { detail: { unreadCount: res.unreadCount } }));
        } catch (err) {
            setError(formatErrorMessage(err, "Failed to update notification read status."));
        }
    };

    const handleMarkAllRead = async () => {
        setError(null);
        try {
            const res = await studentNotificationsApi.markAllRead(categoryFilter === "ALL" ? undefined : categoryFilter);
            setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
            setUnreadCount(res.unreadCount);
            setNotice(`Marked ${res.updatedCount} notification(s) as read.`);
            window.dispatchEvent(new CustomEvent("student:notifications-changed", { detail: { unreadCount: res.unreadCount } }));
        } catch (err) {
            setError(formatErrorMessage(err, "Failed to mark notifications as read."));
        }
    };

    const handleAcknowledgeAnnouncement = async (announcementId: string) => {
        setError(null);
        try {
            const res = await studentNotificationsApi.acknowledgeAnnouncement(announcementId);
            setAnnouncements((prev) =>
                prev.map((a) => (a.id === announcementId ? { ...a, acknowledgedAt: res.acknowledgedAt } : a))
            );
            setSelectedAnnouncement((prev) =>
                prev && prev.id === announcementId ? { ...prev, acknowledgedAt: res.acknowledgedAt } : prev
            );
            setNotice("Announcement acknowledged.");
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to acknowledge announcement."));
        }
    };

    const handleSavePreferences = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!prefs) return;
        setSavingPrefs(true);
        setError(null);
        setNotice(null);
        try {
            const updated = await studentNotificationsApi.updateNotificationPreferences(prefs);
            setPrefs(updated);
            setNotice("Notification preferences saved.");
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to update notification preferences."));
        } finally {
            setSavingPrefs(false);
        }
    };

    return (
        <div className="stack-lg">
            <section className="card row-between" style={{ flexWrap: "wrap" }}>
                <div className="student-filter-pills" role="tablist" aria-label="Notifications sections">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === "inbox"}
                        className={`btn btn-sm ${tab === "inbox" ? "btn-primary" : "btn-secondary"}`}
                        onClick={() => switchTab("inbox")}
                    >
                        <Bell size={14} aria-hidden="true" /> Inbox {unreadCount > 0 ? `(${unreadCount})` : ""}
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === "announcements"}
                        className={`btn btn-sm ${tab === "announcements" ? "btn-primary" : "btn-secondary"}`}
                        onClick={() => switchTab("announcements")}
                    >
                        <Megaphone size={14} aria-hidden="true" /> Announcements
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === "preferences"}
                        className={`btn btn-sm ${tab === "preferences" ? "btn-primary" : "btn-secondary"}`}
                        onClick={() => switchTab("preferences")}
                    >
                        <SlidersHorizontal size={14} aria-hidden="true" /> Preferences
                    </button>
                </div>

                {tab === "inbox" ? (
                    <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={unreadCount === 0}
                        onClick={() => void handleMarkAllRead()}
                    >
                        <CheckCheck size={14} aria-hidden="true" /> Mark All Read
                    </button>
                ) : null}
            </section>

            {error ? <ErrorBanner message={error.message} code={error.code} /> : null}
            {notice ? (
                <div className="student-dashboard-note" role="status">
                    <div>
                        <strong>Updated</strong>
                        <p>{notice}</p>
                    </div>
                </div>
            ) : null}

            {/* INBOX TAB */}
            {tab === "inbox" ? (
                <section className="card stack-md">
                    <div className="row-wrap">
                        <select
                            className="select"
                            style={{ width: "auto" }}
                            aria-label="Filter notifications by read status"
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value as "ALL" | "UNREAD" | "READ");
                                setNotifPage(1);
                            }}
                        >
                            <option value="ALL">All Statuses</option>
                            <option value="UNREAD">Unread Only</option>
                            <option value="READ">Read Only</option>
                        </select>

                        <select
                            className="select"
                            style={{ width: "auto" }}
                            aria-label="Filter notifications by category"
                            value={categoryFilter}
                            onChange={(e) => {
                                setCategoryFilter(e.target.value);
                                setNotifPage(1);
                            }}
                        >
                            {CATEGORIES.map((c) => (
                                <option key={c} value={c}>{c === "ALL" ? "All Categories" : c}</option>
                            ))}
                        </select>
                    </div>

                    {loading ? (
                        <LoadingSkeleton rows={4} height={24} />
                    ) : notifications.length === 0 ? (
                        <EmptyState
                            icon={<Bell size={20} />}
                            title="No notifications"
                            description="You have no notifications matching the active filter."
                        />
                    ) : (
                        <>
                            <div className="stack-sm">
                                {notifications.map((item) => {
                                    const dest = resolveSafeStudentActionPath(item.actionPath, item.sourceType, item.sourceId);
                                    return (
                                        <article
                                            key={item.id}
                                            className="card-elevated stack-sm"
                                            style={{
                                                padding: "14px 16px",
                                                borderColor: item.isRead ? "var(--border-subtle)" : "var(--brand-coral)"
                                            }}
                                        >
                                            <div className="row-between" style={{ flexWrap: "wrap" }}>
                                                <div className="row-wrap" style={{ gap: "8px" }}>
                                                    <strong>{item.title}</strong>
                                                    <span className="badge badge-neutral">{item.category}</span>
                                                </div>
                                                <StatusBadge status={item.isRead ? "READ" : "UNREAD"} tone={item.isRead ? "neutral" : "coral"} />
                                            </div>
                                            <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                                                {item.body}
                                            </p>
                                            <div className="row-between" style={{ flexWrap: "wrap" }}>
                                                <span className="card-subtitle">
                                                    {formatDate(item.createdAt)} {formatTime(item.createdAt)}
                                                </span>
                                                <div className="row-wrap">
                                                    {!item.isRead ? (
                                                        <button
                                                            type="button"
                                                            className="btn btn-secondary btn-sm"
                                                            onClick={() => void handleMarkRead(item)}
                                                        >
                                                            Mark as Read
                                                        </button>
                                                    ) : null}
                                                    {dest ? (
                                                        <button
                                                            type="button"
                                                            className="btn btn-primary btn-sm"
                                                            onClick={() => {
                                                                if (!item.isRead) void handleMarkRead(item);
                                                                navigate(dest);
                                                            }}
                                                        >
                                                            Open <ArrowRight size={13} aria-hidden="true" />
                                                        </button>
                                                    ) : null}
                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                            {notifPag ? (
                                <PaginationControls
                                    page={notifPag.page}
                                    totalPages={notifPag.totalPages}
                                    total={notifPag.total}
                                    onPageChange={setNotifPage}
                                />
                            ) : null}
                        </>
                    )}
                </section>
            ) : null}

            {/* ANNOUNCEMENTS TAB */}
            {tab === "announcements" ? (
                <section className="card stack-md">
                    <div>
                        <h2 className="card-title">School &amp; Section Announcements</h2>
                        <p className="card-subtitle">Institutional announcements visible to your school or active section</p>
                    </div>
                    {loading ? (
                        <LoadingSkeleton rows={4} height={24} />
                    ) : announcements.length === 0 ? (
                        <EmptyState
                            icon={<Megaphone size={20} />}
                            title="No active announcements"
                            description="School-wide and section announcements appear here when published."
                        />
                    ) : (
                        <>
                            <div className="stack-sm">
                                {announcements.map((ann) => (
                                    <article key={ann.id} className="card-elevated stack-sm" style={{ padding: "14px 16px" }}>
                                        <div className="row-between" style={{ flexWrap: "wrap" }}>
                                            <div className="row-wrap" style={{ gap: "8px" }}>
                                                <strong>{ann.title}</strong>
                                                <span className="badge badge-navy">{ann.audienceScope.replace(/_/g, " ")}</span>
                                                <StatusBadge status={ann.priority} />
                                            </div>
                                            {ann.acknowledgedAt ? (
                                                <span className="badge badge-success">Acknowledged</span>
                                            ) : ann.requiresAcknowledgment ? (
                                                <span className="badge badge-warning">Action Needed</span>
                                            ) : null}
                                        </div>
                                        <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                                            {ann.body}
                                        </p>
                                        <div className="row-between" style={{ flexWrap: "wrap" }}>
                                            <span className="card-subtitle">
                                                Published {formatDate(ann.createdAt)}
                                                {ann.expiresAt ? ` · Expires ${formatDate(ann.expiresAt)}` : ""}
                                            </span>
                                            <div className="row-wrap">
                                                <button
                                                    type="button"
                                                    className="btn btn-secondary btn-sm"
                                                    onClick={() => setSelectedAnnouncement(ann)}
                                                >
                                                    Read Details
                                                </button>
                                                {ann.requiresAcknowledgment && !ann.acknowledgedAt ? (
                                                    <button
                                                        type="button"
                                                        className="btn btn-primary btn-sm"
                                                        onClick={() => void handleAcknowledgeAnnouncement(ann.id)}
                                                    >
                                                        Acknowledge
                                                    </button>
                                                ) : null}
                                            </div>
                                        </div>
                                    </article>
                                ))}
                            </div>
                            {annPag ? (
                                <PaginationControls
                                    page={annPag.page}
                                    totalPages={annPag.totalPages}
                                    total={annPag.total}
                                    onPageChange={setAnnPage}
                                />
                            ) : null}
                        </>
                    )}
                </section>
            ) : null}

            {/* NOTIFICATION PREFERENCES TAB */}
            {tab === "preferences" ? (
                <section className="card stack-md">
                    <div>
                        <h2 className="card-title">Notification Delivery Preferences</h2>
                        <p className="card-subtitle">Mandatory security and system notifications stay active at all times</p>
                    </div>
                    {loading || !prefs ? (
                        <LoadingSkeleton rows={4} />
                    ) : (
                        <form onSubmit={handleSavePreferences} className="stack-md">
                            <div className="grid-2">
                                <div className="card-elevated stack-sm">
                                    <strong>Channels</strong>
                                    {Object.entries(prefs.channels || {}).map(([key, val]) => {
                                        const locked = key === "IN_APP";
                                        return (
                                            <label key={key} className="row-between" style={{ cursor: locked ? "not-allowed" : "pointer" }}>
                                                <span>{key}{locked ? " (Mandatory)" : ""}</span>
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(val)}
                                                    disabled={locked}
                                                    onChange={(e) =>
                                                        setPrefs((p) => p ? {
                                                            ...p,
                                                            channels: { ...p.channels, [key]: e.target.checked }
                                                        } : p)
                                                    }
                                                />
                                            </label>
                                        );
                                    })}
                                </div>

                                <div className="card-elevated stack-sm">
                                    <strong>Categories</strong>
                                    {Object.entries(prefs.categories || {}).map(([key, val]) => {
                                        const locked = key === "SYSTEM";
                                        return (
                                            <label key={key} className="row-between" style={{ cursor: locked ? "not-allowed" : "pointer" }}>
                                                <span>{key}{locked ? " (Mandatory)" : ""}</span>
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(val)}
                                                    disabled={locked}
                                                    onChange={(e) =>
                                                        setPrefs((p) => p ? {
                                                            ...p,
                                                            categories: { ...p.categories, [key]: e.target.checked }
                                                        } : p)
                                                    }
                                                />
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>
                            <div>
                                <button type="submit" className="btn btn-primary" disabled={savingPrefs}>
                                    {savingPrefs ? "Saving..." : "Save Notification Preferences"}
                                </button>
                            </div>
                        </form>
                    )}
                </section>
            ) : null}

            {/* Announcement Detail Modal */}
            <ModalDialog
                open={Boolean(selectedAnnouncement)}
                title={selectedAnnouncement?.title || "Announcement"}
                onClose={() => setSelectedAnnouncement(null)}
            >
                {selectedAnnouncement ? (
                    <div className="stack-md">
                        <div className="row-wrap">
                            <StatusBadge status={selectedAnnouncement.priority} />
                            <span className="badge badge-navy">{selectedAnnouncement.audienceScope.replace(/_/g, " ")}</span>
                        </div>
                        <p style={{ margin: 0, whiteSpace: "pre-wrap", lineHeight: 1.65 }}>
                            {selectedAnnouncement.body}
                        </p>
                        {selectedAnnouncement.requiresAcknowledgment && !selectedAnnouncement.acknowledgedAt ? (
                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={() => void handleAcknowledgeAnnouncement(selectedAnnouncement.id)}
                            >
                                Acknowledge Reading
                            </button>
                        ) : selectedAnnouncement.acknowledgedAt ? (
                            <span className="badge badge-success">
                                Acknowledged on {formatDate(selectedAnnouncement.acknowledgedAt)}
                            </span>
                        ) : null}
                    </div>
                ) : null}
            </ModalDialog>
        </div>
    );
}
