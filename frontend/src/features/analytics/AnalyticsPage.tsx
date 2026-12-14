import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { apiRequest } from "../../shared/api/client";
import { EmptyState, ErrorBanner, LoadingSkeleton, ModalDialog, StatusBadge } from "../../shared/components/StateViews";
import { HorizontalBarChart, SvgTrendChart } from "../teacher-dashboard/components/SimpleCharts";
import type { AnalyticsOverviewData, MetricEnvelope, TimetableFilterMeta } from "../../shared/types/api";

interface ClassRollupItem {
    classId: string;
    className: string;
    sectionId: string;
    sectionName: string;
    academicYearName: string;
    assignmentCount: number;
    assessmentAverage: MetricEnvelope;
    assessmentCompletionRate: MetricEnvelope;
    needsReviewCount: number;
}

interface TopicMetricItem {
    topicId: string;
    topicTitle: string;
    chapterTitle: string;
    unitTitle: string;
    distinctStudents: number;
    masteryStatus: string;
    metric: MetricEnvelope;
}

interface ReviewQueueItem {
    queueType: string;
    studentId?: string;
    studentName?: string;
    topicId?: string;
    topicTitle?: string;
    sectionName?: string;
    className?: string;
    averagePercentage: number;
    sampleSize: number;
}

