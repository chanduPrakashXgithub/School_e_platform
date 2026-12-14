import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, ChevronRight, Target } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { EmptyState, ErrorBanner, LoadingSkeleton, StatusBadge } from "../../../shared/components/StateViews";
import type { StudentChapterItem, StudentLessonSummaryItem } from "../../../shared/types/api";
import { studentLearningApi } from "../api/student-learning.api";
import { formatErrorMessage } from "../utils/student-helpers";

export function SubjectDetailPage() {
    const { subjectId = "" } = useParams();
    const [searchParams] = useSearchParams();
    const scopeParam = searchParams.get("scope");
    const learningScope: "CURRENT" | "REVISION" | "ALL" =
        scopeParam === "REVISION" || scopeParam === "ALL" ? scopeParam : "CURRENT";

    const [subject, setSubject] = useState<{ subjectId: string; name: string; code: string } | null>(null);
    const [chapters, setChapters] = useState<StudentChapterItem[]>([]);
    const [lessons, setLessons] = useState<StudentLessonSummaryItem[]>([]);
    const [expandedChapters, setExpandedChapters] = useState<Set<string>>(new Set());
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<{ message: string; code?: string } | null>(null);

    const loadSubjectDetail = useCallback(async () => {
        if (!subjectId) return;
        setLoading(true);
        setError(null);
        try {
            const [chapRes, lesRes] = await Promise.all([
                studentLearningApi.listSubjectChapters(subjectId, learningScope),
                studentLearningApi.listLessons({ subjectId, learningScope, limit: 100 })
            ]);
            setSubject(chapRes.subject);
            setChapters(chapRes.chapters ?? []);
            setLessons(lesRes.lessons ?? []);
            if (chapRes.chapters?.length > 0) {
                setExpandedChapters(new Set([chapRes.chapters[0].chapterId]));
            }
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to load subject curriculum."));
        } finally {
            setLoading(false);
        }
    }, [subjectId, learningScope]);

    useEffect(() => {
        void loadSubjectDetail();
    }, [loadSubjectDetail]);

    const toggleChapter = (chapterId: string) => {
        setExpandedChapters((prev) => {
            const next = new Set(prev);
            if (next.has(chapterId)) next.delete(chapterId);
            else next.add(chapterId);
            return next;
        });
    };

    if (loading) {
        return <div className="card"><LoadingSkeleton rows={6} height={24} /></div>;
    }

    if (error) {
        return (
            <div className="stack-md">
                <div>
                    <Link className="btn btn-secondary btn-sm" to="/student/learning">
                        <ArrowLeft size={14} aria-hidden="true" /> Back to My Learning
                    </Link>
                </div>
                <ErrorBanner message={error.message} code={error.code} onRetry={() => void loadSubjectDetail()} />
            </div>
        );
    }

    const ungroupedLessons = lessons.filter((l) => !l.primaryTopicId);

    return (
        <div className="stack-lg">
            <section className="card row-between" style={{ flexWrap: "wrap" }}>
                <div>
                    <Link className="btn btn-ghost btn-sm" to="/student/learning" style={{ paddingLeft: 0 }}>
                        <ArrowLeft size={14} aria-hidden="true" /> Back to My Learning
                    </Link>
                    <div className="row-wrap" style={{ marginTop: "6px" }}>
                        <h2 className="page-title">{subject?.name || "Subject"}</h2>
                        {subject?.code ? <span className="badge badge-navy">{subject.code}</span> : null}
                        <span className="badge badge-neutral">{learningScope}</span>
                    </div>
                    <p className="page-subtitle">
                        {chapters.length} chapters · {lessons.length} published lessons accessible
                    </p>
                </div>
            </section>

            {chapters.length === 0 && lessons.length === 0 ? (
                <EmptyState
                    title="No published curriculum yet"
                    description="No active chapters or published lessons are available for this subject in your scope."
                    action={<Link className="btn btn-primary btn-sm" to="/student/learning">Browse other subjects</Link>}
                />
            ) : (
                <div className="stack-md">
                    {chapters.map((chapter) => {
                        const isOpen = expandedChapters.has(chapter.chapterId);
                        return (
                            <section key={chapter.chapterId} className="card stack-md">
                                <button
                                    type="button"
                                    className="row-between"
                                    style={{ width: "100%", textAlign: "left", background: "transparent", border: 0, padding: 0 }}
                                    aria-expanded={isOpen}
                                    onClick={() => toggleChapter(chapter.chapterId)}
                                >
                                    <div>
                                        <span className="card-subtitle">{chapter.unitTitle}</span>
                                        <h3 style={{ margin: "2px 0 0", fontSize: "1.08rem", color: "var(--text-primary)" }}>
                                            {chapter.title}
                                        </h3>
                                    </div>
                                    <div className="row-wrap" style={{ gap: "10px" }}>
                                        <span className="badge badge-neutral">
                                            {chapter.completedLessonsCount}/{chapter.publishedLessonCount} lessons
                                        </span>
                                        {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                                    </div>
                                </button>

                                {isOpen ? (
                                    <div className="stack-md" style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "14px" }}>
                                        {chapter.topics.length === 0 ? (
                                            <p className="card-subtitle">No active topics listed under this chapter.</p>
                                        ) : (
                                            chapter.topics.map((topic) => {
                                                const topicLessons = lessons.filter((l) => l.primaryTopicId === topic.topicId);
                                                return (
                                                    <div key={topic.topicId} className="card-elevated stack-sm" style={{ padding: "14px 16px" }}>
                                                        <div className="row-between" style={{ flexWrap: "wrap" }}>
                                                            <div>
                                                                <strong style={{ fontSize: "0.96rem" }}>{topic.title}</strong>
                                                                {topic.description ? (
                                                                    <p className="card-subtitle" style={{ margin: "2px 0 0" }}>{topic.description}</p>
                                                                ) : null}
                                                            </div>
                                                            <span className="badge badge-neutral">
                                                                {topic.completedLessonsCount}/{topic.publishedLessonCount} completed
                                                            </span>
                                                        </div>

                                                        {topic.objectives.length > 0 ? (
                                                            <div className="stack-sm" style={{ marginTop: "4px" }}>
                                                                <span className="field-label">
                                                                    <Target size={13} style={{ verticalAlign: "middle", marginRight: "4px" }} />
                                                                    Learning Objectives
                                                                </span>
                                                                <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                                                                    {topic.objectives.map((obj) => (
                                                                        <li key={obj.objectiveId}>{obj.text}</li>
                                                                    ))}
                                                                </ul>
                                                            </div>
                                                        ) : null}

                                                        {topicLessons.length > 0 ? (
                                                            <div className="stack-sm" style={{ marginTop: "6px" }}>
                                                                {topicLessons.map((les) => (
                                                                    <div key={les.lessonId} className="row-between" style={{ padding: "8px 10px", background: "var(--brand-cream-soft)", borderRadius: "var(--radius-xs)", flexWrap: "wrap" }}>
                                                                        <div>
                                                                            <div className="row-wrap" style={{ gap: "8px" }}>
                                                                                <strong style={{ fontSize: "0.88rem" }}>{les.title}</strong>
                                                                                <StatusBadge status={les.progressState} />
                                                                            </div>
                                                                            <span className="card-subtitle">{les.durationMinutes} min · {les.completionPercentage}%</span>
                                                                        </div>
                                                                        <Link className="btn btn-primary btn-sm" to={`/student/lessons/${les.lessonId}`}>
                                                                            {les.progressState === "COMPLETED" ? "Review" : "Open Lesson"} <ArrowRight size={13} />
                                                                        </Link>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        ) : (
                                                            <p className="card-subtitle">No published lessons attached to this topic yet.</p>
                                                        )}
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>
                                ) : null}
                            </section>
                        );
                    })}

                    {ungroupedLessons.length > 0 ? (
                        <section className="card stack-sm">
                            <h3 className="card-title">Additional Subject Lessons</h3>
                            {ungroupedLessons.map((les) => (
                                <div key={les.lessonId} className="card-elevated row-between" style={{ padding: "12px 14px" }}>
                                    <div>
                                        <strong>{les.title}</strong>
                                        <div className="row-wrap" style={{ marginTop: "4px" }}>
                                            <StatusBadge status={les.progressState} />
                                            <span className="card-subtitle">{les.durationMinutes} min</span>
                                        </div>
                                    </div>
                                    <Link className="btn btn-primary btn-sm" to={`/student/lessons/${les.lessonId}`}>
                                        Open Lesson <ArrowRight size={14} />
                                    </Link>
                                </div>
                            ))}
                        </section>
                    ) : null}
                </div>
            )}
        </div>
    );
}
