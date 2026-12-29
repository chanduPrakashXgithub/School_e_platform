import React, { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
    BarChart3,
    Bell,
    BookOpen,
    CalendarDays,
    CheckCheck,
    ClipboardCheck,
    FolderKanban,
    GraduationCap,
    Layers,
    LayoutDashboard,
    LogOut,
    Menu,
    MessageSquare,
    Radio,
    Search,
    Settings,
    User,
    Users,
    X
} from "lucide-react";
import { apiRequest, resolveApiUrl } from "../../shared/api/client";
import { useRealtimeSocket } from "../../shared/hooks/useRealtimeSocket";
import { useAuth } from "../../features/auth/authContextDef";
import { usePreferences } from "../../features/preferences/preferencesContextDef";
import { ModalDialog, StatusBadge } from "../../shared/components/StateViews";
import type { NotificationItem, TeacherProfileData } from "../../shared/types/api";

interface NavItem {
    to: string;
    label: string;
    icon: React.ReactNode;
    group: "Daily Work" | "Instruction" | "Students & Grading" | "Community";
}

const NAV_ITEMS: NavItem[] = [
    { to: "/teacher/dashboard", label: "Dashboard", icon: <LayoutDashboard size={17} />, group: "Daily Work" },
    { to: "/teacher/courses", label: "My Courses", icon: <GraduationCap size={17} />, group: "Daily Work" },
    { to: "/teacher/timetable", label: "Timetable & Calendar", icon: <CalendarDays size={17} />, group: "Daily Work" },
    { to: "/teacher/teaching-resources", label: "Teaching Resources", icon: <FolderKanban size={17} />, group: "Instruction" },
    { to: "/teacher/studio-workspace", label: "Teaching Studio", icon: <BookOpen size={17} />, group: "Instruction" },
    { to: "/teacher/studio", label: "Classic Studio", icon: <Layers size={17} />, group: "Instruction" },
    { to: "/teacher/live-classroom", label: "Live Classes", icon: <Radio size={17} />, group: "Instruction" },
    { to: "/teacher/classes", label: "Students", icon: <Users size={17} />, group: "Students & Grading" },
    { to: "/teacher/assessments", label: "Assessments", icon: <ClipboardCheck size={17} />, group: "Students & Grading" },
    { to: "/teacher/analytics", label: "Learning Analytics", icon: <BarChart3 size={17} />, group: "Students & Grading" },
    { to: "/teacher/communication", label: "Notifications", icon: <MessageSquare size={17} />, group: "Community" },
    { to: "/teacher/profile", label: "Settings", icon: <Settings size={17} />, group: "Community" }
];

const ROUTE_TITLES: Array<{ prefix: string; title: string; subtitle: string }> = [
    { prefix: "/teacher/dashboard", title: "Teacher Dashboard", subtitle: "Daily schedule, priority work, and classroom readiness" },
    { prefix: "/teacher/timetable", title: "Timetable & Calendar", subtitle: "Weekly commitments, holidays, exceptions, and lesson overlays" },
    { prefix: "/teacher/studio-workspace", title: "Teaching Studio", subtitle: "Create personalized lessons, AI text & video from approved sources with autosave and section publishing" },
    { prefix: "/teacher/studio", title: "Classic Studio", subtitle: "Author, validate, publish, and schedule multi-stage lessons" },
    { prefix: "/teacher/courses", title: "My Courses", subtitle: "Assigned academic years, classes, sections, subjects, and curriculum readiness" },
    { prefix: "/teacher/teaching-resources", title: "Teaching Resources", subtitle: "Course Admin-approved curriculum sources with full-content previews and private notes" },
    { prefix: "/teacher/live-classroom", title: "Live Classroom", subtitle: "Host synchronous lessons, polls, Q&A, and student rosters" },
    { prefix: "/teacher/classroom", title: "Live Classroom", subtitle: "Host synchronous lessons, polls, Q&A, and student rosters" },
    { prefix: "/teacher/classes", title: "My Classes & Students", subtitle: "Assigned sections, student profiles, and academic progress" },
    { prefix: "/teacher/assessments", title: "Assessments & Grading", subtitle: "12-type quizzes, rubrics, submissions, and result release" },
    { prefix: "/teacher/analytics", title: "Performance & Analytics", subtitle: "Section distributions, topic mastery, and cohort trends" },
    { prefix: "/teacher/communication", title: "Communication & Alerts", subtitle: "Notifications, school announcements, and section messages" },
    { prefix: "/teacher/announcements", title: "School Announcements", subtitle: "Institutional circulars and acknowledgment tracking" },
    { prefix: "/teacher/resources", title: "Teaching Resources", subtitle: "Approved catalog, personal uploads, collections, and review" },
    { prefix: "/teacher/profile", title: "Profile & Settings", subtitle: "Institutional identity, dashboard widgets, and account security" }
];

