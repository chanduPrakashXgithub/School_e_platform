import React, { useState } from "react";
import {
    Activity,
    BarChart3,
    BookMarked,
    BookOpen,
    Building2,
    FileCheck2,
    FolderOpen,
    GraduationCap,
    LayoutDashboard,
    Layers,
    LogOut,
    Megaphone,
    Menu,
    Radio,
    Settings,
    UploadCloud,
    UserCheck,
    X
} from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/authContextDef";

type CourseAdminNavGroup = "Overview" | "Curriculum & Content" | "Operations" | "System";

interface CourseAdminNavItem {
    to: string;
    label: string;
    icon: React.ReactNode;
    end: boolean;
    group: CourseAdminNavGroup;
}

const COURSE_ADMIN_NAV: CourseAdminNavItem[] = [
    { to: "/course-admin/dashboard", label: "Dashboard", icon: <LayoutDashboard size={17} />, end: true, group: "Overview" },
    { to: "/course-admin/academic", label: "Academic Management", icon: <Building2 size={17} />, end: false, group: "Overview" },
    { to: "/course-admin/courses", label: "Subjects & Curriculum", icon: <BookOpen size={17} />, end: false, group: "Curriculum & Content" },
    { to: "/course-admin/upload", label: "Upload Resources", icon: <UploadCloud size={17} />, end: false, group: "Curriculum & Content" },
    { to: "/course-admin/content-library", label: "Content Library", icon: <FolderOpen size={17} />, end: false, group: "Curriculum & Content" },
    { to: "/course-admin/processing-queue", label: "Processing Queue", icon: <Activity size={17} />, end: false, group: "Curriculum & Content" },
    { to: "/course-admin/lessons", label: "Lessons & Review", icon: <Layers size={17} />, end: false, group: "Curriculum & Content" },
    { to: "/course-admin/resources", label: "Legacy Reviews", icon: <FileCheck2 size={17} />, end: false, group: "Curriculum & Content" },
    { to: "/course-admin/teachers", label: "Teacher Assignments", icon: <UserCheck size={17} />, end: false, group: "Operations" },
    { to: "/course-admin/live-classes", label: "Live Classes", icon: <Radio size={17} />, end: false, group: "Operations" },
    { to: "/course-admin/enrollments", label: "Student Enrollments", icon: <GraduationCap size={17} />, end: false, group: "Operations" },
    { to: "/course-admin/analytics", label: "Reports & Analytics", icon: <BarChart3 size={17} />, end: false, group: "System" },
    { to: "/course-admin/announcements", label: "Notifications", icon: <Megaphone size={17} />, end: false, group: "System" },
    { to: "/course-admin/settings", label: "Settings", icon: <Settings size={17} />, end: false, group: "System" }
];

const NAV_GROUPS: CourseAdminNavGroup[] = ["Overview", "Curriculum & Content", "Operations", "System"];

const TITLES: Record<string, string> = {
    "/course-admin/dashboard": "Curriculum Operations Dashboard",
    "/course-admin/academic": "Academic Years, Classes & Sections",
    "/course-admin/courses": "Subjects & Curriculum Builder",
    "/course-admin/upload": "Content Ingestion Center",
    "/course-admin/content-library": "Approved Content Library",
    "/course-admin/processing-queue": "Content Processing Queue",
    "/course-admin/teachers": "Teacher Assignment Management",
    "/course-admin/lessons": "Lessons & Content Review",
    "/course-admin/resources": "Teacher Resource Review Queue",
    "/course-admin/live-classes": "Live Classroom Oversight",
    "/course-admin/enrollments": "Student Enrollment Oversight",
    "/course-admin/analytics": "Reports & Course Analytics",
    "/course-admin/announcements": "Announcements & Notifications",
    "/course-admin/settings": "Profile, Security & Audit Logs"
};

function getInitials(name: string | undefined): string {
    if (!name) return "CA";
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
}

export function CourseAdminLayout() {
    const { user, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);

    const pageTitle = Object.entries(TITLES).find(([prefix]) => location.pathname.startsWith(prefix))?.[1] ?? "Course Admin Portal";

    const handleLogout = async () => {
        await logout();
        navigate("/login", { replace: true });
    };

    const initials = getInitials(user?.name);

    return (
        <div className="app-shell">
            <div
                className={`sidebar-overlay ${mobileOpen ? "open" : ""}`}
                onClick={() => setMobileOpen(false)}
                aria-hidden="true"
            />

            <aside className={`sidebar sidebar-collapsible ${mobileOpen ? "open" : ""}`} aria-label="Course Admin Navigation">
                <div className="sidebar-brand">
                    <div className="sidebar-brand-mark" aria-hidden="true">
                        <BookMarked size={18} />
                    </div>
                    <div className="sidebar-expand-content" style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "#FFFFFF", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            Course Admin
                        </div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-on-navy-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            Curriculum & Content Ops
                        </div>
                    </div>
                    <button
                        type="button"
                        className="mobile-menu-btn btn btn-ghost btn-sm"
                        aria-label="Close menu"
                        onClick={() => setMobileOpen(false)}
                        style={{ color: "#FFFFFF" }}
                    >
                        <X size={18} />
                    </button>
                </div>

                <nav className="sidebar-nav">
                    {NAV_GROUPS.map((grp) => (
                        <React.Fragment key={grp}>
                            <div className="nav-section-label">
                                <span className="sidebar-expand-content">{grp}</span>
                            </div>
                            {COURSE_ADMIN_NAV.filter((item) => item.group === grp).map((item) => (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    end={item.end}
                                    title={item.label}
                                    aria-label={item.label}
                                    onClick={(e) => {
                                        setMobileOpen(false);
                                        e.currentTarget.blur();
                                    }}
                                    className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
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
                        <div
                            aria-hidden="true"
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
                            {initials}
                        </div>
                        <div className="sidebar-expand-content" style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontSize: "0.86rem", fontWeight: 600, color: "#FFFFFF", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {user?.name || "Course Admin"}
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
                        onClick={() => void handleLogout()}
                        className="btn btn-secondary btn-sm sidebar-signout-btn"
                        style={{ width: "100%", backgroundColor: "rgba(244,237,224,0.1)", borderColor: "rgba(244,237,224,0.2)", color: "#F4EDE0" }}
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
                            aria-label="Open menu"
                            onClick={() => setMobileOpen(true)}
                        >
                            <Menu size={18} />
                        </button>
                        <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: "1.02rem", fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {pageTitle}
                            </div>
                            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {user?.schoolCode ? `School: ${user.schoolCode}` : "Course Administration"} · Role: Course Admin
                            </div>
                        </div>
                    </div>

                    <div className="topbar-actions">
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <div
                                aria-hidden="true"
                                style={{
                                    width: "34px",
                                    height: "34px",
                                    borderRadius: "999px",
                                    backgroundColor: "var(--brand-navy)",
                                    color: "var(--brand-cream)",
                                    display: "grid",
                                    placeItems: "center",
                                    fontWeight: 700,
                                    fontSize: "0.82rem",
                                    flexShrink: 0
                                }}
                            >
                                {initials}
                            </div>
                            <div style={{ lineHeight: 1.2 }}>
                                <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>{user?.name || "Course Admin"}</div>
                                <div className="text-muted" style={{ fontSize: "0.76rem" }}>{user?.email}</div>
                            </div>
                        </div>
                    </div>
                </header>

                <main className="page-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
