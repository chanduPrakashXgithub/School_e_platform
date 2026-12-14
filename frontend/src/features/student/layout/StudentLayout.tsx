import { useState } from "react";
import {
    Bell,
    BookOpen,
    CalendarDays,
    ClipboardCheck,
    Home,
    LogOut,
    Menu,
    Radio,
    TrendingUp,
    UserRound,
    X
} from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/authContextDef";

const STUDENT_NAV_ITEMS = [
    { to: "/student/dashboard", label: "Home", icon: <Home size={18} />, end: true },
    { to: "/student/learning", label: "My Learning", icon: <BookOpen size={18} />, end: false },
    { to: "/student/assessments", label: "Assessments", icon: <ClipboardCheck size={18} />, end: false },
    { to: "/student/timetable", label: "Timetable", icon: <CalendarDays size={18} />, end: false },
    { to: "/student/live-classroom", label: "Live Classes", icon: <Radio size={18} />, end: false },
    { to: "/student/progress", label: "My Progress", icon: <TrendingUp size={18} />, end: false },
    { to: "/student/notifications", label: "Notifications", icon: <Bell size={18} />, end: false },
    { to: "/student/profile", label: "Profile & Settings", icon: <UserRound size={18} />, end: false }
];

const ROUTE_TITLES = [
    { prefix: "/student/dashboard", title: "Home", subtitle: "Your learning day starts here" },
    { prefix: "/student/learning", title: "My Learning", subtitle: "Explore your subjects and lessons" },
    { prefix: "/student/assessments", title: "Assessments", subtitle: "Prepare, attempt and review your work" },
    { prefix: "/student/timetable", title: "Timetable", subtitle: "Your classes and school schedule" },
    { prefix: "/student/live-classroom", title: "Live Classes", subtitle: "Join your scheduled classroom sessions" },
    { prefix: "/student/progress", title: "My Progress", subtitle: "Understand what you are learning" },
    { prefix: "/student/notifications", title: "Notifications", subtitle: "School updates and learning alerts" },
    { prefix: "/student/profile", title: "Profile & Settings", subtitle: "Your account and preferences" }
];

export function StudentLayout() {
    const { user, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const routeMeta = ROUTE_TITLES.find((item) => location.pathname.startsWith(item.prefix)) ?? {
        title: "Student Portal",
        subtitle: "Your learning workspace"
    };

    const initials = (user?.name || "S")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || "")
        .join("");

    const signOut = async () => {
        await logout();
        navigate("/login", { replace: true });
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

            <aside className={"student-sidebar" + (sidebarOpen ? " open" : "")} aria-label="Student portal navigation">
                <div className="student-brand">
                    <div className="student-brand-mark" aria-hidden="true">SL</div>
                    <div className="student-brand-copy">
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

                <div className="student-nav-label">YOUR WORKSPACE</div>
                <nav className="student-nav">
                    {STUDENT_NAV_ITEMS.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            className={({ isActive }) => "student-nav-link" + (isActive ? " active" : "")}
                            onClick={() => setSidebarOpen(false)}
                        >
                            {item.icon}
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="student-sidebar-footer">
                    <div className="student-user-card">
                        <div className="student-avatar" aria-hidden="true">{initials || "S"}</div>
                        <div className="student-user-copy">
                            <strong>{user?.name || "Student"}</strong>
                            <span>{user?.email}</span>
                        </div>
                    </div>
                    <button type="button" className="student-signout" onClick={() => void signOut()}>
                        <LogOut size={16} /> Sign out
                    </button>
                </div>
            </aside>

            <div className="student-main">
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
                    <div className="student-topbar-account">
                        <div className="student-avatar student-avatar-small" aria-hidden="true">{initials || "S"}</div>
                        <span>{user?.name?.split(/\\s+/)[0] || "Student"}</span>
                    </div>
                </header>

                <main className="student-page-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
