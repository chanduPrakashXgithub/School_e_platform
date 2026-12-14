import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    AlertTriangle,
    ArrowRight,
    Bell,
    BookOpen,
    Calendar,
    CheckCircle2,
    Clock,
    GraduationCap,
    Play,
    RefreshCw,
    SlidersHorizontal,
    Sparkles
} from "lucide-react";
import { apiRequest, ApiClientError } from "../../shared/api/client";
import { usePreferences } from "../preferences/preferencesContextDef";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    ModalDialog,
    PaginationControls,
    StatusBadge,
    UnavailableNotice
} from "../../shared/components/StateViews";
import type {
    AnalyticsOverviewData,
    AssignedClassItem,
    DashboardAlertItem,
    DashboardFullData,
    DashboardPreferences,
    DashboardScheduleItem,
    DashboardTaskItem,
    DashboardWidgetKey,
    PaginationMeta
} from "../../shared/types/api";
import { HorizontalBarChart } from "./components/SimpleCharts";

const ALL_WIDGET_OPTIONS: Array<{ key: DashboardWidgetKey; label: string }> = [
    { key: "SUMMARY", label: "Summary KPI Strip" },
    { key: "QUICK_ACTIONS", label: "Quick Action Shortcuts" },
    { key: "TODAY_CLASSES", label: "Today's Teaching Timetable" },
    { key: "PENDING_WORK", label: "Pending Tasks & Grading Queue" },
    { key: "UPCOMING_CLASSES", label: "Upcoming Scheduled Classes" },
    { key: "ALERTS", label: "Notifications & Alerts" }
];

function getContextualGreeting(schoolTimezone: string): string {
    try {
        const hourStr = new Intl.DateTimeFormat("en-GB", {
            timeZone: schoolTimezone,
            hour: "2-digit",
            hour12: false
        }).format(new Date());
        const hour = Number(hourStr);
        if (hour < 12) return "Good morning";
        if (hour < 17) return "Good afternoon";
        return "Good evening";
    } catch {
        return "Welcome back";
    }
}

