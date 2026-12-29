import React, { useCallback, useEffect, useState } from "react";
import {
    Bell,
    BookOpen,
    CalendarDays,
    CheckCheck,
    ClipboardCheck,
    Home,
    LogOut,
    Menu,
    Radio,
    Search,
    TrendingUp,
    UserRound,
    X
} from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { resolveApiUrl } from "../../../shared/api/client";
import { useRealtimeSocket } from "../../../shared/hooks/useRealtimeSocket";
import { ModalDialog, StatusBadge } from "../../../shared/components/StateViews";
import type { NotificationItem } from "../../../shared/types/api";
import { useAuth } from "../../auth/authContextDef";
import { usePreferences } from "../../preferences/preferencesContextDef";
import { studentNotificationsApi } from "../api/student-notifications.api";
import { studentProfileApi } from "../api/student-profile.api";
import { getStudentInitials, resolveSafeStudentActionPath } from "../utils/student-helpers";

const STUDENT_NAV_ITEMS = [
    { to: "/student/dashboard", label: "Dashboard", icon: <Home size={18} />, end: true },
    { to: "/student/learning", label: "My Learning", icon: <BookOpen size={18} />, end: false },
    { to: "/student/assessments", label: "Assessments", icon: <ClipboardCheck size={18} />, end: false },
    { to: "/student/timetable", label: "Timetable", icon: <CalendarDays size={18} />, end: false },
    { to: "/student/live-classroom", label: "Live Classes", icon: <Radio size={18} />, end: false },
    { to: "/student/progress", label: "My Progress", icon: <TrendingUp size={18} />, end: false },
    { to: "/student/notifications", label: "Notifications", icon: <Bell size={18} />, end: false },
    { to: "/student/profile", label: "Profile & Settings", icon: <UserRound size={18} />, end: false }
];

const ROUTE_TITLES = [
    { prefix: "/student/dashboard", title: "Dashboard", subtitle: "Your learning day starts here" },
    { prefix: "/student/learning", title: "My Learning", subtitle: "Explore enrolled subjects, chapters, and published lessons" },
    { prefix: "/student/lessons", title: "Lesson Player", subtitle: "Interactive published lesson workspace" },
    { prefix: "/student/assessments", title: "Assessments", subtitle: "Prepare, attempt, and review released work" },
    { prefix: "/student/attempts", title: "Assessment Attempt", subtitle: "Distraction-free assessment workspace" },
    { prefix: "/student/timetable", title: "Timetable", subtitle: "Your section classes and school schedule" },
    { prefix: "/student/live-classroom", title: "Live Classes", subtitle: "Join eligible classroom sessions and activities" },
    { prefix: "/student/progress", title: "My Progress", subtitle: "Track lessons completed and released assessment mastery" },
    { prefix: "/student/notifications", title: "Notifications", subtitle: "School announcements and personal learning updates" },
    { prefix: "/student/profile", title: "Profile & Settings", subtitle: "Your academic identity, preferences, and security" }
];

