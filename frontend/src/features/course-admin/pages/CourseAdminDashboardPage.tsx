import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, FileCheck2, GraduationCap, Layers, UserCheck } from "lucide-react";
import { EmptyState, ErrorBanner, LoadingSkeleton, StatusBadge } from "../../../shared/components/StateViews";
import { courseAdminApi, type DashboardData } from "../api/course-admin.api";
import { courseAdminPlatformApi, type PlatformOverview } from "../api/course-admin-platform.api";

export function CourseAdminDashboardPage() {
    const [data, setData] = useState<DashboardData | null>(null);
    const [overview, setOverview] = useState<PlatformOverview | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [res, ov] = await Promise.all([
                courseAdminApi.getDashboard(),
                courseAdminPlatformApi.getPlatformOverview()
            ]);
            setData(res);
            setOverview(ov);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load Course Admin dashboard.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    if (loading) {
        return (
            <div className="stack-lg">
                <div className="kpi-grid">
                    <div className="card"><LoadingSkeleton rows={2} height={24} /></div>
                    <div className="card"><LoadingSkeleton rows={2} height={24} /></div>
                    <div className="card"><LoadingSkeleton rows={2} height={24} /></div>
                    <div className="card"><LoadingSkeleton rows={2} height={24} /></div>
                </div>
                <div className="card"><LoadingSkeleton rows={5} height={22} /></div>
            </div>
        );
    }

    if (error) {
        return <ErrorBanner message={error} onRetry={() => void load()} />;
    }

    if (!data) return null;

    const { summary, profile, courses, recentActivity } = data;

    return (
        <div className="stack-lg">
            <section className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
                <div>
                    <h1 className="page-title" style={{ margin: 0 }}>Welcome, {profile.name}</h1>
                    <p className="text-muted" style={{ margin: "4px 0 0" }}>
                        {profile.jobTitle} · {profile.schoolName} · Scope: {profile.isSchoolWide ? "All school courses" : `${profile.assignedCourseCount} assigned course(s)`}
                    </p>
                </div>
                <div className="row-wrap" style={{ gap: "10px" }}>
                    <Link to="/course-admin/upload" className="btn btn-primary">
                        Upload Resources <ArrowRight size={15} />
                    </Link>
                    <Link to="/course-admin/content-library" className="btn btn-secondary">
                        Content Library ({overview?.resourcesTotal ?? 0})
                    </Link>
                </div>
            </section>

            {overview ? (
                <section className="kpi-grid" aria-label="Academic and ingestion metrics">
                    <div className="card kpi-card">
                        <span className="kpi-label">Academic Structure</span>
                        <div className="kpi-value">{overview.classes} / {overview.sections}</div>
                        <div className="kpi-meta">{overview.academicYears} year(s) · {overview.subjects} subjects</div>
                    </div>
                    <div className="card kpi-card">
                        <span className="kpi-label">Curriculum Depth</span>
                        <div className="kpi-value">{overview.chapters} / {overview.topics}</div>
                        <div className="kpi-meta">Chapters / Topics · {overview.subjectsAwaitingCurriculum.length} awaiting setup</div>
                    </div>
                    <div className="card kpi-card">
                        <span className="kpi-label">Source Library</span>
                        <div className="kpi-value">{overview.resourcesTotal}</div>
                        <div className="kpi-meta">{overview.resourcesPublished} published · {overview.resourcesReviewRequired} review req.</div>
                    </div>
                    <div className="card kpi-card">
                        <span className="kpi-label">Pipeline & Live</span>
                        <div className="kpi-value">{overview.resourcesProcessing}</div>
                        <div className="kpi-meta">{overview.resourcesFailed} failed · {overview.liveSessionsTotal} live sessions</div>
                    </div>
                </section>
            ) : null}

            <section className="kpi-grid" aria-label="Course Admin key metrics">
                <div className="card kpi-card">
                    <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                        <span className="kpi-label">Courses</span>
                        <BookOpen size={18} style={{ color: "var(--brand-coral)" }} />
                    </div>
                    <div className="kpi-value">{summary.coursesTotal}</div>
                    <div className="kpi-meta">{summary.coursesPublished} published · {summary.coursesDraft} draft</div>
                </div>

                <div className="card kpi-card">
                    <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                        <span className="kpi-label">Lessons</span>
                        <Layers size={18} style={{ color: "var(--brand-coral)" }} />
                    </div>
                    <div className="kpi-value">{summary.lessonsTotal}</div>
                    <div className="kpi-meta">{summary.lessonsPublished} published · {summary.lessonsDraft} draft</div>
                </div>

                <div className="card kpi-card">
                    <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                        <span className="kpi-label">Pending Reviews</span>
                        <FileCheck2 size={18} style={{ color: "var(--brand-coral)" }} />
                    </div>
                    <div className="kpi-value">{summary.pendingReviews}</div>
                    <div className="kpi-meta">{summary.approvedReviews} approved · {summary.rejectedReviews} rejected</div>
                </div>

                <div className="card kpi-card">
                    <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                        <span className="kpi-label">Active Enrollments</span>
                        <GraduationCap size={18} style={{ color: "var(--brand-coral)" }} />
                    </div>
                    <div className="kpi-value">{summary.activeEnrollments}</div>
                    <div className="kpi-meta">{summary.assignedTeachers} active teachers · {summary.lessonCompletionRate}% completion</div>
                </div>
            </section>

            <div className="grid-2">
                <section className="card stack-md">
                    <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                        <h2 className="section-title" style={{ margin: 0 }}>Courses Overview</h2>
                        <Link to="/course-admin/courses" className="btn btn-ghost btn-sm">View all</Link>
                    </div>

                    {courses.length === 0 ? (
                        <EmptyState title="No courses yet" description="Create your first course to start organizing modules, lessons, and teachers." />
                    ) : (
                        <div className="table-wrap">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Course</th>
                                        <th>Category</th>
                                        <th>Status</th>
                                        <th>Modules</th>
                                        <th>Lessons</th>
                                        <th>Teachers</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {courses.map((c) => (
                                        <tr key={c.id}>
                                            <td>
                                                <Link to={`/course-admin/courses/${c.id}`} style={{ fontWeight: 600, color: "var(--brand-navy)" }}>
                                                    {c.name}
                                                </Link>
                                                <div className="text-muted" style={{ fontSize: "0.78rem" }}>{c.code}</div>
                                            </td>
                                            <td>{c.category || "—"}</td>
                                            <td><StatusBadge status={c.status} /></td>
                                            <td>{c.unitCount ?? 0}</td>
                                            <td>{c.publishedLessons ?? 0}</td>
                                            <td>{c.teacherCount ?? 0}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section className="card stack-md">
                    <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                        <h2 className="section-title" style={{ margin: 0 }}>Recent Course Activity</h2>
                        <Link to="/course-admin/settings" className="btn btn-ghost btn-sm">Audit log</Link>
                    </div>

                    {recentActivity.length === 0 ? (
                        <EmptyState title="No recent activity" description="Course updates, reviews, and assignments will appear here." />
                    ) : (
                        <div className="stack-sm">
                            {recentActivity.map((item) => (
                                <div key={item.id} style={{ padding: "10px 12px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)" }}>
                                    <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                                        <strong style={{ fontSize: "0.86rem" }}>{item.action.replaceAll("_", " ")}</strong>
                                        <span className="text-muted" style={{ fontSize: "0.75rem" }}>
                                            {new Date(item.occurredAt).toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="text-muted" style={{ fontSize: "0.79rem", marginTop: "2px" }}>
                                        {item.entityType}{item.entityId ? ` #${item.entityId}` : ""} · by {item.actorName || "Course Admin"}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="row-wrap" style={{ gap: "8px", paddingTop: "6px" }}>
                        <Link to="/course-admin/teachers" className="btn btn-secondary btn-sm">
                            <UserCheck size={14} /> Assign Teachers
                        </Link>
                        <Link to="/course-admin/enrollments" className="btn btn-secondary btn-sm">
                            <GraduationCap size={14} /> Manage Enrollments
                        </Link>
                    </div>
                </section>
            </div>
        </div>
    );
}