function getTodayInTimezone(schoolTimezone: string): string {
    try {
        return new Intl.DateTimeFormat("en-CA", {
            timeZone: schoolTimezone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).format(new Date());
    } catch {
        return new Date().toISOString().slice(0, 10);
    }
}

export function TeacherDashboardPage() {
    const navigate = useNavigate();
    const { preferences, patchPreferences, formatTime, formatDate, schoolTimezone } = usePreferences();

    const [selectedDate, setSelectedDate] = useState<string>("");
    const [dashboard, setDashboard] = useState<DashboardFullData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<ApiClientError | null>(null);

    // Independent board sub-feeds (pagination & filters preserved independently)
    const [taskCategory, setTaskCategory] = useState<"ALL" | "ASSESSMENT_GRADING" | "LESSON_PREPARATION">("ALL");
    const [taskPriority, setTaskPriority] = useState<"ALL" | "HIGH" | "MEDIUM" | "LOW">("ALL");
    const [taskPage, setTaskPage] = useState(1);
    const [tasksState, setTasksState] = useState<{ items: DashboardTaskItem[]; pagination: PaginationMeta | null; loading: boolean; error: string | null }>({
        items: [],
        pagination: null,
        loading: false,
        error: null
    });

    const [upcomingPage, setUpcomingPage] = useState(1);
    const [upcomingState, setUpcomingState] = useState<{ items: DashboardScheduleItem[]; pagination: PaginationMeta | null; toDate: string | null; loading: boolean; error: string | null }>({
        items: [],
        pagination: null,
        toDate: null,
        loading: false,
        error: null
    });

    const [alertsUnreadOnly, setAlertsUnreadOnly] = useState(true);
    const [alertsPage, setAlertsPage] = useState(1);
    const [alertsState, setAlertsState] = useState<{ items: DashboardAlertItem[]; pagination: PaginationMeta | null; unreadCount: number | null; loading: boolean; error: string | null }>({
        items: [],
        pagination: null,
        unreadCount: null,
        loading: false,
        error: null
    });

    // Classes & Analytics side panel
    const [classesList, setClassesList] = useState<AssignedClassItem[]>([]);
    const [classesError, setClassesError] = useState<string | null>(null);
    const [analyticsOverview, setAnalyticsOverview] = useState<AnalyticsOverviewData | null>(null);
    const [analyticsError, setAnalyticsError] = useState<string | null>(null);

    // Customize Widget Preferences modal (TD-08 -> Mod 10 user_preferences)
    const [customizeOpen, setCustomizeOpen] = useState(false);
    const [draftWidgets, setDraftWidgets] = useState<DashboardPreferences>(preferences["dashboard.widgets"]);
    const [savingWidgets, setSavingWidgets] = useState(false);
    const [widgetSaveError, setWidgetSaveError] = useState<string | null>(null);

    const activeWidgets = dashboard?.preferences ?? preferences["dashboard.widgets"];
    const visibleWidgetList = activeWidgets?.visibleWidgets ?? ALL_WIDGET_OPTIONS.map((o) => o.key);
    const isWidgetVisible = (key: DashboardWidgetKey) => visibleWidgetList.includes(key);

    const loadDashboardCore = useCallback(async (dateParam?: string) => {
        setLoading(true);
        setError(null);
        try {
            const upcomingDays = preferences["dashboard.widgets"]?.defaultUpcomingDays ?? 7;
            const query: Record<string, string | number | undefined> = {
                upcomingDays,
                taskLimit: 10,
                notificationLimit: 5
            };
            if (dateParam) query.date = dateParam;

            const data = await apiRequest<DashboardFullData>("/api/v1/teacher/dashboard", { query });
            setDashboard(data);
            setUpcomingState((prev) => ({
                ...prev,
                items: data.upcomingClasses ?? [],
                loading: false,
                error: null
            }));
            setTasksState((prev) => ({
                ...prev,
                items: data.tasks ?? [],
                loading: false,
                error: null
            }));
            setAlertsState((prev) => ({
                ...prev,
                items: data.notifications ?? [],
                unreadCount: data.summary?.unreadNotifications ?? 0,
                loading: false,
                error: null
            }));
        } catch (err) {
            setError(err instanceof ApiClientError ? err : new ApiClientError("Failed to load dashboard", { status: 500, code: "DASHBOARD_ERROR" }));
        } finally {
            setLoading(false);
        }
    }, [preferences]);

    const loadSideModules = useCallback(async () => {
        const [clsRes, anaRes] = await Promise.allSettled([
            apiRequest<AssignedClassItem[]>("/api/v1/teacher/classes"),
            apiRequest<AnalyticsOverviewData>("/api/v1/teacher/analytics/overview")
        ]);
        if (clsRes.status === "fulfilled") {
            setClassesList(clsRes.value);
            setClassesError(null);
        } else {
            setClassesError(clsRes.reason?.message || "Assigned classes unavailable");
        }
        if (anaRes.status === "fulfilled") {
            setAnalyticsOverview(anaRes.value);
            setAnalyticsError(null);
        } else {
            setAnalyticsError(anaRes.reason?.message || "Analytics summary unavailable");
        }
    }, []);

    useEffect(() => {
        void loadDashboardCore(selectedDate || undefined);
        void loadSideModules();
    }, [loadDashboardCore, loadSideModules, selectedDate]);

    const loadPendingWork = useCallback(async (category = taskCategory, priority = taskPriority, page = taskPage) => {
        setTasksState((prev) => ({ ...prev, loading: true, error: null }));
        try {
            const res = await apiRequest<{ tasks?: DashboardTaskItem[]; items?: DashboardTaskItem[]; pagination: PaginationMeta }>("/api/v1/teacher/dashboard/pending-work", {
                query: {
                    category: category === "ALL" ? undefined : category,
                    priority: priority === "ALL" ? undefined : priority,
                    page,
                    limit: 6
                }
            });
            setTasksState({ items: res.tasks ?? res.items ?? [], pagination: res.pagination ?? null, loading: false, error: null });
        } catch (err) {
            setTasksState((prev) => ({ ...prev, loading: false, error: err instanceof Error ? err.message : "Failed to load pending work" }));
        }
    }, [taskCategory, taskPriority, taskPage]);

    const loadUpcomingPage = useCallback(async (page: number) => {
        setUpcomingState((prev) => ({ ...prev, loading: true, error: null }));
        try {
            const res = await apiRequest<{ classes?: DashboardScheduleItem[]; items?: DashboardScheduleItem[]; pagination: PaginationMeta; toDate: string }>("/api/v1/teacher/dashboard/upcoming", {
                query: {
                    fromDate: selectedDate || undefined,
                    days: activeWidgets?.defaultUpcomingDays ?? 7,
                    page,
                    limit: 6
                }
            });
            setUpcomingState({ items: res.classes ?? res.items ?? [], pagination: res.pagination ?? null, toDate: res.toDate ?? null, loading: false, error: null });
        } catch (err) {
            setUpcomingState((prev) => ({ ...prev, loading: false, error: err instanceof Error ? err.message : "Failed to load upcoming classes" }));
        }
    }, [selectedDate, activeWidgets]);

    const loadAlertsFeed = useCallback(async (unreadOnly: boolean, page: number) => {
        setAlertsState((prev) => ({ ...prev, loading: true, error: null }));
        try {
            const res = await apiRequest<{ notifications?: DashboardAlertItem[]; items?: DashboardAlertItem[]; pagination: PaginationMeta; unreadCount: number | null }>("/api/v1/teacher/dashboard/alerts", {
                query: { unreadOnly, page, limit: 6 }
            });
            setAlertsState({
                items: res.notifications ?? res.items ?? [],
                pagination: res.pagination ?? null,
                unreadCount: res.unreadCount ?? null,
                loading: false,
                error: null
            });
        } catch (err) {
            setAlertsState((prev) => ({ ...prev, loading: false, error: err instanceof Error ? err.message : "Failed to load alerts" }));
        }
    }, []);

    const handleMarkAlertRead = async (alertItem: DashboardAlertItem) => {
        if (!alertItem.isRead) {
            try {
                await apiRequest(`/api/v1/teacher/notifications/${alertItem.id}/read`, { method: "POST", body: {} });
                const nextUnread = typeof alertsState.unreadCount === "number" ? Math.max(0, alertsState.unreadCount - 1) : undefined;
                setAlertsState((prev) => ({
                    ...prev,
                    items: alertsUnreadOnly ? prev.items.filter((a) => a.id !== alertItem.id) : prev.items.map((a) => (a.id === alertItem.id ? { ...a, isRead: true } : a)),
                    unreadCount: typeof prev.unreadCount === "number" ? Math.max(0, prev.unreadCount - 1) : prev.unreadCount
                }));
                window.dispatchEvent(new CustomEvent("teacher:notifications-changed", { detail: { unreadCount: nextUnread } }));
                if (!alertItem.actionPath) {
                    await loadAlertsFeed(alertsUnreadOnly, alertsPage);
                    await loadDashboardCore(selectedDate || undefined);
                }
            } catch {
                // Keep UI truthful on failure
            }
        }
        if (alertItem.actionPath) {
            navigate(alertItem.actionPath);
        }
    };

    const handleSaveWidgetPreferences = async (e: React.FormEvent) => {
        e.preventDefault();
        setWidgetSaveError(null);
        if (draftWidgets.visibleWidgets.length === 0) {
            setWidgetSaveError("Select at least one widget to display on your dashboard.");
            return;
        }
        setSavingWidgets(true);
        try {
            await patchPreferences({ "dashboard.widgets": draftWidgets });
            setCustomizeOpen(false);
            await loadDashboardCore(selectedDate || undefined);
        } catch (err) {
            setWidgetSaveError(err instanceof Error ? err.message : "Failed to save widget configuration");
        } finally {
            setSavingWidgets(false);
        }
    };

    const effectiveTimezone = dashboard?.schoolTimezone || schoolTimezone;
    const effectiveDate = selectedDate || getTodayInTimezone(effectiveTimezone);

    if (loading && !dashboard) {
        return (
            <div className="stack-lg">
                <LoadingSkeleton rows={2} height={32} />
                <div className="kpi-grid">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="card">
                            <LoadingSkeleton rows={2} height={22} />
                        </div>
                    ))}
                </div>
                <LoadingSkeleton rows={6} height={24} />
            </div>
        );
    }

    if (error && !dashboard) {
        return <ErrorBanner title="Dashboard Unavailable" message={error.message} code={error.code} onRetry={() => void loadDashboardCore(selectedDate || undefined)} />;
    }

    const summary = dashboard?.summary;
    const sources = dashboard?.sources;

    return (
        <div className="stack-lg">
            {/* Contextual Welcome Header */}
            <section
                className="card"
                style={{
                    backgroundColor: "var(--brand-surface-elevated)",
                    borderLeft: "4px solid var(--brand-navy)"
                }}
            >
                <div className="row-between" style={{ flexWrap: "wrap", gap: "14px" }}>
                    <div>
                        <div className="row-wrap" style={{ gap: "8px", marginBottom: "4px" }}>
                            <span className="badge badge-navy">
                                {dashboard?.academicYear ? `AY ${dashboard.academicYear.name}` : "No Active Academic Year"}
                            </span>
                            <span className="badge badge-neutral">{formatDate(effectiveDate, effectiveTimezone)}</span>
                            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>School clock: {effectiveTimezone}</span>
                        </div>
                        <h1 className="page-title">
                            {getContextualGreeting(effectiveTimezone)}, {dashboard?.teacher.name ?? "Teacher"}
                        </h1>
                        <p className="page-subtitle">
                            Here is your real-time daily teaching schedule, assigned preparation tasks, and cohort signals.
                        </p>
                    </div>

                    <div className="row-wrap" style={{ gap: "8px" }}>
                        <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.84rem" }}>
                            <span className="field-label">Date</span>
                            <input
                                type="date"
                                className="input"
                                aria-label="Dashboard schedule date"
                                value={effectiveDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                style={{ width: "auto", padding: "6px 10px" }}
                            />
                        </label>
                        {selectedDate ? (
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedDate("")}>
                                Today
                            </button>
                        ) : null}
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                                setDraftWidgets(activeWidgets);
                                setCustomizeOpen(true);
                            }}
                        >
                            <SlidersHorizontal size={14} aria-hidden="true" /> Customize
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                                void loadDashboardCore(selectedDate || undefined);
                                void loadSideModules();
                            }}
                        >
                            <RefreshCw size={14} aria-hidden="true" /> Refresh
                        </button>
                    </div>
                </div>
            </section>

            {/* Quick Actions Strip */}
            {isWidgetVisible("QUICK_ACTIONS") && dashboard?.quickActions ? (
                <section aria-label="Quick Actions" className="row-wrap" style={{ gap: "10px" }}>
                    {dashboard.quickActions.map((qa, idx) => (
                        <button
                            key={qa.key}
                            type="button"
                            disabled={!qa.enabled}
                            title={!qa.enabled ? "Requires at least one active section assignment" : undefined}
                            onClick={() => navigate(qa.actionPath)}
                            className={idx === 0 ? "btn btn-accent" : "btn btn-secondary"}
                        >
                            {idx === 0 ? <Sparkles size={15} aria-hidden="true" /> : null}
                            <span>{qa.label}</span>
                            <ArrowRight size={14} aria-hidden="true" />
                        </button>
                    ))}
                </section>
            ) : null}

            {/* Summary KPI Cards */}
            {isWidgetVisible("SUMMARY") && summary ? (
                <section aria-label="Daily Teaching Metrics" className="kpi-grid">
                    {[
                        {
                            label: "Today's Classes",
                            value: summary.todayClasses,
                            unavailable: sources?.timetable === "UNAVAILABLE",
                            helper: sources?.timetable === "UNAVAILABLE" ? "Timetable unavailable" : "Active periods today",
                            to: "/teacher/timetable"
                        },
                        {
                            label: "Completed Live Sessions",
                            value: summary.completedClasses,
                            unavailable: summary.completedClasses === null,
                            helper: "Delivered sessions today",
                            to: "/teacher/live-classroom"
                        },
                        {
                            label: `Upcoming (${activeWidgets.defaultUpcomingDays}d)`,
                            value: summary.upcomingClasses,
                            unavailable: sources?.timetable === "UNAVAILABLE",
                            helper: "Scheduled commitments",
                            to: "/teacher/timetable?view=week"
                        },
                        {
                            label: "Pending Grading",
                            value: summary.pendingGrading,
                            unavailable: sources?.assessment === "UNAVAILABLE",
                            helper: "Awaiting teacher review",
                            to: "/teacher/assessments/grading",
                            accent: Boolean(summary.pendingGrading && summary.pendingGrading > 0)
                        },
                        {
                            label: "Draft Lessons",
                            value: summary.draftLessons,
                            unavailable: sources?.teachingStudio === "UNAVAILABLE",
                            helper: "In Teaching Studio",
                            to: "/teacher/studio"
                        },
                        {
                            label: "Unread Alerts",
                            value: summary.unreadNotifications,
                            unavailable: sources?.notifications === "UNAVAILABLE",
                            helper: "Notification center",
                            to: "/teacher/communication",
                            accent: Boolean(summary.unreadNotifications && summary.unreadNotifications > 0)
                        }
                    ].map((card) => (
                        <Link
                            key={card.label}
                            to={card.to}
                            className="card"
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "space-between",
                                gap: "8px",
                                borderTop: card.accent ? "3px solid var(--brand-coral)" : "3px solid var(--brand-navy)",
                                padding: activeWidgets.compactMode ? "12px 14px" : "16px 18px"
                            }}
                        >
                            <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-secondary)" }}>{card.label}</div>
                            <div className="kpi-value">
                                {card.unavailable || card.value === null ? (
                                    <span style={{ fontSize: "1.1rem", color: "var(--status-warning-text)" }}>Unavailable</span>
                                ) : (
                                    card.value
                                )}
                            </div>
                            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{card.helper}</div>
                        </Link>
                    ))}
                </section>
            ) : null}

            {/* Core Board Items Grid */}
            <div className="dashboard-main-grid">
                <div className="stack-lg">
                    {/* Today's Classes */}
                    {isWidgetVisible("TODAY_CLASSES") ? (
                        <section className="card" aria-label="Today's Teaching Timetable">
                            <div className="card-header">
                                <div>
                                    <h2 className="card-title">Today's Teaching Schedule</h2>
                                    <p className="card-subtitle">Authorized timetable occurrences for {formatDate(effectiveDate, effectiveTimezone)}</p>
                                </div>
                                <Link to="/teacher/timetable" className="btn btn-secondary btn-sm">
                                    Full Timetable
                                </Link>
                            </div>

                            {sources?.timetable === "UNAVAILABLE" ? (
                                <UnavailableNotice label="Timetable" reason="Timetable data is temporarily unavailable." onRetry={() => void loadDashboardCore(selectedDate || undefined)} />
                            ) : (dashboard?.todayClasses.length ?? 0) === 0 ? (
                                <EmptyState
                                    icon={<Calendar size={20} />}
                                    title="No classes scheduled for this date"
                                    description="Your institutional timetable has no active sessions on this date, or classes were suspended for a school holiday."
                                    action={
                                        <Link to="/teacher/studio" className="btn btn-secondary btn-sm">
                                            Open Teaching Studio
                                        </Link>
                                    }
                                />
                            ) : (
                                <div className="stack-sm">
                                    {dashboard!.todayClasses.map((slot) => (
                                        <div
                                            key={slot.scheduleId}
                                            style={{
                                                padding: "13px 15px",
                                                borderRadius: "var(--radius-sm)",
                                                border: "1px solid var(--border-subtle)",
                                                backgroundColor: "var(--brand-surface-elevated)",
                                                display: "flex",
                                                justifyContent: "space-between",
                                                alignItems: "center",
                                                flexWrap: "wrap",
                                                gap: "12px"
                                            }}
                                        >
                                            <div>
                                                <div className="row-wrap" style={{ gap: "8px", marginBottom: "4px" }}>
                                                    <span style={{ fontWeight: 700, fontSize: "0.95rem" }}>
                                                        {slot.subject || "Subject"} · {slot.class || "Class"} {slot.section || ""}
                                                    </span>
                                                    <StatusBadge status={slot.scheduleStatus} />
                                                    {slot.sessionStatus ? <StatusBadge status={`LIVE:${slot.sessionStatus}`} tone="coral" /> : null}
                                                </div>
                                                <div style={{ fontSize: "0.83rem", color: "var(--text-secondary)", display: "flex", gap: "12px", flexWrap: "wrap" }}>
                                                    <span className="row-wrap" style={{ gap: "4px" }}>
                                                        <Clock size={13} aria-hidden="true" />
                                                        {formatTime(slot.startsAt, slot.timezone)} – {formatTime(slot.endsAt, slot.timezone)}
                                                    </span>
                                                    {slot.room ? <span>{/^room\b/i.test(slot.room) ? slot.room : `Room ${slot.room}`}</span> : null}
                                                </div>
                                            </div>

                                            <div className="row-wrap" style={{ gap: "6px" }}>
                                                {slot.lessonId ? (
                                                    <Link to={`/teacher/studio/lessons/${slot.lessonId}`} className="btn btn-secondary btn-sm">
                                                        <BookOpen size={14} /> Open Lesson
                                                    </Link>
                                                ) : null}
                                                <Link to="/teacher/live-classroom" className="btn btn-primary btn-sm">
                                                    <Play size={14} /> Live Classroom
                                                </Link>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    ) : null}

                    {/* Pending Work */}
                    {isWidgetVisible("PENDING_WORK") ? (
                        <section className="card" aria-label="Pending Teaching Work">
                            <div className="card-header">
                                <div>
                                    <h2 className="card-title">Pending Work Queue</h2>
                                    <p className="card-subtitle">Actionable grading tasks and open Teaching Studio drafts</p>
                                </div>
                                <div className="row-wrap" style={{ gap: "6px" }}>
                                    <select
                                        aria-label="Filter pending tasks by category"
                                        className="select"
                                        value={taskCategory}
                                        onChange={(e) => {
                                            const next = e.target.value as typeof taskCategory;
                                            setTaskCategory(next);
                                            setTaskPage(1);
                                            void loadPendingWork(next, taskPriority, 1);
                                        }}
                                        style={{ width: "auto", padding: "5px 10px", fontSize: "0.82rem" }}
                                    >
                                        <option value="ALL">All categories</option>
                                        <option value="ASSESSMENT_GRADING">Assessment Grading</option>
                                        <option value="LESSON_PREPARATION">Lesson Prep</option>
                                    </select>
                                    <select
                                        aria-label="Filter pending tasks by priority"
                                        className="select"
                                        value={taskPriority}
                                        onChange={(e) => {
                                            const next = e.target.value as typeof taskPriority;
                                            setTaskPriority(next);
                                            setTaskPage(1);
                                            void loadPendingWork(taskCategory, next, 1);
                                        }}
                                        style={{ width: "auto", padding: "5px 10px", fontSize: "0.82rem" }}
                                    >
                                        <option value="ALL">All priorities</option>
                                        <option value="HIGH">High</option>
                                        <option value="MEDIUM">Medium</option>
                                        <option value="LOW">Low</option>
                                    </select>
                                </div>
                            </div>

                            {tasksState.loading ? (
                                <LoadingSkeleton rows={3} height={24} />
                            ) : tasksState.error ? (
                                <ErrorBanner message={tasksState.error} onRetry={() => void loadPendingWork()} />
                            ) : tasksState.items.length === 0 ? (
                                <EmptyState
                                    icon={<CheckCircle2 size={20} />}
                                    title="No pending work items match your filters"
                                    description="Submissions awaiting manual review and active lesson drafts will appear here automatically."
                                />
                            ) : (
                                <div className="stack-sm">
                                    {tasksState.items.map((task) => (
                                        <div
                                            key={`${task.sourceModule}:${task.publicId}`}
                                            style={{
                                                padding: "11px 14px",
                                                borderRadius: "var(--radius-sm)",
                                                border: "1px solid var(--border-subtle)",
                                                backgroundColor: "var(--brand-surface-elevated)",
                                                display: "flex",
                                                justifyContent: "space-between",
                                                alignItems: "center",
                                                gap: "10px",
                                                flexWrap: "wrap"
                                            }}
                                        >
                                            <div>
                                                <div className="row-wrap" style={{ gap: "6px" }}>
                                                    <span style={{ fontWeight: 700, fontSize: "0.92rem" }}>{task.title}</span>
                                                    <StatusBadge status={task.priority} />
                                                    <StatusBadge status={task.category} tone="neutral" />
                                                </div>
                                                <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "3px" }}>
                                                    Source: {task.sourceModule.replace(/_/g, " ")}
                                                    {task.dueAt ? ` · Due ${formatDate(task.dueAt)}` : ""}
                                                </div>
                                            </div>
                                            <Link to={task.actionPath} className="btn btn-secondary btn-sm">
                                                Open <ArrowRight size={13} />
                                            </Link>
                                        </div>
                                    ))}
                                    {tasksState.pagination ? (
                                        <PaginationControls
                                            page={tasksState.pagination.page}
                                            totalPages={tasksState.pagination.totalPages}
                                            total={tasksState.pagination.total}
                                            onPageChange={(nextP) => {
                                                setTaskPage(nextP);
                                                void loadPendingWork(taskCategory, taskPriority, nextP);
                                            }}
                                        />
                                    ) : null}
                                </div>
                            )}
                        </section>
                    ) : null}

                    {/* Upcoming Classes */}
                    {isWidgetVisible("UPCOMING_CLASSES") ? (
                        <section className="card" aria-label="Upcoming Classes">
                            <div className="card-header">
                                <div>
                                    <h2 className="card-title">Upcoming Classes ({activeWidgets.defaultUpcomingDays} Days)</h2>
                                    <p className="card-subtitle">Next scheduled timetable periods & attached lesson status</p>
                                </div>
                                <button type="button" className="btn btn-ghost btn-sm" onClick={() => void loadUpcomingPage(1)}>
                                    Sync Window
                                </button>
                            </div>

                            {upcomingState.loading ? (
                                <LoadingSkeleton rows={3} height={22} />
                            ) : upcomingState.error ? (
                                <ErrorBanner message={upcomingState.error} onRetry={() => void loadUpcomingPage(upcomingPage)} />
                            ) : upcomingState.items.length === 0 ? (
                                <EmptyState
                                    title="No upcoming classes found in this window"
                                    description="Check the monthly calendar to view school holidays or upcoming academic events."
                                    action={<Link to="/teacher/timetable?view=month" className="btn btn-secondary btn-sm">View Monthly Calendar</Link>}
                                />
                            ) : (
                                <>
                                    <div className="table-wrap">
                                        <table className="data-table">
                                            <thead>
                                                <tr>
                                                    <th>Date & Time</th>
                                                    <th>Subject / Section</th>
                                                    <th>Room</th>
                                                    <th>Status</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {upcomingState.items.map((item) => (
                                                    <tr key={`${item.scheduleId}-${item.startsAt}`}>
                                                        <td>
                                                            <div style={{ fontWeight: 600 }}>{formatDate(item.startsAt, item.timezone)}</div>
                                                            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                                                                {formatTime(item.startsAt, item.timezone)} – {formatTime(item.endsAt, item.timezone)}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div style={{ fontWeight: 600 }}>{item.subject || "—"}</div>
                                                            <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                                                                {item.class} {item.section}
                                                            </div>
                                                        </td>
                                                        <td>{item.room || "—"}</td>
                                                        <td><StatusBadge status={item.scheduleStatus} /></td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    {upcomingState.pagination ? (
                                        <PaginationControls
                                            page={upcomingState.pagination.page}
                                            totalPages={upcomingState.pagination.totalPages}
                                            total={upcomingState.pagination.total}
                                            onPageChange={(nextP) => {
                                                setUpcomingPage(nextP);
                                                void loadUpcomingPage(nextP);
                                            }}
                                        />
                                    ) : null}
                                </>
                            )}
                        </section>
                    ) : null}
                </div>

                {/* Right Column: Notifications, Classes & Analytics */}
                <div className="stack-lg">
                    {/* Alerts & Notifications */}
                    {isWidgetVisible("ALERTS") ? (
                        <section className="card" aria-label="Notifications and Alerts">
                            <div className="card-header">
                                <div>
                                    <h2 className="card-title">Notifications & Alerts</h2>
                                    <p className="card-subtitle">Updates from Assessments, Studio, and Administration</p>
                                </div>
                                <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => {
                                        const next = !alertsUnreadOnly;
                                        setAlertsUnreadOnly(next);
                                        setAlertsPage(1);
                                        void loadAlertsFeed(next, 1);
                                    }}
                                >
                                    {alertsUnreadOnly ? "Show All" : "Unread Only"}
                                </button>
                            </div>

                            {sources?.notifications === "UNAVAILABLE" ? (
                                <UnavailableNotice label="Notifications" reason="Notification service is temporarily unreachable." onRetry={() => void loadAlertsFeed(alertsUnreadOnly, alertsPage)} />
                            ) : alertsState.loading ? (
                                <LoadingSkeleton rows={3} height={22} />
                            ) : alertsState.items.length === 0 ? (
                                <EmptyState
                                    icon={<Bell size={18} />}
                                    title={alertsUnreadOnly ? "All caught up" : "No notifications yet"}
                                    description={alertsUnreadOnly ? "No unread notifications remain." : "Notification alerts appear here as events occur."}
                                />
                            ) : (
                                <div className="stack-sm">
                                    {alertsState.items.map((alert) => (
                                        <div
                                            key={alert.id}
                                            style={{
                                                padding: "11px 12px",
                                                borderRadius: "var(--radius-sm)",
                                                border: "1px solid var(--border-subtle)",
                                                backgroundColor: alert.isRead ? "var(--brand-surface-elevated)" : "var(--brand-cream-soft)"
                                            }}
                                        >
                                            <div className="row-between">
                                                <StatusBadge status={alert.priority} />
                                                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{formatDate(alert.createdAt)}</span>
                                            </div>
                                            <div style={{ fontWeight: 700, fontSize: "0.89rem", marginTop: "5px" }}>{alert.title}</div>
                                            <div className="row-wrap" style={{ marginTop: "7px", gap: "6px" }}>
                                                {!alert.isRead ? (
                                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleMarkAlertRead(alert)}>
                                                        Mark Read
                                                    </button>
                                                ) : null}
                                                {alert.actionPath ? (
                                                    <Link to={alert.actionPath} className="btn btn-ghost btn-sm">
                                                        Inspect <ArrowRight size={12} />
                                                    </Link>
                                                ) : null}
                                            </div>
                                        </div>
                                    ))}
                                    {alertsState.pagination ? (
                                        <PaginationControls
                                            page={alertsState.pagination.page}
                                            totalPages={alertsState.pagination.totalPages}
                                            total={alertsState.pagination.total}
                                            onPageChange={(nextP) => {
                                                setAlertsPage(nextP);
                                                void loadAlertsFeed(alertsUnreadOnly, nextP);
                                            }}
                                        />
                                    ) : null}
                                </div>
                            )}
                        </section>
                    ) : null}

                    {/* Assigned Classes Summary */}
                    <section className="card" aria-label="Assigned Classes Overview">
                        <div className="card-header">
                            <div>
                                <h2 className="card-title">Assigned Classes</h2>
                                <p className="card-subtitle">Active teaching sections in the current academic year</p>
                            </div>
                            <Link to="/teacher/classes" className="btn btn-secondary btn-sm">
                                Manage
                            </Link>
                        </div>

                        {classesError ? (
                            <ErrorBanner message={classesError} onRetry={() => void loadSideModules()} />
                        ) : classesList.length === 0 ? (
                            <EmptyState
                                icon={<GraduationCap size={18} />}
                                title="No class sections assigned"
                                description="Contact your school administrator if your section assignments are missing."
                            />
                        ) : (
                            <div className="stack-sm">
                                {classesList.slice(0, 5).map((cls) => (
                                    <Link
                                        key={cls.classId}
                                        to={`/teacher/classes?classId=${cls.classId}`}
                                        style={{
                                            padding: "10px 12px",
                                            borderRadius: "var(--radius-sm)",
                                            border: "1px solid var(--border-subtle)",
                                            backgroundColor: "var(--brand-surface-elevated)",
                                            display: "flex",
                                            justifyContent: "space-between",
                                            alignItems: "center"
                                        }}
                                    >
                                        <div>
                                            <div style={{ fontWeight: 700, fontSize: "0.92rem" }}>{cls.className}</div>
                                            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                                                {cls.assignedSectionsCount} section{cls.assignedSectionsCount === 1 ? "" : "s"} · {cls.academicYear.name}
                                            </div>
                                        </div>
                                        <ArrowRight size={15} color="var(--brand-navy)" aria-hidden="true" />
                                    </Link>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* Analytics & Explicit External Attendance Boundary */}
                    <section className="card" aria-label="Performance Insights & Attendance Boundary">
                        <div className="card-header">
                            <div>
                                <h2 className="card-title">Instructional Analytics</h2>
                                <p className="card-subtitle">Derived from Assessment, Studio & Live Classroom records</p>
                            </div>
                            <Link to="/teacher/analytics" className="btn btn-secondary btn-sm">
                                Drilldown
                            </Link>
                        </div>

                        {analyticsError ? (
                            <ErrorBanner message={analyticsError} onRetry={() => void loadSideModules()} />
                        ) : analyticsOverview ? (
                            <div className="stack-md">
                                <HorizontalBarChart
                                    title="Instructional Analytics Snapshot"
                                    data={[
                                        {
                                            label: "Assessment Average",
                                            value: Math.round(analyticsOverview.metrics.assessmentAverage.value ?? 0),
                                            subtitle: `${analyticsOverview.metrics.assessmentAverage.sampleSize} attempts`
                                        },
                                        {
                                            label: "Assessment Completion",
                                            value: Math.round(analyticsOverview.metrics.assessmentCompletionRate.value ?? 0),
                                            accent: true,
                                            subtitle: analyticsOverview.metrics.assessmentCompletionRate.sufficiencyStatus
                                        },
                                        {
                                            label: "Lesson Delivery Rate",
                                            value: Math.round(analyticsOverview.metrics.lessonDeliveryRate.value ?? 0),
                                            subtitle: `${analyticsOverview.metrics.lessonDeliveryRate.sampleSize} scheduled`
                                        },
                                        {
                                            label: "Live Poll Participation",
                                            value: Math.round(analyticsOverview.metrics.classroomParticipationRate.value ?? 0),
                                            accent: true,
                                            subtitle: `${analyticsOverview.metrics.classroomParticipationRate.sampleSize} opportunities`
                                        }
                                    ]}
                                />

                                <div
                                    style={{
                                        padding: "10px 12px",
                                        borderRadius: "var(--radius-sm)",
                                        backgroundColor: "var(--status-warning-bg)",
                                        border: "1px solid var(--status-warning-border)",
                                        color: "var(--status-warning-text)",
                                        fontSize: "0.8rem",
                                        display: "flex",
                                        gap: "8px",
                                        alignItems: "flex-start"
                                    }}
                                >
                                    <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
                                    <div>
                                        <strong>Official Attendance: UNAVAILABLE</strong> ({analyticsOverview.metrics.officialAttendanceRate.reason || "OFFICIAL_ATTENDANCE_OUT_OF_SCOPE"}). External Attendance service is not provisioned yet; percentage withheld instead of estimated.
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <LoadingSkeleton rows={3} />
                        )}
                    </section>
                </div>
            </div>

            {/* Customize Dashboard Widgets Modal (Persisted in user_preferences -> dashboard.widgets) */}
            <ModalDialog open={customizeOpen} title="Customize Dashboard Layout" onClose={() => setCustomizeOpen(false)} maxWidth="500px">
                <form onSubmit={handleSaveWidgetPreferences} className="stack-md">
                    {widgetSaveError ? <ErrorBanner message={widgetSaveError} /> : null}

                    <div className="field">
                        <span className="field-label">Visible Board Widgets</span>
                        <div className="stack-sm">
                            {ALL_WIDGET_OPTIONS.map((opt) => {
                                const checked = draftWidgets.visibleWidgets.includes(opt.key);
                                return (
                                    <label key={opt.key} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.9rem" }}>
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={(e) => {
                                                const next = e.target.checked
                                                    ? [...draftWidgets.visibleWidgets, opt.key]
                                                    : draftWidgets.visibleWidgets.filter((k) => k !== opt.key);
                                                setDraftWidgets((prev) => ({ ...prev, visibleWidgets: next }));
                                            }}
                                        />
                                        <span>{opt.label}</span>
                                    </label>
                                );
                            })}
                        </div>
                    </div>

                    <div className="grid-2">
                        <label className="field">
                            <span className="field-label">Layout Density</span>
                            <select
                                className="select"
                                value={draftWidgets.layoutMode}
                                onChange={(e) => {
                                    const mode = e.target.value as "STANDARD" | "COMPACT";
                                    setDraftWidgets((prev) => ({ ...prev, layoutMode: mode, compactMode: mode === "COMPACT" }));
                                }}
                            >
                                <option value="STANDARD">Standard</option>
                                <option value="COMPACT">Compact</option>
                            </select>
                        </label>

                        <label className="field">
                            <span className="field-label">Upcoming Window (Days)</span>
                            <input
                                type="number"
                                min={1}
                                max={30}
                                className="input"
                                value={draftWidgets.defaultUpcomingDays}
                                onChange={(e) => setDraftWidgets((prev) => ({ ...prev, defaultUpcomingDays: Number(e.target.value) || 7 }))}
                            />
                        </label>
                    </div>

                    <div className="row-wrap" style={{ justifyContent: "flex-end" }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setCustomizeOpen(false)} disabled={savingWidgets}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={savingWidgets}>
                            {savingWidgets ? "Saving..." : "Save Widget Preferences"}
                        </button>
                    </div>
                </form>
            </ModalDialog>
        </div>
    );
}