export function StudentLayout() {
    const { user, logout } = useAuth();
    const { formatTime } = usePreferences();
    const location = useLocation();
    const navigate = useNavigate();

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [searchText, setSearchText] = useState("");
    const [unreadCount, setUnreadCount] = useState(0);
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
    const [notifModalOpen, setNotifModalOpen] = useState(false);
    const [recentNotifs, setRecentNotifs] = useState<NotificationItem[]>([]);
    const [notifLoading, setNotifLoading] = useState(false);

    const routeMeta = ROUTE_TITLES.find((item) => location.pathname.startsWith(item.prefix)) ?? {
        title: "Student Portal",
        subtitle: "Your learning workspace"
    };

    const initials = getStudentInitials(user?.name);
    const firstName = user?.name?.split(/\s+/)[0] || "Student";

    const refreshUnreadCount = useCallback(async () => {
        try {
            const res = await studentNotificationsApi.getUnreadCount();
            setUnreadCount(Number(res.unreadCount ?? 0));
        } catch {
            // Keep prior badge count silently if endpoint is unavailable
        }
    }, []);

    useEffect(() => {
        void refreshUnreadCount();
        studentProfileApi.getProfile()
            .then((prof) => {
                setAvatarUrl(prof.profile?.avatar?.downloadUrl ? resolveApiUrl(prof.profile.avatar.downloadUrl) : null);
            })
            .catch(() => {
                // Avatar optional
            });
    }, [refreshUnreadCount]);

    useEffect(() => {
        const handler = (event: Event) => {
            const custom = event as CustomEvent<{ unreadCount?: number; avatarUrl?: string | null } | undefined>;
            if (typeof custom.detail?.unreadCount === "number") {
                setUnreadCount(custom.detail.unreadCount);
            } else {
                void refreshUnreadCount();
            }
            if (custom.detail && "avatarUrl" in custom.detail) {
                setAvatarUrl(custom.detail.avatarUrl ?? null);
            }
        };
        window.addEventListener("student:notifications-changed", handler);
        window.addEventListener("student:profile-changed", handler);
        return () => {
            window.removeEventListener("student:notifications-changed", handler);
            window.removeEventListener("student:profile-changed", handler);
        };
    }, [refreshUnreadCount]);

    // Subscribe to real-time /ws/notifications for unread badge sync
    useRealtimeSocket({
        path: "/ws/notifications",
        onMessage: (evt) => {
            try {
                const msg = JSON.parse(String(evt.data));
                if (msg?.eventType === "NOTIFICATION.SYNC" && typeof msg.payload?.unreadCount === "number") {
                    setUnreadCount(msg.payload.unreadCount);
                } else if (msg?.eventType === "NOTIFICATION.CREATED") {
                    setUnreadCount((prev) => prev + 1);
                    window.dispatchEvent(new CustomEvent("student:notifications-changed", { detail: { notification: msg.payload ?? msg.notification } }));
                }
            } catch {
                // Ignore malformed WS payloads
            }
        }
    });

    const openNotificationDrawer = async () => {
        setNotifModalOpen(true);
        setNotifLoading(true);
        try {
            const res = await studentNotificationsApi.listNotifications({ status: "ALL", page: 1, limit: 8 });
            setRecentNotifs(res.items ?? []);
            if (typeof res.unreadCount === "number") {
                setUnreadCount(res.unreadCount);
            }
        } catch {
            setRecentNotifs([]);
        } finally {
            setNotifLoading(false);
        }
    };

    const handleQuickMarkRead = async (item: NotificationItem) => {
        try {
            if (!item.isRead) {
                const res = await studentNotificationsApi.markRead(item.id);
                setUnreadCount(res.unreadCount);
                setRecentNotifs((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
                window.dispatchEvent(new CustomEvent("student:notifications-changed", { detail: { unreadCount: res.unreadCount } }));
            }
            const dest = resolveSafeStudentActionPath(item.actionPath, item.sourceType, item.sourceId);
            setNotifModalOpen(false);
            if (dest) {
                navigate(dest);
            } else {
                navigate("/student/notifications");
            }
        } catch {
            // Preserve unread UI state when API fails
        }
    };

    const handleMarkAllReadQuick = async () => {
        try {
            const res = await studentNotificationsApi.markAllRead();
            setUnreadCount(res.unreadCount);
            setRecentNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
            window.dispatchEvent(new CustomEvent("student:notifications-changed", { detail: { unreadCount: res.unreadCount } }));
        } catch {
            // Ignore failed action
        }
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const q = searchText.trim();
        navigate(q ? `/student/learning?search=${encodeURIComponent(q)}` : "/student/learning");
    };

    const signOut = async () => {
        await logout();
        navigate("/login", { replace: true });
    };

    const renderAvatar = (small = false) => {
        const cls = small ? "student-avatar student-avatar-small" : "student-avatar";
        if (avatarUrl) {
            return <img src={avatarUrl} alt="" className={`${cls} student-avatar-img`} />;
        }
        return (
            <div className={cls} aria-hidden="true">
                {initials}
            </div>
        );
    };

    return (
        <div className="student-shell">
            <button
                type="button"
                className={"student-sidebar-overlay" + (sidebarOpen ? " open" : "")}
                aria-label="Close student navigation"
                tabIndex={sidebarOpen ? 0 : -1}
                onClick={() => setSidebarOpen(false)}
            />

            <aside className={"student-sidebar student-sidebar-collapsible" + (sidebarOpen ? " open" : "")} aria-label="Student portal navigation">
                <div className="student-brand">
                    <div className="student-brand-mark" aria-hidden="true">SL</div>
                    <div className="student-brand-copy sidebar-expand-content">
                        <strong>Student Portal</strong>
                        <span>{user?.schoolCode || ("School #" + (user?.schoolId || "—"))}</span>
                    </div>
                    <button
                        type="button"
                        className="student-mobile-close"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Close navigation"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="student-nav-label">
                    <span className="sidebar-expand-content">YOUR WORKSPACE</span>
                </div>
                <nav className="student-nav">
                    {STUDENT_NAV_ITEMS.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            title={item.label}
                            aria-label={item.label}
                            className={({ isActive }) => "student-nav-link" + (isActive ? " active" : "")}
                            onClick={(e) => {
                                setSidebarOpen(false);
                                e.currentTarget.blur();
                            }}
                        >
                            <span className="nav-link-icon" aria-hidden="true">{item.icon}</span>
                            <span className="nav-link-label sidebar-expand-content">{item.label}</span>
                            {item.to === "/student/notifications" && unreadCount > 0 ? (
                                <span className="student-nav-badge" aria-label={`${unreadCount} unread notifications`}>
                                    {unreadCount > 99 ? "99+" : unreadCount}
                                </span>
                            ) : null}
                        </NavLink>
                    ))}
                </nav>

                <div className="student-sidebar-footer">
                    <div className="student-user-card">
                        {renderAvatar(false)}
                        <div className="student-user-copy sidebar-expand-content">
                            <strong>{user?.name || "Student"}</strong>
                            <span>{user?.email}</span>
                        </div>
                    </div>
                    <button
                        type="button"
                        title="Sign out"
                        aria-label="Sign out"
                        className="student-signout"
                        onClick={() => void signOut()}
                    >
                        <LogOut size={16} aria-hidden="true" />
                        <span className="sidebar-expand-content">Sign out</span>
                    </button>
                </div>
            </aside>

            <div className="student-main student-main-with-collapsed-sidebar">
                <header className="student-topbar">
                    <div className="student-topbar-heading">
                        <button
                            type="button"
                            className="student-menu-button"
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Open navigation menu"
                        >
                            <Menu size={19} />
                        </button>
                        <div>
                            <span className="student-eyebrow">STUDENT WORKSPACE</span>
                            <h1>{routeMeta.title}</h1>
                            <p>{routeMeta.subtitle}</p>
                        </div>
                    </div>

                    <div className="student-topbar-actions">
                        <form onSubmit={handleSearchSubmit} className="student-topbar-search-form" role="search">
                            <Search size={15} className="student-search-icon" aria-hidden="true" />
                            <input
                                type="search"
                                className="input student-topbar-search"
                                placeholder="Search lessons..."
                                aria-label="Search published lessons"
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                            />
                        </form>

                        <button
                            type="button"
                            className="btn btn-secondary btn-sm student-bell-btn"
                            aria-label="Open notifications"
                            onClick={() => void openNotificationDrawer()}
                        >
                            <Bell size={16} aria-hidden="true" />
                            {unreadCount > 0 ? (
                                <span className="student-bell-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>
                            ) : null}
                        </button>

                        <button
                            type="button"
                            className="btn btn-ghost btn-sm student-topbar-account"
                            onClick={() => navigate("/student/profile")}
                            aria-label="Open profile and settings"
                        >
                            {renderAvatar(true)}
                            <span>{firstName}</span>
                        </button>
                    </div>
                </header>

                <main className="student-page-content">
                    <Outlet />
                </main>
            </div>

            <ModalDialog
                open={notifModalOpen}
                title={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
                onClose={() => setNotifModalOpen(false)}
                maxWidth="540px"
            >
                <div className="stack-md">
                    <div className="row-between">
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={unreadCount === 0}
                            onClick={() => void handleMarkAllReadQuick()}
                        >
                            <CheckCheck size={14} /> Mark all read
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                                setNotifModalOpen(false);
                                navigate("/student/notifications");
                            }}
                        >
                            Open Notifications Center
                        </button>
                    </div>

                    {notifLoading ? (
                        <p className="card-subtitle">Loading recent alerts...</p>
                    ) : recentNotifs.length === 0 ? (
                        <p className="card-subtitle">You have no notifications yet.</p>
                    ) : (
                        <div className="stack-sm">
                            {recentNotifs.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => void handleQuickMarkRead(item)}
                                    className="card"
                                    style={{
                                        textAlign: "left",
                                        padding: "12px 14px",
                                        borderColor: item.isRead ? "var(--border-subtle)" : "var(--brand-coral)"
                                    }}
                                >
                                    <div className="row-between">
                                        <strong style={{ fontSize: "0.9rem" }}>{item.title}</strong>
                                        <StatusBadge status={item.isRead ? "READ" : "PRIORITY"} tone={item.isRead ? "neutral" : "coral"} />
                                    </div>
                                    <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                                        {item.body}
                                    </p>
                                    <span style={{ display: "block", marginTop: "6px", fontSize: "0.74rem", color: "var(--text-muted)" }}>
                                        {item.category} · {formatTime(item.createdAt)}
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </ModalDialog>
        </div>
    );
}