export function TeacherDashboardLayout() {
    const { user, logout } = useAuth();
    const { schoolTimezone, formatTime } = usePreferences();
    const location = useLocation();
    const navigate = useNavigate();

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [searchText, setSearchText] = useState("");
    const [unreadCount, setUnreadCount] = useState<number>(0);
    const [notifModalOpen, setNotifModalOpen] = useState(false);
    const [recentNotifs, setRecentNotifs] = useState<NotificationItem[]>([]);
    const [notifLoading, setNotifLoading] = useState(false);
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
    const [userMenuOpen, setUserMenuOpen] = useState(false);

    const routeMeta = ROUTE_TITLES.find((r) => location.pathname.startsWith(r.prefix)) ?? {
        title: "Teacher Workspace",
        subtitle: "Intelligent School Learning Platform"
    };

    const refreshUnreadCount = useCallback(async () => {
        try {
            const res = await apiRequest<{ unreadCount: number }>("/api/v1/teacher/notifications/unread-count");
            setUnreadCount(Number(res.unreadCount ?? 0));
        } catch {
            // Keep prior count silently if notification endpoint is unavailable
        }
    }, []);

    useEffect(() => {
        void refreshUnreadCount();
        apiRequest<TeacherProfileData>("/api/v1/teacher/profile")
            .then((prof) => {
                setAvatarUrl(prof.profile?.avatar?.downloadUrl ? resolveApiUrl(prof.profile.avatar.downloadUrl) : null);
            })
            .catch(() => {
                // Avatar optional
            });
    }, [refreshUnreadCount]);

    useEffect(() => {
        const handler = (event: Event) => {
            const custom = event as CustomEvent<{ unreadCount?: number } | undefined>;
            if (typeof custom.detail?.unreadCount === "number") {
                setUnreadCount(custom.detail.unreadCount);
            } else {
                void refreshUnreadCount();
            }
        };
        window.addEventListener("teacher:notifications-changed", handler);
        return () => window.removeEventListener("teacher:notifications-changed", handler);
    }, [refreshUnreadCount]);

    // Subscribe to real-time /ws/notifications for instant badge updates
    useRealtimeSocket({
        path: "/ws/notifications",
        onMessage: (evt) => {
            try {
                const msg = JSON.parse(String(evt.data));
                if (msg?.eventType === "NOTIFICATION.SYNC" && typeof msg.payload?.unreadCount === "number") {
                    setUnreadCount(msg.payload.unreadCount);
                } else if (msg?.eventType === "NOTIFICATION.CREATED") {
                    setUnreadCount((prev) => prev + 1);
                    window.dispatchEvent(new CustomEvent("teacher:notifications-changed", { detail: { notification: msg.payload ?? msg.notification } }));
                }
            } catch {
                // Ignore malformed WS frames
            }
        }
    });

    const openNotificationQuickDrawer = async () => {
        setNotifModalOpen(true);
        setNotifLoading(true);
        try {
            const data = await apiRequest<{ items: NotificationItem[] }>("/api/v1/teacher/notifications", {
                query: { status: "ALL", page: 1, limit: 8 }
            });
            setRecentNotifs(data.items ?? []);
        } catch {
            setRecentNotifs([]);
        } finally {
            setNotifLoading(false);
        }
    };

    const handleMarkNotificationRead = async (notif: NotificationItem) => {
        if (!notif.isRead) {
            try {
                await apiRequest(`/api/v1/teacher/notifications/${notif.id}/read`, { method: "POST", body: {} });
                setRecentNotifs((prev) => prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)));
                setUnreadCount((c) => Math.max(0, c - 1));
            } catch {
                // Keep UI accurate if mark read fails
            }
        }
        if (notif.actionPath) {
            setNotifModalOpen(false);
            navigate(notif.actionPath);
        }
    };

    const handleMarkAllRead = async () => {
        try {
            await apiRequest("/api/v1/teacher/notifications/read-all", { method: "POST", body: {} });
            setRecentNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
            setUnreadCount(0);
        } catch {
            // Ignored
        }
    };

    const handleGlobalSearch = (e: React.FormEvent) => {
        e.preventDefault();
        const q = searchText.trim();
        if (!q) return;
        navigate(`/teacher/classes?search=${encodeURIComponent(q)}`);
    };

    const groups: Array<NavItem["group"]> = ["Daily Work", "Instruction", "Students & Grading", "Community"];
    const initials = (user?.name || "T")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p: string) => p[0]?.toUpperCase() || "")
        .join("");

    return (
        <div className="app-shell">
            <div
                className={`sidebar-overlay ${sidebarOpen ? "open" : ""}`}
                onClick={() => setSidebarOpen(false)}
                aria-hidden="true"
            />

            <aside className={`sidebar sidebar-collapsible ${sidebarOpen ? "open" : ""}`} aria-label="Teacher Interface Navigation">
                <div className="sidebar-brand">
                    <div className="sidebar-brand-mark" aria-hidden="true">SL</div>
                    <div className="sidebar-expand-content" style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "#FFFFFF", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            Teacher Portal
                        </div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-on-navy-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {user?.schoolCode || `School #${user?.schoolId || "—"}`}
                        </div>
                    </div>
                    <button
                        type="button"
                        className="mobile-menu-btn btn btn-ghost btn-sm"
                        style={{ color: "#FFFFFF" }}
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Close navigation menu"
                    >
                        <X size={18} />
                    </button>
                </div>

                <nav className="sidebar-nav">
                    {groups.map((grp) => (
                        <React.Fragment key={grp}>
                            <div className="nav-section-label">
                                <span className="sidebar-expand-content">{grp}</span>
                            </div>
                            {NAV_ITEMS.filter((item) => item.group === grp).map((item) => (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    title={item.label}
                                    aria-label={item.label}
                                    className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                                    onClick={(e) => {
                                        setSidebarOpen(false);
                                        e.currentTarget.blur();
                                    }}
                                >
                                    <span className="nav-link-icon" aria-hidden="true">{item.icon}</span>
                                    <span className="nav-link-label sidebar-expand-content">{item.label}</span>
                                </NavLink>
                            ))}
                        </React.Fragment>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <div className="sidebar-user-row">
                        {avatarUrl ? (
                            <img
                                src={avatarUrl}
                                alt={user?.name || "Teacher avatar"}
                                style={{ width: "34px", height: "34px", borderRadius: "999px", objectFit: "cover", border: "1px solid rgba(244,237,224,0.3)", flexShrink: 0 }}
                            />
                        ) : (
                            <div
                                style={{
                                    width: "34px",
                                    height: "34px",
                                    flexShrink: 0,
                                    borderRadius: "999px",
                                    backgroundColor: "rgba(244, 237, 224, 0.16)",
                                    color: "#FFFFFF",
                                    fontWeight: 700,
                                    fontSize: "0.82rem",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center"
                                }}
                            >
                                {initials || "T"}
                            </div>
                        )}
                        <div className="sidebar-expand-content" style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontSize: "0.86rem", fontWeight: 600, color: "#FFFFFF", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {user?.name}
                            </div>
                            <div style={{ fontSize: "0.74rem", color: "var(--text-on-navy-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {user?.email}
                            </div>
                        </div>
                    </div>
                    <button
                        type="button"
                        title="Sign Out"
                        aria-label="Sign Out"
                        className="btn btn-secondary btn-sm sidebar-signout-btn"
                        style={{ width: "100%", backgroundColor: "rgba(244,237,224,0.1)", borderColor: "rgba(244,237,224,0.2)", color: "#F4EDE0" }}
                        onClick={() => void logout()}
                    >
                        <LogOut size={14} aria-hidden="true" />
                        <span className="sidebar-expand-content">Sign Out</span>
                    </button>
                </div>
            </aside>

            <div className="main-area main-area-with-collapsed-sidebar">
                <header className="topbar">
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0, flex: 1 }}>
                        <button
                            type="button"
                            className="mobile-menu-btn btn btn-secondary btn-sm"
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Open navigation menu"
                        >
                            <Menu size={18} />
                        </button>
                        <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: "1.02rem", fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {routeMeta.title}
                            </div>
                            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {routeMeta.subtitle} · {schoolTimezone}
                            </div>
                        </div>
                    </div>

                    <div className="topbar-actions">
                        <form onSubmit={handleGlobalSearch} style={{ position: "relative" }}>
                            <label htmlFor="global-student-search" className="sr-only">
                                Search students across assigned classes
                            </label>
                            <Search
                                size={15}
                                aria-hidden="true"
                                style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }}
                            />
                            <input
                                id="global-student-search"
                                type="search"
                                className="input topbar-search"
                                placeholder="Search students..."
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                style={{ paddingLeft: "32px", paddingTop: "7px", paddingBottom: "7px", fontSize: "0.85rem" }}
                            />
                        </form>

                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => void openNotificationQuickDrawer()}
                            aria-label={`Notifications (${unreadCount} unread)`}
                            style={{ position: "relative", padding: "7px 10px" }}
                        >
                            <Bell size={16} aria-hidden="true" />
                            {unreadCount > 0 ? (
                                <span
                                    style={{
                                        backgroundColor: "var(--brand-coral)",
                                        color: "#14213D",
                                        fontWeight: 700,
                                        fontSize: "0.72rem",
                                        borderRadius: "999px",
                                        padding: "1px 6px",
                                        lineHeight: 1.3
                                    }}
                                >
                                    {unreadCount}
                                </span>
                            ) : null}
                        </button>

                        <div style={{ position: "relative" }}>
                            <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => setUserMenuOpen((o) => !o)}
                                aria-expanded={userMenuOpen}
                                aria-haspopup="menu"
                            >
                                <User size={15} aria-hidden="true" />
                                <span>{user?.name?.split(" ")[0] || "Account"}</span>
                            </button>
                            {userMenuOpen ? (
                                <div
                                    role="menu"
                                    style={{
                                        position: "absolute",
                                        right: 0,
                                        top: "calc(100% + 6px)",
                                        width: "210px",
                                        backgroundColor: "var(--brand-surface-elevated)",
                                        border: "1px solid var(--border-subtle)",
                                        borderRadius: "var(--radius-md)",
                                        boxShadow: "var(--shadow-popover)",
                                        padding: "6px",
                                        zIndex: 50
                                    }}
                                >
                                    <button
                                        type="button"
                                        role="menuitem"
                                        className="btn btn-ghost btn-sm"
                                        style={{ width: "100%", justifyContent: "flex-start" }}
                                        onClick={() => {
                                            setUserMenuOpen(false);
                                            navigate("/teacher/profile");
                                        }}
                                    >
                                        <Settings size={14} /> Profile & Settings
                                    </button>
                                    <button
                                        type="button"
                                        role="menuitem"
                                        className="btn btn-ghost btn-sm"
                                        style={{ width: "100%", justifyContent: "flex-start", color: "var(--brand-coral-text)" }}
                                        onClick={() => {
                                            setUserMenuOpen(false);
                                            void logout();
                                        }}
                                    >
                                        <LogOut size={14} /> Sign Out All Sessions
                                    </button>
                                </div>
                            ) : null}
                        </div>
                    </div>
                </header>

                <main className="page-content">
                    <Outlet />
                </main>
            </div>

            <ModalDialog open={notifModalOpen} title="Recent Notifications" onClose={() => setNotifModalOpen(false)}>
                <div className="stack-md">
                    <div className="row-between">
                        <span style={{ fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                            Unread notifications: <strong>{unreadCount}</strong>
                        </span>
                        <div className="row-wrap" style={{ gap: "8px" }}>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleMarkAllRead()} disabled={unreadCount === 0}>
                                <CheckCheck size={14} /> Mark All Read
                            </button>
                            <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => {
                                    setNotifModalOpen(false);
                                    navigate("/teacher/communication");
                                }}
                            >
                                Open Communication Center
                            </button>
                        </div>
                    </div>

                    {notifLoading ? (
                        <p style={{ color: "var(--text-muted)", fontSize: "0.88rem" }}>Loading notifications...</p>
                    ) : recentNotifs.length === 0 ? (
                        <p style={{ color: "var(--text-secondary)", fontSize: "0.88rem" }}>No notifications received yet.</p>
                    ) : (
                        <div className="stack-sm">
                            {recentNotifs.map((n) => (
                                <div
                                    key={n.id}
                                    style={{
                                        padding: "12px",
                                        borderRadius: "var(--radius-sm)",
                                        border: "1px solid var(--border-subtle)",
                                        backgroundColor: n.isRead ? "var(--brand-surface-card)" : "var(--brand-cream-soft)"
                                    }}
                                >
                                    <div className="row-between">
                                        <div className="row-wrap" style={{ gap: "6px" }}>
                                            <StatusBadge status={n.category} />
                                            {!n.isRead ? <span className="badge badge-coral">Unread</span> : null}
                                        </div>
                                        <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{formatTime(n.createdAt)}</span>
                                    </div>
                                    <div style={{ fontWeight: 700, fontSize: "0.92rem", marginTop: "6px" }}>{n.title}</div>
                                    <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: "2px" }}>{n.body}</div>
                                    <div className="row-wrap" style={{ marginTop: "8px" }}>
                                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleMarkNotificationRead(n)}>
                                            {n.isRead ? (n.actionPath ? "Open Destination" : "Read") : "Mark Read" + (n.actionPath ? " & Open" : "")}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </ModalDialog>
        </div>
    );
}
