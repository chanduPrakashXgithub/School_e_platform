import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ArrowRight,
    Bell,
    BookOpen,
    CalendarDays,
    CheckCircle2,
    ClipboardCheck,
    PlayCircle,
    Radio,
    RefreshCw,
    Sparkles,
    TrendingUp
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    StatusBadge,
    UnavailableNotice
} from "../../../shared/components/StateViews";
import type { StudentDashboardData, StudentDashboardWidgetKey } from "../../../shared/types/api";
import { useAuth } from "../../auth/authContextDef";
import { usePreferences } from "../../preferences/preferencesContextDef";
import { studentDashboardApi } from "../api/student-dashboard.api";
import { formatErrorMessage, getTimeGreeting, resolveSafeStudentActionPath } from "../utils/student-helpers";

export function StudentDashboardPage() {
    const { user } = useAuth();
    const { preferences, schoolTimezone, formatDate, formatTime } = usePreferences();
    const navigate = useNavigate();

    const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<{ message: string; code?: string } | null>(null);

    const loadDashboard = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await studentDashboardApi.getDashboard({ upcomingDays: 7 });
            setDashboard(data);
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to load your student dashboard right now."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadDashboard();
    }, [loadDashboard]);

    const visibleWidgets = useMemo(() => {
        const list = preferences["student.dashboard.widgets"]?.visibleWidgets;
        return new Set<StudentDashboardWidgetKey>(
            list && list.length > 0
                ? list
                : [
                    "ENROLLED_SUBJECTS",
                    "CONTINUE_LEARNING",
                    "TODAY_CLASSES",
                    "UPCOMING_CLASSES",
                    "UPCOMING_ASSESSMENTS",
                    "LIVE_SESSIONS",
                    "RECENT_NOTIFICATIONS",
                    "PROGRESS_SUMMARY"
                ]
        );
    }, [preferences]);

    const activeTz = dashboard?.schoolTimezone || schoolTimezone;
    const greeting = getTimeGreeting(activeTz);
    const displayName =
        dashboard?.student.preferredName ||
        dashboard?.student.name ||
        user?.name ||
        "Student";
    const firstName = displayName.split(/\s+/)[0] || "Student";

    if (loading && !dashboard) {
        return (
            <div className="student-dashboard">
                <div className="card">
                    <LoadingSkeleton rows={4} height={24} />
                </div>
                <div className="kpi-grid">
                    <div className="card"><LoadingSkeleton rows={2} height={22} /></div>
                    <div className="card"><LoadingSkeleton rows={2} height={22} /></div>
                    <div className="card"><LoadingSkeleton rows={2} height={22} /></div>
                    <div className="card"><LoadingSkeleton rows={2} height={22} /></div>
                </div>
            </div>
        );
    }

    if (error && !dashboard) {
        return (
            <div className="stack-md">
                <ErrorBanner title="Student Dashboard Unavailable" message={error.message} code={error.code} onRetry={() => void loadDashboard()} />
            </div>
        );
    }

    const activeEnrollment = dashboard?.activeEnrollment ?? null;
    const enrolledSubjects = dashboard?.enrolledSubjects ?? [];
    const todayClasses = dashboard?.todayClasses ?? [];
    const upcomingClasses = dashboard?.upcomingClasses ?? [];
    const upcomingAssessments = dashboard?.upcomingAssessments ?? [];
    const liveSessions = dashboard?.liveSessions ?? [];
    const recentNotifications = dashboard?.recentNotifications ?? [];
    const continueLearning = dashboard?.continueLearning ?? null;
    const progressSummary = dashboard?.progressSummary;

    return (
        <div className="student-dashboard">
            {/* Welcome Hero */}
            <section className="student-welcome-card">
                <div className="student-welcome-copy">
                    <span className="student-welcome-kicker">
                        <Sparkles size={15} aria-hidden="true" />{" "}
                        {activeEnrollment
                            ? `${activeEnrollment.className} · Section ${activeEnrollment.sectionName} · ${activeEnrollment.academicYearName}`
                            : "STUDENT PORTAL"}
                    </span>
                    <h2>{greeting}, {firstName}!</h2>
                    <p>
                        {activeEnrollment
                            ? `Stay on track with your ${enrolledSubjects.length} enrolled subject${enrolledSubjects.length === 1 ? "" : "s"}, scheduled classes, and assessments for ${formatDate(dashboard?.date, activeTz)}.`
                            : "You do not currently have an active class enrollment assigned. Check previous revision courses or contact your school administrator."}
                    </p>
                    <div className="row-wrap" style={{ marginTop: "16px" }}>
                        {continueLearning ? (
                            <Link className="btn btn-accent btn-sm" to={`/student/lessons/${continueLearning.lessonId}`}>
                                <PlayCircle size={15} aria-hidden="true" /> Resume: {continueLearning.title}
                            </Link>
                        ) : (
                            <Link className="btn btn-accent btn-sm" to="/student/learning">
                                <BookOpen size={15} aria-hidden="true" /> Browse My Learning
                            </Link>
                        )}
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => void loadDashboard()}
                            disabled={loading}
                        >
                            <RefreshCw size={14} aria-hidden="true" /> {loading ? "Refreshing..." : "Refresh"}
                        </button>
                    </div>
                </div>
                <div className="student-welcome-art" aria-hidden="true">
                    <div className="student-art-book"><BookOpen size={42} /></div>
                    <span className="student-art-dot dot-one" />
                    <span className="student-art-dot dot-two" />
                    <span className="student-art-dot dot-three" />
                </div>
            </section>

            {/* Explicit No Active Enrollment Notice */}
            {dashboard?.accessStatus === "NO_ACTIVE_ENROLLMENT" ? (
                <UnavailableNotice
                    label="Active Enrollment"
                    reason="No active enrollment record is assigned for the current academic year. Live classes and current-term schedules are hidden, while eligible revision content remains accessible in My Learning."
                />
            ) : null}

            {/* KPI Summary Cards */}
            <section className="kpi-grid" aria-label="Learning summary metrics">
                <div className="card">
                    <div className="row-between">
                        <span className="card-subtitle">Enrolled Subjects</span>
                        <BookOpen size={16} style={{ color: "var(--brand-coral-text)" }} aria-hidden="true" />
                    </div>
                    <div className="kpi-value" style={{ marginTop: "6px" }}>
                        {dashboard?.sources.learning === "UNAVAILABLE" ? "—" : enrolledSubjects.length}
                    </div>
                    <span className="card-subtitle">
                        {activeEnrollment ? `Section ${activeEnrollment.sectionName}` : "No active section"}
                    </span>
                </div>

                <div className="card">
                    <div className="row-between">
                        <span className="card-subtitle">Completed Lessons</span>
                        <CheckCircle2 size={16} style={{ color: "var(--status-success-text)" }} aria-hidden="true" />
                    </div>
                    <div className="kpi-value" style={{ marginTop: "6px" }}>
                        {progressSummary?.completedLessonsCount ?? "—"}
                    </div>
                    <span className="card-subtitle">
                        {progressSummary?.inProgressLessonsCount ?? 0} in progress
                    </span>
                </div>

                <div className="card">
                    <div className="row-between">
                        <span className="card-subtitle">Upcoming Assessments</span>
                        <ClipboardCheck size={16} style={{ color: "var(--brand-navy)" }} aria-hidden="true" />
                    </div>
                    <div className="kpi-value" style={{ marginTop: "6px" }}>
                        {dashboard?.sources.assessments === "UNAVAILABLE" ? "—" : upcomingAssessments.length}
                    </div>
                    <span className="card-subtitle">Active &amp; scheduled</span>
                </div>

                <div className="card">
                    <div className="row-between">
                        <span className="card-subtitle">Classes Today</span>
                        <CalendarDays size={16} style={{ color: "var(--brand-navy)" }} aria-hidden="true" />
                    </div>
                    <div className="kpi-value" style={{ marginTop: "6px" }}>
                        {dashboard?.sources.timetable === "UNAVAILABLE" ? "—" : todayClasses.length}
                    </div>
                    <span className="card-subtitle">{upcomingClasses.length} upcoming ahead</span>
                </div>

                <div className="card">
                    <div className="row-between">
                        <span className="card-subtitle">Unread Alerts</span>
                        <Bell size={16} style={{ color: "var(--brand-coral-text)" }} aria-hidden="true" />
                    </div>
                    <div className="kpi-value" style={{ marginTop: "6px" }}>
                        {dashboard?.unreadNotificationsCount ?? "—"}
                    </div>
                    <span className="card-subtitle">Personal &amp; school updates</span>
                </div>

                <div className="card">
                    <div className="row-between">
                        <span className="card-subtitle">Released Assessment Avg</span>
                        <TrendingUp size={16} style={{ color: "var(--brand-navy)" }} aria-hidden="true" />
                    </div>
                    <div className="kpi-value" style={{ marginTop: "6px", fontSize: "1.45rem" }}>
                        {progressSummary?.releasedAssessmentsAverage !== null && progressSummary?.releasedAssessmentsAverage !== undefined
                            ? `${progressSummary.releasedAssessmentsAverage}%`
                            : "Not assessed"}
                    </div>
                    <span className="card-subtitle">
                        {progressSummary?.releasedAssessmentsCount ?? 0} released result(s)
                    </span>
                </div>
            </section>

            <div className="dashboard-main-grid">
                {/* Primary Left Column */}
                <div className="stack-lg">
                    {/* Continue Learning */}
                    {visibleWidgets.has("CONTINUE_LEARNING") ? (
                        <section className="card" aria-labelledby="dash-continue-learning">
                            <div className="card-header">
                                <div>
                                    <h2 id="dash-continue-learning" className="card-title">Continue Learning</h2>
                                    <p className="card-subtitle">Pick up from your most recent published lesson</p>
                                </div>
                                <Link className="btn btn-secondary btn-sm" to="/student/learning">
                                    All Subjects <ArrowRight size={14} aria-hidden="true" />
                                </Link>
                            </div>
                            {dashboard?.sources.learning === "UNAVAILABLE" ? (
                                <UnavailableNotice label="Learning Resume" reason="Unable to load resume activity right now." onRetry={() => void loadDashboard()} />
                            ) : continueLearning ? (
                                <div className="card-elevated stack-sm" style={{ padding: "14px 16px" }}>
                                    <div className="row-between">
                                        <div>
                                            <span className="badge badge-neutral">{continueLearning.subjectName}</span>
                                            <h3 style={{ margin: "6px 0 2px", fontSize: "1rem" }}>{continueLearning.title}</h3>
                                        </div>
                                        <StatusBadge status={continueLearning.progressState} />
                                    </div>
                                    <div className="student-progress-track" aria-label={`Lesson progress ${continueLearning.completionPercentage}%`}>
                                        <div
                                            className="student-progress-fill accent"
                                            style={{ width: `${continueLearning.completionPercentage}%` }}
                                        />
                                    </div>
                                    <div className="row-between">
                                        <span className="card-subtitle">
                                            {continueLearning.completionPercentage}% completed
                                            {continueLearning.lastActivityAt ? ` · Last active ${formatDate(continueLearning.lastActivityAt, activeTz)}` : ""}
                                        </span>
                                        <Link className="btn btn-primary btn-sm" to={`/student/lessons/${continueLearning.lessonId}`}>
                                            Continue Lesson <ArrowRight size={14} aria-hidden="true" />
                                        </Link>
                                    </div>
                                </div>
                            ) : (
                                <EmptyState
                                    title="No lessons in progress"
                                    description="Open any enrolled subject to start reading and tracking lesson stages."
                                    action={<Link className="btn btn-primary btn-sm" to="/student/learning">Explore My Learning</Link>}
                                />
                            )}
                        </section>
                    ) : null}

                    {/* Enrolled Subjects */}
                    {visibleWidgets.has("ENROLLED_SUBJECTS") ? (
                        <section className="card" aria-labelledby="dash-subjects">
                            <div className="card-header">
                                <div>
                                    <h2 id="dash-subjects" className="card-title">My Enrolled Subjects</h2>
                                    <p className="card-subtitle">Subjects available in your current enrollment scope</p>
                                </div>
                                <Link className="btn btn-ghost btn-sm" to="/student/learning">
                                    Open My Learning <ArrowRight size={14} aria-hidden="true" />
                                </Link>
                            </div>
                            {dashboard?.sources.learning === "UNAVAILABLE" ? (
                                <UnavailableNotice label="Enrolled Subjects" reason="Subject catalogue temporarily unavailable." onRetry={() => void loadDashboard()} />
                            ) : enrolledSubjects.length === 0 ? (
                                <EmptyState
                                    title="No published subjects yet"
                                    description="Published lessons for your enrolled section will appear here as teachers publish them."
                                />
                            ) : (
                                <div className="grid-2">
                                    {enrolledSubjects.map((sub) => {
                                        const pct = sub.publishedLessonCount > 0
                                            ? Math.round((sub.completedLessonsCount / sub.publishedLessonCount) * 100)
                                            : 0;
                                        return (
                                            <Link
                                                key={sub.subjectId}
                                                to={`/student/learning/subjects/${sub.subjectId}`}
                                                className="card-elevated stack-sm"
                                                style={{ display: "flex", padding: "14px 16px" }}
                                            >
                                                <div className="row-between">
                                                    <span className="badge badge-navy">{sub.code}</span>
                                                    <span className="card-subtitle">{sub.publishedLessonCount} lessons</span>
                                                </div>
                                                <strong style={{ fontSize: "0.98rem" }}>{sub.name}</strong>
                                                <div className="student-progress-track">
                                                    <div className="student-progress-fill" style={{ width: `${pct}%` }} />
                                                </div>
                                                <div className="row-between" style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                                                    <span>{sub.completedLessonsCount}/{sub.publishedLessonCount} completed</span>
                                                    <span>{sub.topicCount} topics</span>
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    ) : null}

                    {/* Today's & Upcoming Schedule */}
                    {visibleWidgets.has("TODAY_CLASSES") || visibleWidgets.has("UPCOMING_CLASSES") ? (
                        <section className="card" aria-labelledby="dash-schedule">
                            <div className="card-header">
                                <div>
                                    <h2 id="dash-schedule" className="card-title">Today &amp; Upcoming Classes</h2>
                                    <p className="card-subtitle">Section timetable in {activeTz}</p>
                                </div>
                                <Link className="btn btn-secondary btn-sm" to="/student/timetable">
                                    Full Timetable <ArrowRight size={14} aria-hidden="true" />
                                </Link>
                            </div>
                            {dashboard?.sources.timetable === "UNAVAILABLE" ? (
                                <UnavailableNotice label="Timetable" reason="Schedule service unavailable right now." onRetry={() => void loadDashboard()} />
                            ) : todayClasses.length === 0 && upcomingClasses.length === 0 ? (
                                <EmptyState
                                    title="No scheduled classes in this window"
                                    description="Check the full weekly or monthly timetable for upcoming periods and school events."
                                />
                            ) : (
                                <div className="stack-sm">
                                    {[...todayClasses, ...upcomingClasses].slice(0, 6).map((occ) => (
                                        <div key={occ.occurrenceId} className="card-elevated row-between" style={{ padding: "11px 14px", flexWrap: "wrap" }}>
                                            <div>
                                                <div className="row-wrap" style={{ gap: "8px" }}>
                                                    <strong>{occ.subjectName}</strong>
                                                    <StatusBadge status={occ.scheduleStatus} />
                                                </div>
                                                <span className="card-subtitle">
                                                    {formatDate(occ.date, occ.timezone)} · {formatTime(occ.startsAt, occ.timezone)}–{formatTime(occ.endsAt, occ.timezone)}
                                                    {occ.teacherName ? ` · ${occ.teacherName}` : ""}
                                                    {occ.room ? ` · Room ${occ.room}` : ""}
                                                </span>
                                            </div>
                                            {occ.liveSessionId ? (
                                                <Link className="btn btn-accent btn-sm" to="/student/live-classroom">Live Class</Link>
                                            ) : occ.lessonId ? (
                                                <Link className="btn btn-secondary btn-sm" to={`/student/lessons/${occ.lessonId}`}>View Lesson</Link>
                                            ) : null}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    ) : null}
                </div>

                {/* Right Secondary Column */}
                <div className="stack-lg">
                    {/* Upcoming Assessments */}
                    {visibleWidgets.has("UPCOMING_ASSESSMENTS") ? (
                        <section className="card" aria-labelledby="dash-assessments">
                            <div className="card-header">
                                <div>
                                    <h2 id="dash-assessments" className="card-title">Upcoming Assessments</h2>
                                    <p className="card-subtitle">Assigned quizzes and tests</p>
                                </div>
                                <Link className="btn btn-ghost btn-sm" to="/student/assessments">
                                    View all <ArrowRight size={14} aria-hidden="true" />
                                </Link>
                            </div>
                            {dashboard?.sources.assessments === "UNAVAILABLE" ? (
                                <UnavailableNotice label="Assessments" reason="Could not fetch assigned assessments." onRetry={() => void loadDashboard()} />
                            ) : upcomingAssessments.length === 0 ? (
                                <EmptyState
                                    title="No upcoming assessments"
                                    description="Assigned quizzes and tests will appear here once scheduled by your teacher."
                                />
                            ) : (
                                <div className="stack-sm">
                                    {upcomingAssessments.map((item) => (
                                        <Link
                                            key={item.assignmentId}
                                            to={`/student/assessments/${item.assignmentId}`}
                                            className="card-elevated stack-sm"
                                            style={{ display: "flex", padding: "12px 14px" }}
                                        >
                                            <div className="row-between">
                                                <strong style={{ fontSize: "0.92rem" }}>{item.title}</strong>
                                                <StatusBadge status={item.assignmentStatus} />
                                            </div>
                                            <span className="card-subtitle">
                                                {item.subjectName} · Due {formatDate(item.availableUntil, activeTz)} · {item.attemptsUsed}/{item.attemptLimit} attempts
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </section>
                    ) : null}

                    {/* Live Sessions */}
                    {visibleWidgets.has("LIVE_SESSIONS") ? (
                        <section className="card" aria-labelledby="dash-live">
                            <div className="card-header">
                                <div>
                                    <h2 id="dash-live" className="card-title">Live Classroom</h2>
                                    <p className="card-subtitle">Active and upcoming section sessions</p>
                                </div>
                                <Link className="btn btn-ghost btn-sm" to="/student/live-classroom">
                                    Open <ArrowRight size={14} aria-hidden="true" />
                                </Link>
                            </div>
                            {dashboard?.sources.liveClassroom === "UNAVAILABLE" ? (
                                <UnavailableNotice label="Live Classroom" reason="Live sessions temporarily unavailable." />
                            ) : liveSessions.length === 0 ? (
                                <EmptyState
                                    title="No live sessions active"
                                    description="When a teacher opens a live classroom for your section, you can join here."
                                />
                            ) : (
                                <div className="stack-sm">
                                    {liveSessions.map((sess) => (
                                        <div key={sess.sessionId} className="card-elevated row-between" style={{ padding: "12px 14px" }}>
                                            <div>
                                                <strong style={{ fontSize: "0.92rem" }}>{sess.sessionTitle}</strong>
                                                <div className="row-wrap" style={{ marginTop: "4px" }}>
                                                    <StatusBadge status={sess.sessionStatus} />
                                                    <span className="card-subtitle">{sess.subjectName || "Live Session"}</span>
                                                </div>
                                            </div>
                                            <Link className="btn btn-accent btn-sm" to="/student/live-classroom">
                                                <Radio size={14} aria-hidden="true" /> Join
                                            </Link>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    ) : null}

                    {/* Recent Notifications */}
                    {visibleWidgets.has("RECENT_NOTIFICATIONS") ? (
                        <section className="card" aria-labelledby="dash-notifications">
                            <div className="card-header">
                                <div>
                                    <h2 id="dash-notifications" className="card-title">Recent Notifications</h2>
                                    <p className="card-subtitle">{dashboard?.unreadNotificationsCount ?? 0} unread</p>
                                </div>
                                <Link className="btn btn-ghost btn-sm" to="/student/notifications">
                                    Inbox <ArrowRight size={14} aria-hidden="true" />
                                </Link>
                            </div>
                            {dashboard?.sources.notifications === "UNAVAILABLE" ? (
                                <UnavailableNotice label="Notifications" reason="Could not load recent notifications." />
                            ) : recentNotifications.length === 0 ? (
                                <EmptyState title="All caught up" description="No recent alerts or notifications." />
                            ) : (
                                <div className="stack-sm">
                                    {recentNotifications.map((notif) => {
                                        const dest = resolveSafeStudentActionPath(notif.actionPath, notif.sourceType, notif.sourceId);
                                        return (
                                            <button
                                                key={notif.id}
                                                type="button"
                                                className="card-elevated"
                                                style={{ textAlign: "left", padding: "11px 13px" }}
                                                onClick={() => navigate(dest || "/student/notifications")}
                                            >
                                                <div className="row-between">
                                                    <strong style={{ fontSize: "0.88rem" }}>{notif.title}</strong>
                                                    <StatusBadge status={notif.isRead ? "READ" : "UNREAD"} tone={notif.isRead ? "neutral" : "coral"} />
                                                </div>
                                                <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                                                    {notif.body}
                                                </p>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    ) : null}

                    {/* Progress & Official Attendance Status */}
                    {visibleWidgets.has("PROGRESS_SUMMARY") ? (
                        <section className="card stack-md" aria-labelledby="dash-progress">
                            <div className="row-between">
                                <div>
                                    <h2 id="dash-progress" className="card-title">Learning Progress</h2>
                                    <p className="card-subtitle">
                                        Mastery: {progressSummary?.overallMasteryStatus || "Not assessed"}
                                    </p>
                                </div>
                                <Link className="btn btn-secondary btn-sm" to="/student/progress">Details</Link>
                            </div>
                            <UnavailableNotice
                                label="Official Attendance"
                                reason="Official school attendance tracking is outside platform scope and is never estimated."
                            />
                        </section>
                    ) : null}
                </div>
            </div>
        </div>
    );
}