export function AnalyticsPage() {
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [sectionId, setSectionId] = useState("");
    const [subjectId, setSubjectId] = useState("");

    const [filterMeta, setFilterMeta] = useState<TimetableFilterMeta | null>(null);
    const [overview, setOverview] = useState<AnalyticsOverviewData | null>(null);
    const [classRollup, setClassRollup] = useState<ClassRollupItem[]>([]);
    const [topics, setTopics] = useState<TopicMetricItem[]>([]);
    const [reviewQueue, setReviewQueue] = useState<ReviewQueueItem[]>([]);
    const [trends, setTrends] = useState<Array<{ periodBucket: string; submittedCount: number; assessmentAverage: MetricEnvelope }>>([]);
    const [definitions, setDefinitions] = useState<{ metrics?: Array<{ key: string; name: string; formula: string }> } | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [defsOpen, setDefsOpen] = useState(false);

    useEffect(() => {
        apiRequest<TimetableFilterMeta>("/api/v1/teacher/timetable/filters").then(setFilterMeta).catch(() => {});
    }, []);

    const loadAll = useCallback(async () => {
        setLoading(true);
        setError(null);
        const query = {
            from: fromDate || undefined,
            to: toDate || undefined,
            sectionId: sectionId || undefined,
            subjectId: subjectId || undefined
        };
        if ((query.from && !query.to) || (!query.from && query.to)) {
            setError("Please provide both 'From' and 'To' dates together.");
            setLoading(false);
            return;
        }
        try {
            const [ov, cls, top, rq, tr] = await Promise.all([
                apiRequest<AnalyticsOverviewData>("/api/v1/teacher/analytics/overview", { query }),
                apiRequest<{ items: ClassRollupItem[] }>("/api/v1/teacher/analytics/classes", { query }),
                apiRequest<{ items: TopicMetricItem[] }>("/api/v1/teacher/analytics/topics", { query }),
                apiRequest<{ items: ReviewQueueItem[] }>("/api/v1/teacher/analytics/review-queue", { query }),
                apiRequest<{ series: typeof trends }>("/api/v1/teacher/analytics/trends", { query })
            ]);
            setOverview(ov);
            setClassRollup(cls.items ?? []);
            setTopics(top.items ?? []);
            setReviewQueue(rq.items ?? []);
            setTrends(tr.series ?? []);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load analytics");
        } finally {
            setLoading(false);
        }
    }, [fromDate, toDate, sectionId, subjectId]);

    useEffect(() => {
        void loadAll();
    }, [loadAll]);

    const openDefinitions = async () => {
        setDefsOpen(true);
        if (!definitions) {
            try {
                const res = await apiRequest<{ metrics: Array<{ key: string; name: string; formula: string }> }>("/api/v1/teacher/analytics/metric-definitions");
                setDefinitions(res);
            } catch {
                // Keep empty cleanly
            }
        }
    };

    return (
        <div className="stack-lg">
            {/* Filters */}
            <section className="card">
                <div className="row-between" style={{ flexWrap: "wrap", gap: "10px" }}>
                    <div className="row-wrap" style={{ gap: "8px" }}>
                        <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.84rem" }}>
                            <span className="field-label">From</span>
                            <input type="date" className="input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} style={{ width: "auto" }} />
                        </label>
                        <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.84rem" }}>
                            <span className="field-label">To</span>
                            <input type="date" className="input" value={toDate} onChange={(e) => setToDate(e.target.value)} style={{ width: "auto" }} />
                        </label>
                        <select aria-label="Filter analytics by section" className="select" value={sectionId} onChange={(e) => setSectionId(e.target.value)} style={{ width: "auto" }}>
                            <option value="">All Assigned Sections</option>
                            {filterMeta?.sections.map((s) => (
                                <option key={s.sectionId} value={s.sectionId}>{s.className} {s.sectionName}</option>
                            ))}
                        </select>
                        <select aria-label="Filter analytics by subject" className="select" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} style={{ width: "auto" }}>
                            <option value="">All Subjects</option>
                            {filterMeta?.subjects.map((sub) => (
                                <option key={sub.subjectId} value={sub.subjectId}>{sub.subjectName}</option>
                            ))}
                        </select>
                    </div>
                    <div className="row-wrap" style={{ gap: "8px" }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void openDefinitions()}>
                            Metric Formulas
                        </button>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => void loadAll()}>
                            <RefreshCw size={14} /> Refresh
                        </button>
                    </div>
                </div>
            </section>

            {error ? <ErrorBanner message={error} onRetry={() => void loadAll()} /> : null}

            {loading ? (
                <LoadingSkeleton rows={6} height={26} />
            ) : overview ? (
                <>
                    <section className="kpi-grid">
                        {[
                            { label: "Assessment Average", m: overview.metrics.assessmentAverage },
                            { label: "Completion Rate", m: overview.metrics.assessmentCompletionRate },
                            { label: "Lesson Delivery Rate", m: overview.metrics.lessonDeliveryRate },
                            { label: "Live Participation", m: overview.metrics.classroomParticipationRate }
                        ].map((k) => (
                            <div key={k.label} className="card" style={{ borderTop: "3px solid var(--brand-navy)" }}>
                                <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", fontWeight: 600 }}>{k.label}</div>
                                <div className="kpi-value" style={{ margin: "6px 0" }}>
                                    {k.m.value !== null ? `${Math.round(k.m.value)}%` : "—"}
                                </div>
                                <div className="row-between">
                                    <StatusBadge status={k.m.sufficiencyStatus} />
                                    <span style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>n={k.m.sampleSize}</span>
                                </div>
                            </div>
                        ))}
                        <div className="card" style={{ borderTop: "3px solid var(--brand-coral)" }}>
                            <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", fontWeight: 600 }}>Official Attendance</div>
                            <div style={{ fontWeight: 700, fontSize: "1.02rem", margin: "8px 0", color: "var(--status-warning-text)" }}>UNAVAILABLE</div>
                            <div style={{ fontSize: "0.74rem", color: "var(--text-muted)", overflowWrap: "anywhere", wordBreak: "break-word" }}>
                                External Attendance domain out of scope
                            </div>
                        </div>
                    </section>

                    <div className="dashboard-main-grid">
                        <section className="card">
                            <div className="card-header">
                                <div>
                                    <h2 className="card-title">Assessment Performance Trend</h2>
                                    <p className="card-subtitle">Window: {overview.window.from} to {overview.window.to} ({overview.window.timezone})</p>
                                </div>
                            </div>
                            <SvgTrendChart
                                title="Assessment Average Score Over Time"
                                points={trends.map((t) => ({
                                    label: t.periodBucket,
                                    value: t.assessmentAverage.value,
                                    countLabel: `${t.submittedCount} submissions`
                                }))}
                            />
                        </section>

                        <section className="card">
                            <div className="card-header">
                                <div>
                                    <h2 className="card-title">Priority Intervention Queue</h2>
                                    <p className="card-subtitle">Concept gaps & students scoring below 50%</p>
                                </div>
                                <span className="badge badge-coral">{reviewQueue.length} items</span>
                            </div>
                            {reviewQueue.length === 0 ? (
                                <EmptyState title="No intervention alerts" description="Topics and students below mastery threshold appear here automatically." />
                            ) : (
                                <div className="stack-sm">
                                    {reviewQueue.slice(0, 8).map((item, idx) => (
                                        <div key={idx} className="card-elevated" style={{ padding: "10px 12px" }}>
                                            <div className="row-between">
                                                <StatusBadge status={item.queueType} />
                                                <strong style={{ color: "var(--brand-coral-text)" }}>{item.averagePercentage}%</strong>
                                            </div>
                                            <div style={{ fontWeight: 700, fontSize: "0.9rem", marginTop: "4px" }}>
                                                {item.studentName || item.topicTitle}
                                            </div>
                                            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                                                {item.className ? `${item.className} ${item.sectionName} · ` : ""}Sample size: {item.sampleSize}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>

                    <div className="grid-2">
                        <section className="card">
                            <div className="card-header">
                                <h2 className="card-title">Section Comparison</h2>
                            </div>
                            {classRollup.length === 0 ? (
                                <EmptyState title="No section data" description="Assign and grade assessments to compare section performance." />
                            ) : (
                                <HorizontalBarChart
                                    title="Section Assessment Averages"
                                    data={classRollup.map((c) => ({
                                        label: `${c.className} ${c.sectionName}`,
                                        value: Math.round(c.assessmentAverage.value ?? 0),
                                        subtitle: `${c.assignmentCount} assignments`
                                    }))}
                                />
                            )}
                        </section>

                        <section className="card">
                            <div className="card-header">
                                <h2 className="card-title">Topic Mastery Breakdown</h2>
                            </div>
                            {topics.length === 0 ? (
                                <EmptyState title="No topic data yet" description="Topic-pinned questions populate mastery profiles once graded." />
                            ) : (
                                <div className="stack-sm">
                                    {topics.slice(0, 8).map((t) => (
                                        <div key={t.topicId} className="row-between" style={{ padding: "8px 10px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)" }}>
                                            <div>
                                                <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>{t.topicTitle}</div>
                                                <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>{t.unitTitle} · {t.chapterTitle}</div>
                                            </div>
                                            <div className="row-wrap" style={{ gap: "8px" }}>
                                                <strong>{t.metric.value !== null ? `${Math.round(t.metric.value)}%` : "—"}</strong>
                                                <StatusBadge status={t.masteryStatus} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>

                    <div className="card" style={{ backgroundColor: "var(--status-warning-bg)", borderColor: "var(--status-warning-border)" }}>
                        <div className="row-wrap" style={{ gap: "10px", color: "var(--status-warning-text)", fontSize: "0.86rem" }}>
                            <AlertTriangle size={16} />
                            <span>
                                <strong>Explicit Data Boundary (TA-07 / DOQ-012):</strong> Official daily attendance metrics return{" "}
                                <code>UNAVAILABLE</code> until the external Attendance module is implemented. Metrics above only reflect verified records.
                            </span>
                        </div>
                    </div>
                </>
            ) : null}

            <ModalDialog open={defsOpen} title="Analytics Metric Definitions & Governance" onClose={() => setDefsOpen(false)}>
                <div className="stack-sm">
                    {(definitions?.metrics ?? []).map((m) => (
                        <div key={m.key} className="card-elevated">
                            <div style={{ fontWeight: 700 }}>{m.name}</div>
                            <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "4px" }}>{m.formula}</div>
                        </div>
                    ))}
                    {(!definitions?.metrics || definitions.metrics.length === 0) ? <p>Loading metric definitions...</p> : null}
                </div>
            </ModalDialog>
        </div>
    );
}
