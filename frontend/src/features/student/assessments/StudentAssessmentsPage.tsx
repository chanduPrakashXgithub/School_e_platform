import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Calendar, ClipboardCheck, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    PaginationControls,
    StatusBadge
} from "../../../shared/components/StateViews";
import type {
    PaginationMeta,
    StudentAssessmentListItem,
    StudentSubjectSummary
} from "../../../shared/types/api";
import { usePreferences } from "../../preferences/preferencesContextDef";
import { studentAssessmentsApi } from "../api/student-assessments.api";
import { studentLearningApi } from "../api/student-learning.api";
import { formatErrorMessage } from "../utils/student-helpers";

const STATUS_TABS: Array<{ value: "ALL" | "ACTIVE" | "SCHEDULED" | "CLOSED"; label: string }> = [
    { value: "ALL", label: "All Assigned" },
    { value: "ACTIVE", label: "Open Now" },
    { value: "SCHEDULED", label: "Upcoming" },
    { value: "CLOSED", label: "Closed / Past" }
];

export function StudentAssessmentsPage() {
    const { formatDate, formatTime } = usePreferences();

    const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "SCHEDULED" | "CLOSED">("ALL");
    const [subjectId, setSubjectId] = useState("");
    const [page, setPage] = useState(1);

    const [subjects, setSubjects] = useState<StudentSubjectSummary[]>([]);
    const [items, setItems] = useState<StudentAssessmentListItem[]>([]);
    const [pagination, setPagination] = useState<PaginationMeta | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<{ message: string; code?: string } | null>(null);

    useEffect(() => {
        studentLearningApi.listSubjects("ALL")
            .then((res) => setSubjects(res.subjects ?? []))
            .catch(() => {
                // Subject filter list optional
            });
    }, []);

    const loadAssessments = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await studentAssessmentsApi.listAssessments({
                status: statusFilter,
                subjectId: subjectId || undefined,
                page,
                limit: 12
            });
            setItems(res.items ?? []);
            setPagination(res.pagination ?? null);
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to load your assessments."));
        } finally {
            setLoading(false);
        }
    }, [statusFilter, subjectId, page]);

    useEffect(() => {
        void loadAssessments();
    }, [loadAssessments]);

    return (
        <div className="stack-lg">
            <section className="card row-between" style={{ flexWrap: "wrap" }}>
                <div className="student-filter-pills" role="tablist" aria-label="Assessment status filter">
                    {STATUS_TABS.map((t) => (
                        <button
                            key={t.value}
                            type="button"
                            role="tab"
                            aria-selected={statusFilter === t.value}
                            className={`btn btn-sm ${statusFilter === t.value ? "btn-primary" : "btn-secondary"}`}
                            onClick={() => {
                                setStatusFilter(t.value);
                                setPage(1);
                            }}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                <label className="field" style={{ minWidth: "200px" }}>
                    <span className="sr-only">Filter by subject</span>
                    <select
                        className="select"
                        aria-label="Filter assessments by subject"
                        value={subjectId}
                        onChange={(e) => {
                            setSubjectId(e.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">All Subjects</option>
                        {subjects.map((s) => (
                            <option key={s.subjectId} value={s.subjectId}>{s.name}</option>
                        ))}
                    </select>
                </label>
            </section>

            {error ? (
                <ErrorBanner message={error.message} code={error.code} onRetry={() => void loadAssessments()} />
            ) : null}

            {loading ? (
                <div className="grid-2">
                    <div className="card"><LoadingSkeleton rows={4} /></div>
                    <div className="card"><LoadingSkeleton rows={4} /></div>
                </div>
            ) : items.length === 0 ? (
                <section className="card">
                    <EmptyState
                        icon={<ClipboardCheck size={22} />}
                        title="No assessments found"
                        description="Assigned quizzes and tests matching this filter will appear here once assigned to your section."
                    />
                </section>
            ) : (
                <>
                    <div className="grid-2">
                        {items.map((item) => (
                            <article key={item.assignmentId} className="card stack-md">
                                <div className="row-between">
                                    <div className="row-wrap" style={{ gap: "6px" }}>
                                        <span className="badge badge-navy">{item.subjectName}</span>
                                        <span className="badge badge-neutral">{item.assessmentType}</span>
                                    </div>
                                    <StatusBadge status={item.assignmentStatus} />
                                </div>

                                <div>
                                    <h2 className="card-title">{item.title}</h2>
                                    <p className="card-subtitle">
                                        {item.className} · Section {item.sectionName} · {item.totalMarks} marks
                                    </p>
                                </div>

                                <div className="stack-sm" style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                                    <div className="row-wrap" style={{ gap: "14px" }}>
                                        <span>
                                            <Clock size={13} style={{ verticalAlign: "middle", marginRight: "4px" }} aria-hidden="true" />
                                            {item.durationMinutes ? `${item.durationMinutes} min` : "No strict timer"}
                                        </span>
                                        <span>
                                            Attempts: <strong>{item.attemptsUsed}</strong> / {item.attemptLimit}
                                        </span>
                                    </div>
                                    <div>
                                        <Calendar size={13} style={{ verticalAlign: "middle", marginRight: "4px" }} aria-hidden="true" />
                                        Opens {formatDate(item.availableFrom)} {formatTime(item.availableFrom)} · Due {formatDate(item.availableUntil)} {formatTime(item.availableUntil)}
                                    </div>
                                </div>

                                <div className="row-between" style={{ marginTop: "auto", paddingTop: "6px", borderTop: "1px solid var(--border-subtle)" }}>
                                    <span className="card-subtitle">
                                        {item.assignmentStatus === "ACTIVE" ? "Eligible for attempt" : "Details & attempts"}
                                    </span>
                                    <Link className="btn btn-primary btn-sm" to={`/student/assessments/${item.assignmentId}`}>
                                        {item.assignmentStatus === "ACTIVE" ? "Open Assessment" : "View Details"}
                                        <ArrowRight size={14} aria-hidden="true" />
                                    </Link>
                                </div>
                            </article>
                        ))}
                    </div>

                    {pagination ? (
                        <PaginationControls
                            page={pagination.page}
                            totalPages={pagination.totalPages}
                            total={pagination.total}
                            onPageChange={setPage}
                        />
                    ) : null}
                </>
            )}
        </div>
    );
}
