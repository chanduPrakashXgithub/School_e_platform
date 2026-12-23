import { useState } from "react";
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

const COURSE_ADMIN_NAV = [
    { to: "/course-admin/dashboard", label: "Dashboard", icon: <LayoutDashboard size={17} />, end: true },
    { to: "/course-admin/academic", label: "Academic Management", icon: <Building2 size={17} />, end: false },
    { to: "/course-admin/courses", label: "Subjects & Curriculum", icon: <BookOpen size={17} />, end: false },
    { to: "/course-admin/upload", label: "Upload Resources", icon: <UploadCloud size={17} />, end: false },
    { to: "/course-admin/content-library", label: "Content Library", icon: <FolderOpen size={17} />, end: false },
    { to: "/course-admin/processing-queue", label: "Processing Queue", icon: <Activity size={17} />, end: false },
    { to: "/course-admin/teachers", label: "Teacher Assignments", icon: <UserCheck size={17} />, end: false },
    { to: "/course-admin/lessons", label: "Lessons & Review", icon: <Layers size={17} />, end: false },
    { to: "/course-admin/resources", label: "Legacy Reviews", icon: <FileCheck2 size={17} />, end: false },
    { to: "/course-admin/live-classes", label: "Live Classes", icon: <Radio size={17} />, end: false },
    { to: "/course-admin/enrollments", label: "Student Enrollments", icon: <GraduationCap size={17} />, end: false },
    { to: "/course-admin/analytics", label: "Reports & Analytics", icon: <BarChart3 size={17} />, end: false },
    { to: "/course-admin/announcements", label: "Notifications", icon: <Megaphone size={17} />, end: false },
    { to: "/course-admin/settings", label: "Settings", icon: <Settings size={17} />, end: false }
];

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

    return (
        <div className="app-shell">
            <aside className={`sidebar${mobileOpen ? " open" : ""}`} aria-label="Course Admin Navigation">
                <div className="sidebar-brand">
                    <div className="sidebar-brand-mark" aria-hidden="true">
                        <BookMarked size={18} />
                    </div>
                    <div className="sidebar-brand-text">
                        <strong>Course Admin</strong>
                        <span>Curriculum & Content Ops</span>
                    </div>
                    <button
                        type="button"
                        className="mobile-menu-btn"
                        aria-label="Close menu"
                        onClick={() => setMobileOpen(false)}
                        style={{ marginLeft: "auto", color: "var(--text-on-navy)" }}
                    >
                        <X size={20} />
                    </button>
                </div>

                <nav className="sidebar-nav">
                    {COURSE_ADMIN_NAV.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            onClick={() => setMobileOpen(false)}
                            className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
                        >
                            {item.icon}
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <button
                        type="button"
                        onClick={() => void handleLogout()}
                        className="sidebar-link"
                        style={{ width: "100%", border: "none", background: "transparent", cursor: "pointer", textAlign: "left" }}
                    >
                        <LogOut size={17} />
                        <span>Sign Out</span>
                    </button>
                </div>
            </aside>

            {mobileOpen ? (
                <div
                    role="presentation"
                    onClick={() => setMobileOpen(false)}
                    style={{ position: "fixed", inset: 0, background: "rgba(10,16,30,0.45)", zIndex: 35 }}
                />
            ) : null}

            <div className="main-area">
                <header className="topbar">
                    <div className="topbar-left">
                        <button type="button" className="mobile-menu-btn" aria-label="Open menu" onClick={() => setMobileOpen(true)}>
                            <Menu size={20} />
                        </button>
                        <div>
                            <div className="topbar-title">{pageTitle}</div>
                            <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                                {user?.schoolCode ? `School: ${user.schoolCode}` : "Course Administration"} · Role: Course Admin
                            </div>
                        </div>
                    </div>

                    <div className="topbar-right">
                        <div className="row-wrap" style={{ gap: "10px" }}>
                            <div
                                aria-hidden="true"
                                style={{
                                    width: "34px", height: "34px", borderRadius: "999px",
                                    backgroundColor: "var(--brand-navy)", color: "var(--brand-cream)",
                                    display: "grid", placeItems: "center", fontWeight: 700, fontSize: "0.82rem"
                                }}
                            >
                                {getInitials(user?.name)}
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
