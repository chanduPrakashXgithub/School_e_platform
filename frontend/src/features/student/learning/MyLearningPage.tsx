import { useCallback, useEffect, useState } from "react";
import { ArrowRight, BookOpen, Clock, Search, Sparkles } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    PaginationControls,
    StatusBadge,
    UnavailableNotice
} from "../../../shared/components/StateViews";
import type {
    PaginationMeta,
    StudentAccessStatus,
    StudentLessonSummaryItem,
    StudentSubjectSummary
} from "../../../shared/types/api";
import { studentLearningApi, type StudentLearningScope } from "../api/student-learning.api";
import { formatErrorMessage } from "../utils/student-helpers";

const SCOPE_OPTIONS: Array<{ value: StudentLearningScope; label: string }> = [
    { value: "CURRENT", label: "Current Term" },
    { value: "REVISION", label: "Revision History" },
    { value: "ALL", label: "All Accessible" },
    { value: "UNLOCKED", label: "Unlocked Ahead" }
];

export function MyLearningPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const initialSearch = searchParams.get("search") || "";

    const [learningScope, setLearningScope] = useState<StudentLearningScope>("CURRENT");
    const [statusFilter, setStatusFilter] = useState<"ALL" | "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED">("ALL");
    const [subjectFilter, setSubjectFilter] = useState<string>("");
    const [searchInput, setSearchInput] = useState(initialSearch);
    const [appliedSearch, setAppliedSearch] = useState(initialSearch);
    const [page, setPage] = useState(1);

    const [accessStatus, setAccessStatus] = useState<StudentAccessStatus>("ACTIVE_ENROLLMENT");
    const [subjects, setSubjects] = useState<StudentSubjectSummary[]>([]);
    const [lessons, setLessons] = useState<StudentLessonSummaryItem[]>([]);
    const [pagination, setPagination] = useState<PaginationMeta | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<{ message: string; code?: string } | null>(null);

    useEffect(() => {
        const paramSearch = searchParams.get("search") || "";
        if (paramSearch !== appliedSearch) {
            setSearchInput(paramSearch);
            setAppliedSearch(paramSearch);
            setPage(1);
        }
    }, [searchParams, appliedSearch]);

    const loadCatalogue = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const subjectScope = learningScope === "UNLOCKED" ? "CURRENT" : learningScope;
            const [subRes, lesRes] = await Promise.all([
                learningScope === "UNLOCKED"
                    ? Promise.resolve({ accessStatus: "ACTIVE_ENROLLMENT" as StudentAccessStatus, subjects: [] })
                    : studentLearningApi.listSubjects(subjectScope),
                studentLearningApi.listLessons({
                    learningScope,
                    status: statusFilter,
                    subjectId: subjectFilter || undefined,
                    search: appliedSearch || undefined,
                    page,
                    limit: 12
                })
            ]);
            setAccessStatus(lesRes.accessStatus);
            setSubjects(subRes.subjects ?? []);
            setLessons(lesRes.lessons ?? []);
            setPagination(lesRes.pagination ?? null);
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to load learning catalogue."));
        } finally {
            setLoading(false);
        }
    }, [learningScope, statusFilter, subjectFilter, appliedSearch, page]);

    useEffect(() => {
        void loadCatalogue();
    }, [loadCatalogue]);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = searchInput.trim();
        setAppliedSearch(trimmed);
        setPage(1);
        if (trimmed) {
            setSearchParams({ search: trimmed });
        } else {
            setSearchParams({});
        }
    };

    const handleScopeChange = (nextScope: StudentLearningScope) => {
        setLearningScope(nextScope);
        setSubjectFilter("");
        setPage(1);
    };

    return (
        <div className="stack-lg">
            {/* Scope & Filters */}
            <section className="card stack-md">
                <div className="row-between" style={{ flexWrap: "wrap" }}>
                    <div className="student-filter-pills" role="tablist" aria-label="Learning scope">
                        {SCOPE_OPTIONS.map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                role="tab"
                                aria-selected={learningScope === opt.value}
                                className={`btn btn-sm ${learningScope === opt.value ? "btn-primary" : "btn-secondary"}`}
                                onClick={() => handleScopeChange(opt.value)}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>

                    <form onSubmit={handleSearchSubmit} className="row-wrap" style={{ gap: "8px" }}>
                        <div style={{ position: "relative" }}>
                            <input
                                type="search"
                                className="input"
                                style={{ paddingLeft: "32px", minWidth: "220px" }}
                                placeholder="Search published lessons..."
                                aria-label="Search published lessons"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                            />
                            <Search
                                size={15}
                                aria-hidden="true"
                                style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }}
                            />
                        </div>
                        <button type="submit" className="btn btn-primary btn-sm">Search</button>
                    </form>
                </div>

                <div className="row-wrap">
                    <label className="field" style={{ minWidth: "180px" }}>
                        <span className="field-label">Subject</span>
                        <select
                            className="select"
                            value={subjectFilter}
                            onChange={(e) => {
                                setSubjectFilter(e.target.value);
                                setPage(1);
                            }}
                        >
                            <option value="">All Enrolled Subjects</option>
                            {subjects.map((s) => (
                                <option key={s.subjectId} value={s.subjectId}>{s.name} ({s.code})</option>
                            ))}
                        </select>
                    </label>

                    <label className="field" style={{ minWidth: "180px" }}>
                        <span className="field-label">Completion Status</span>
                        <select
                            className="select"
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value as "ALL" | "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED");
                                setPage(1);
                            }}
                        >
                            <option value="ALL">All Statuses</option>
                            <option value="NOT_STARTED">Not Started</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="COMPLETED">Completed</option>
                        </select>
                    </label>
                </div>
            </section>

            {accessStatus === "NO_ACTIVE_ENROLLMENT" && learningScope === "CURRENT" ? (
                <UnavailableNotice
                    label="Current Term Learning"
                    reason="No active class enrollment was found for the current year. Switch to Revision History to access permitted lessons from earlier classes."
                />
            ) : null}

            {error ? (
                <ErrorBanner message={error.message} code={error.code} onRetry={() => void loadCatalogue()} />
            ) : null}

            {/* Subjects Overview Cards */}
            {learningScope !== "UNLOCKED" ? (
                <section className="stack-md" aria-labelledby="my-learning-subjects">
                    <div className="row-between">
                        <h2 id="my-learning-subjects" className="card-title">Subjects ({subjects.length})</h2>
                    </div>
                    {loading ? (
                        <div className="grid-3">
                            <div className="card"><LoadingSkeleton rows={3} /></div>
                            <div className="card"><LoadingSkeleton rows={3} /></div>
                            <div className="card"><LoadingSkeleton rows={3} /></div>
                        </div>
                    ) : subjects.length === 0 ? (
                        <EmptyState
                            title="No enrolled subjects in this scope"
                            description="Published lessons and subjects within your authorized class/section scope will appear here."
                        />
                    ) : (
                        <div className="grid-3">
                            {subjects.map((sub) => {
                                const pct = sub.publishedLessonCount > 0
                                    ? Math.round((sub.completedLessonsCount / sub.publishedLessonCount) * 100)
                                    : 0;
                                return (
                                    <Link
                                        key={sub.subjectId}
                                        to={`/student/learning/subjects/${sub.subjectId}?scope=${learningScope}`}
                                        className="card stack-sm"
                                        style={{ display: "flex" }}
                                    >
                                        <div className="row-between">
                                            <span className="badge badge-navy">{sub.code}</span>
                                            <span className="card-subtitle">{pct}% complete</span>
                                        </div>
                                        <strong style={{ fontSize: "1.06rem", marginTop: "4px" }}>{sub.name}</strong>
                                        <div className="student-progress-track">
                                            <div className="student-progress-fill accent" style={{ width: `${pct}%` }} />
                                        </div>
                                        <div className="row-between" style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                                            <span>{sub.publishedLessonCount} lessons · {sub.topicCount} topics</span>
                                            <span className="student-tool-link">Chapters <ArrowRight size={13} aria-hidden="true" /></span>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </section>
            ) : (
                <section className="card">
                    <EmptyState
                        icon={<Sparkles size={20} />}
                        title="No unlocked cross-grade lessons yet"
                        description="Teacher-unlocked future lessons appear here when explicitly assigned outside your active class enrollment."
                    />
                </section>
            )}

            {/* Published Lessons Catalogue */}
            {learningScope !== "UNLOCKED" ? (
                <section className="card stack-md" aria-labelledby="my-learning-lessons">
                    <div className="row-between">
                        <div>
                            <h2 id="my-learning-lessons" className="card-title">Published Lessons</h2>
                            <p className="card-subtitle">Only published, student-safe lessons in your permitted scope</p>
                        </div>
                    </div>

                    {loading ? (
                        <LoadingSkeleton rows={4} height={22} />
                    ) : lessons.length === 0 ? (
                        <EmptyState
                            icon={<BookOpen size={20} />}
                            title="No matching published lessons"
                            description="Try adjusting your search query, completion status filter, or learning scope."
                            action={
                                (appliedSearch || statusFilter !== "ALL" || subjectFilter) ? (
                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        onClick={() => {
                                            setSearchInput("");
                                            setAppliedSearch("");
                                            setStatusFilter("ALL");
                                            setSubjectFilter("");
                                            setSearchParams({});
                                            setPage(1);
                                        }}
                                    >
                                        Reset filters
                                    </button>
                                ) : undefined
                            }
                        />
                    ) : (
                        <>
                            <div className="grid-2">
                                {lessons.map((lesson) => (
                                    <div key={lesson.lessonId} className="card-elevated stack-sm" style={{ padding: "16px" }}>
                                        <div className="row-between">
                                            <div className="row-wrap" style={{ gap: "6px" }}>
                                                <span className="badge badge-neutral">{lesson.subjectName}</span>
                                                {lesson.learningScope === "REVISION" ? (
                                                    <span className="badge badge-warning">Revision</span>
                                                ) : null}
                                            </div>
                                            <StatusBadge status={lesson.progressState} />
                                        </div>

                                        <strong style={{ fontSize: "1.02rem" }}>{lesson.title}</strong>
                                        {lesson.description ? (
                                            <p className="card-subtitle" style={{ margin: 0 }}>{lesson.description}</p>
                                        ) : null}

                                        <div className="row-between" style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                                            <span>
                                                <Clock size={13} style={{ verticalAlign: "middle", marginRight: "4px" }} aria-hidden="true" />
                                                {lesson.durationMinutes || 0} min
                                                {lesson.primaryTopicTitle ? ` · ${lesson.primaryTopicTitle}` : ""}
                                            </span>
                                            <span>{lesson.completionPercentage}%</span>
                                        </div>

                                        <div className="student-progress-track">
                                            <div
                                                className="student-progress-fill"
                                                style={{ width: `${lesson.completionPercentage}%` }}
                                            />
                                        </div>

                                        <div className="row-between" style={{ marginTop: "4px" }}>
                                            <span className="card-subtitle">{lesson.className} · v{lesson.versionNumber}</span>
                                            <Link className="btn btn-primary btn-sm" to={`/student/lessons/${lesson.lessonId}`}>
                                                {lesson.progressState === "COMPLETED"
                                                    ? "Review Lesson"
                                                    : lesson.progressState === "IN_PROGRESS"
                                                        ? "Resume Lesson"
                                                        : "Start Lesson"}
                                                <ArrowRight size={14} aria-hidden="true" />
                                            </Link>
                                        </div>
                                    </div>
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
                </section>
            ) : null}
        </div>
    );
}
