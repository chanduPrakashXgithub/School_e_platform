import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, BookOpen, FolderOpen, Layers } from "lucide-react";
import { EmptyState, ErrorBanner, LoadingSkeleton } from "../../../shared/components/StateViews";
import { teacherWorkspaceApi, type TeacherCourseCard } from "../api/teacher-workspace.api";

export function MyCoursesPage() {
    const [courses, setCourses] = useState<TeacherCourseCard[]>([]);
    const [summary, setSummary] = useState({ totalCourses: 0, totalSections: 0, totalApprovedResources: 0, totalPreparedLessons: 0, totalPublishedLessons: 0, totalDraftLessons: 0, lessonsNeedingReview: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true); setError(null);
        try {
            const res = await teacherWorkspaceApi.getMyCourses();
            setCourses(res.courses);
            setSummary(res.summary);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load your assigned courses.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { void load(); }, [load]);

    if (loading) return <div className="card"><LoadingSkeleton rows={5} height={28} /></div>;
    if (error) return <ErrorBanner message={error} onRetry={() => void load()} />;

    return (
        <div className="stack-lg">
            <section className="kpi-grid">
                <div className="card kpi-card"><span className="kpi-label">Assigned Courses</span><div className="kpi-value">{summary.totalCourses}</div><div className="kpi-meta">{summary.totalSections} section assignment(s)</div></div>
                <div className="card kpi-card"><span className="kpi-label">Approved Resources</span><div className="kpi-value">{summary.totalApprovedResources}</div><div className="kpi-meta">Course Admin published</div></div>
                <div className="card kpi-card"><span className="kpi-label">My Lessons</span><div className="kpi-value">{summary.totalPreparedLessons}</div><div className="kpi-meta">{summary.totalPublishedLessons} published · {summary.totalDraftLessons} draft</div></div>
                <div className="card kpi-card"><span className="kpi-label">Needs Source Review</span><div className="kpi-value">{summary.lessonsNeedingReview}</div><div className="kpi-meta">Updated curriculum alerts</div></div>
            </section>

            {summary.lessonsNeedingReview > 0 ? (
                <div className="card row-wrap" style={{ borderLeft: "4px solid var(--status-warning-text)", gap: "10px" }}>
                    <AlertTriangle size={18} style={{ color: "var(--status-warning-text)" }} />
                    <span>{summary.lessonsNeedingReview} lesson(s) reference curriculum sources updated by Course Admin. Open Teaching Studio to review.</span>
                </div>
            ) : null}

            {courses.length === 0 ? (
                <div className="card"><EmptyState title="No courses assigned yet" description="Ask your Course Admin to assign you to subjects, classes, and sections." /></div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "16px" }}>
                    {courses.map((c) => (
                        <article key={c.courseKey} className="card stack-md">
                            <div>
                                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--brand-coral-text)", textTransform: "uppercase" }}>
                                    {c.academicYearName} · {c.subjectCode}
                                </div>
                                <h2 style={{ margin: "4px 0 0", fontSize: "1.18rem", color: "var(--brand-navy)" }}>
                                    {c.className} — {c.subjectName}
                                </h2>
                                <div className="text-muted" style={{ fontSize: "0.84rem", marginTop: "4px" }}>
                                    Assigned sections: <strong>{c.sections.map((s) => s.sectionName).join(", ")}</strong>
                                </div>
                            </div>

                            <div className="grid-2" style={{ gap: "8px", fontSize: "0.84rem" }}>
                                <div style={{ padding: "8px 10px", background: "var(--surface-muted)", borderRadius: "var(--radius-sm)" }}>
                                    <strong>{c.chapterCount}</strong> chapters · <strong>{c.topicCount}</strong> topics
                                </div>
                                <div style={{ padding: "8px 10px", background: "var(--surface-muted)", borderRadius: "var(--radius-sm)" }}>
                                    <strong>{c.approvedResourceCount}</strong> approved source(s)
                                </div>
                                <div style={{ padding: "8px 10px", background: "var(--surface-muted)", borderRadius: "var(--radius-sm)" }}>
                                    <strong>{c.publishedLessonCount}</strong> published lesson(s)
                                </div>
                                <div style={{ padding: "8px 10px", background: "var(--surface-muted)", borderRadius: "var(--radius-sm)" }}>
                                    <strong>{c.draftLessonCount}</strong> draft lesson(s)
                                </div>
                            </div>

                            <div className="row-wrap" style={{ gap: "8px", marginTop: "auto" }}>
                                <Link to={`/teacher/teaching-resources?subjectId=${c.subjectId}&classId=${c.classId}`} className="btn btn-secondary btn-sm">
                                    <FolderOpen size={14} /> Teaching Resources
                                </Link>
                                <Link to={`/teacher/studio-workspace?subjectId=${c.subjectId}&classId=${c.classId}`} className="btn btn-primary btn-sm">
                                    <Layers size={14} /> Open Studio
                                </Link>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            <div className="card row-wrap" style={{ justifyContent: "space-between", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                <span className="row-wrap" style={{ gap: "8px" }}><BookOpen size={16} /> Teachers teaching the same subject in different sections share the official Course Admin curriculum while keeping lessons independent.</span>
            </div>
        </div>
    );
}
