import { useCallback, useEffect, useState } from "react";
import { EmptyState, ErrorBanner, LoadingSkeleton, StatusBadge } from "../../../shared/components/StateViews";
import { courseAdminApi, type AnalyticsData, type ReferenceData } from "../api/course-admin.api";

export function CourseAnalyticsPage() {
    const [data, setData] = useState<AnalyticsData | null>(null);
    const [refs, setRefs] = useState<ReferenceData | null>(null);
    const [classId, setClassId] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [analytics, refRes] = await Promise.all([
                courseAdminApi.getAnalytics({ classId: classId || undefined }),
                courseAdminApi.getReferenceData()
            ]);
            setData(analytics);
            setRefs(refRes);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load course analytics.");
        } finally {
            setLoading(false);
        }
    }, [classId]);

    useEffect(() => {
        void load();
    }, [load]);

    return (
        <div className="stack-lg">
            <div className="card row-wrap" style={{ justifyContent: "space-between" }}>
                <div>
                    <h2 className="section-title" style={{ margin: 0 }}>Course-Level Analytics</h2>
                    <p className="text-muted" style={{ margin: "2px 0 0", fontSize: "0.86rem" }}>
                        Curriculum coverage, published lessons, assigned teachers, and persistent student lesson completion rates.
                    </p>
                </div>
                <select className="input" style={{ width: "auto" }} value={classId} onChange={(e) => setClassId(e.target.value)} aria-label="Filter analytics by class">
                    <option value="">All Classes</option>
                    {(refs?.classes ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
            </div>

            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

            {loading ? (
                <div className="card"><LoadingSkeleton rows={6} height={28} /></div>
            ) : !data || data.courses.length === 0 ? (
                <div className="card"><EmptyState title="No analytics data available" description="Create and publish courses to track learner progress." /></div>
            ) : (
                <>
                    <section className="kpi-grid">
                        <div className="card kpi-card"><div className="kpi-label">Courses Tracked</div><div className="kpi-value">{data.summary.totalCourses}</div></div>
                        <div className="card kpi-card"><div className="kpi-label">Total Lessons</div><div className="kpi-value">{data.summary.totalLessons}</div><div className="kpi-meta">{data.summary.publishedLessons} published</div></div>
                        <div className="card kpi-card"><div className="kpi-label">Completed Lesson Records</div><div className="kpi-value">{data.summary.completedActivities}</div></div>
                        <div className="card kpi-card"><div className="kpi-label">Overall Completion Rate</div><div className="kpi-value">{data.summary.overallCompletionRate}%</div></div>
                    </section>

                    <div className="card">
                        <div className="table-wrap">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Course</th>
                                        <th>Status</th>
                                        <th>Units / Topics</th>
                                        <th>Lessons (Pub.)</th>
                                        <th>Resources</th>
                                        <th>Teachers</th>
                                        <th>Completion Rate</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.courses.map((c) => (
                                        <tr key={c.id}>
                                            <td><strong>{c.name}</strong><div className="text-muted" style={{ fontSize: "0.78rem" }}>{c.code} · {c.category || "General"}</div></td>
                                            <td><StatusBadge status={c.status} /></td>
                                            <td>{c.unitCount} / {c.topicCount}</td>
                                            <td>{c.totalLessons} ({c.publishedLessons})</td>
                                            <td>{c.resourceCount}</td>
                                            <td>{c.teacherCount}</td>
                                            <td style={{ minWidth: "160px" }}>
                                                <div className="row-wrap" style={{ justifyContent: "space-between", fontSize: "0.8rem", marginBottom: "4px" }}>
                                                    <span>{c.completionRate}%</span>
                                                    <span className="text-muted">{c.completedProgressRecords}/{c.totalProgressRecords}</span>
                                                </div>
                                                <div style={{ height: "7px", borderRadius: "999px", background: "var(--surface-muted)", overflow: "hidden" }}>
                                                    <div style={{ width: `${Math.min(100, c.completionRate)}%`, height: "100%", background: "var(--brand-coral)" }} />
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
