import { useCallback, useEffect, useRef, useState } from "react";
import {
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    FileText,
    Sparkles,
    Target
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { resolveApiUrl } from "../../../shared/api/client";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    StatusBadge
} from "../../../shared/components/StateViews";
import type { StudentLessonBlock, StudentLessonDetailResponse } from "../../../shared/types/api";
import { studentLearningApi } from "../api/student-learning.api";
import { formatErrorMessage } from "../utils/student-helpers";

function LessonBlockView({
    block,
    slideIndex,
    onSlideChange
}: {
    block: StudentLessonBlock;
    slideIndex: number;
    onSlideChange: (nextIdx: number) => void;
}) {
    const [selectedOption, setSelectedOption] = useState<string>("");

    const data = block.contentData || {};
    const textContent = typeof data.text === "string"
        ? data.text
        : typeof data.body === "string"
            ? data.body
            : typeof data.content === "string"
                ? data.content
                : null;
    const directMediaUrl = typeof data.mediaDownloadUrl === "string" ? resolveApiUrl(data.mediaDownloadUrl) : null;
    const externalUrl = typeof data.url === "string" ? data.url : typeof data.linkUrl === "string" ? data.linkUrl : null;
    const activity = (data.activity && typeof data.activity === "object")
        ? (data.activity as { instructions?: string; interactionType?: string; interactionConfig?: { options?: string[] } })
        : null;

    const slides = block.presentation?.slides || [];
    const safeSlideIdx = slides.length > 0 ? Math.max(0, Math.min(slideIndex, slides.length - 1)) : 0;
    const currentSlide = slides[safeSlideIdx];

    return (
        <article className="card-elevated stack-md" style={{ padding: "18px" }}>
            <div className="row-between">
                <div className="row-wrap" style={{ gap: "8px" }}>
                    <span className="badge badge-neutral">{block.blockType.replace(/_/g, " ")}</span>
                    <h4 style={{ margin: 0, fontSize: "1rem" }}>{block.title}</h4>
                </div>
                {block.durationMinutes > 0 ? (
                    <span className="card-subtitle">{block.durationMinutes} min</span>
                ) : null}
            </div>

            {textContent ? (
                <div style={{ whiteSpace: "pre-wrap", color: "var(--text-primary)", fontSize: "0.94rem", lineHeight: 1.65 }}>
                    {textContent}
                </div>
            ) : null}

            {/* Presentation Slide Viewer (student-visible slides only, speaker notes stripped by backend) */}
            {block.presentation && slides.length > 0 && currentSlide ? (
                <div className="card stack-sm" style={{ background: "var(--brand-cream-soft)" }}>
                    <div className="row-between">
                        <strong>{block.presentation.title} — {currentSlide.title || `Slide ${safeSlideIdx + 1}`}</strong>
                        <span className="badge badge-navy">Slide {safeSlideIdx + 1} of {slides.length}</span>
                    </div>
                    <div className="stack-sm" style={{ minHeight: "120px", padding: "12px", background: "var(--brand-surface-elevated)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)" }}>
                        {currentSlide.elements.length === 0 ? (
                            <p className="card-subtitle">{currentSlide.title || "Slide content"}</p>
                        ) : (
                            currentSlide.elements.map((el) => {
                                const elText = typeof el.elementData?.text === "string" ? el.elementData.text : null;
                                return (
                                    <div key={el.id} className="stack-sm">
                                        {elText ? <p style={{ margin: 0 }}>{elText}</p> : null}
                                        {el.mediaAssets.map((ma) =>
                                            ma.downloadUrl ? (
                                                <img
                                                    key={ma.mediaAssetId}
                                                    src={resolveApiUrl(ma.downloadUrl)}
                                                    alt={currentSlide.title || "Lesson visual"}
                                                    style={{ maxWidth: "100%", borderRadius: "var(--radius-xs)", maxHeight: "360px", objectFit: "contain" }}
                                                />
                                            ) : null
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                    <div className="row-between">
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={safeSlideIdx <= 0}
                            onClick={() => onSlideChange(safeSlideIdx - 1)}
                        >
                            <ChevronLeft size={14} aria-hidden="true" /> Previous Slide
                        </button>
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={safeSlideIdx >= slides.length - 1}
                            onClick={() => onSlideChange(safeSlideIdx + 1)}
                        >
                            Next Slide <ChevronRight size={14} aria-hidden="true" />
                        </button>
                    </div>
                </div>
            ) : null}

            {/* Interactive Knowledge Check (Answer keys never exposed on client) */}
            {activity ? (
                <div className="card stack-sm" style={{ background: "var(--brand-cream-soft)" }}>
                    <strong>Practice Check</strong>
                    {activity.instructions ? <p style={{ margin: 0, fontSize: "0.9rem" }}>{activity.instructions}</p> : null}
                    {Array.isArray(activity.interactionConfig?.options) ? (
                        <div className="stack-sm">
                            {activity.interactionConfig.options.map((opt) => (
                                <label key={opt} className={`student-option-row ${selectedOption === opt ? "selected" : ""}`}>
                                    <input
                                        type="radio"
                                        name={`kc-${block.id}`}
                                        value={opt}
                                        checked={selectedOption === opt}
                                        onChange={() => setSelectedOption(opt)}
                                    />
                                    <span>{opt}</span>
                                </label>
                            ))}
                            {selectedOption ? (
                                <span className="card-subtitle">Selection recorded for your self-practice review.</span>
                            ) : null}
                        </div>
                    ) : null}
                </div>
            ) : null}

            {/* Direct block media */}
            {directMediaUrl ? (
                <div className="row-wrap">
                    <a className="btn btn-secondary btn-sm" href={directMediaUrl} target="_blank" rel="noopener noreferrer">
                        <FileText size={14} aria-hidden="true" /> Open Attached Media <ExternalLink size={13} aria-hidden="true" />
                    </a>
                </div>
            ) : null}

            {/* Signed mediaRefs */}
            {block.mediaRefs.length > 0 ? (
                <div className="stack-sm">
                    <span className="field-label">Learning Media Files</span>
                    <div className="row-wrap">
                        {block.mediaRefs.map((ref) => (
                            ref.downloadUrl ? (
                                <a
                                    key={ref.mediaAssetId}
                                    href={resolveApiUrl(ref.downloadUrl)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn btn-secondary btn-sm"
                                >
                                    {ref.originalFilename} <ExternalLink size={13} aria-hidden="true" />
                                </a>
                            ) : (
                                <span key={ref.mediaAssetId} className="badge badge-warning">
                                    {ref.originalFilename} (preparing)
                                </span>
                            )
                        ))}
                    </div>
                </div>
            ) : null}

            {/* Attached Approved Resources */}
            {block.resourceRefs.length > 0 ? (
                <div className="row-wrap">
                    {block.resourceRefs.map((r) => (
                        <span key={r.id} className="badge badge-neutral">Resource: {r.resourceTitle} (v{r.versionNumber})</span>
                    ))}
                </div>
            ) : null}

            {externalUrl && /^https?:\/\//i.test(externalUrl) ? (
                <div>
                    <a className="btn btn-secondary btn-sm" href={externalUrl} target="_blank" rel="noopener noreferrer">
                        Open Reference Link <ExternalLink size={13} aria-hidden="true" />
                    </a>
                </div>
            ) : null}
        </article>
    );
}

export function LessonPlayerPage() {
    const { lessonId = "" } = useParams();
    const [detail, setDetail] = useState<StudentLessonDetailResponse | null>(null);
    const [activeStageIdx, setActiveStageIdx] = useState(0);
    const [slideIndices, setSlideIndices] = useState<Record<string, number>>({});
    const [loading, setLoading] = useState(true);
    const [savingProgress, setSavingProgress] = useState(false);
    const [error, setError] = useState<{ message: string; code?: string } | null>(null);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [aiBusy, setAiBusy] = useState(false);
    const [aiResult, setAiResult] = useState<{ title: string; explanation: string; keyPoints: string[]; practiceQuestions: Array<{ question: string; hint: string }>; model: string } | null>(null);
    const [aiError, setAiError] = useState<string | null>(null);
    const eventSeqRef = useRef(0);

    const runStudentAi = async (action: "EXPLAIN_SIMPLER" | "SUMMARIZE" | "PRACTICE_QUESTIONS") => {
        if (!lessonId) return;
        setAiBusy(true);
        setAiError(null);
        try {
            const res = await studentLearningApi.aiAssist(lessonId, { action });
            setAiResult(res);
        } catch (err) {
            setAiError(err instanceof Error ? err.message : "AI Study Assistant is unavailable right now.");
        } finally {
            setAiBusy(false);
        }
    };

    const nextClientEventId = (prefix: string) => {
        eventSeqRef.current += 1;
        return `web-${lessonId}-${prefix}-${Date.now()}-${eventSeqRef.current}`;
    };

    const loadLesson = useCallback(async () => {
        if (!lessonId) return;
        setLoading(true);
        setError(null);
        try {
            const data = await studentLearningApi.getLessonDetail(lessonId);
            setDetail(data);

            const savedStageId = data.progress.lastStageId;
            if (savedStageId && data.stages.length > 0) {
                const idx = data.stages.findIndex((s) => s.id === savedStageId);
                if (idx >= 0) setActiveStageIdx(idx);
            }

            if (data.progress.progressState === "NOT_STARTED" && data.stages.length > 0) {
                void studentLearningApi.recordProgress(lessonId, {
                    publishedVersionId: data.lesson.publishedVersionId,
                    stageId: data.stages[0].id,
                    eventType: "STARTED",
                    clientEventId: `web-start-${lessonId}-${data.lesson.publishedVersionId}`
                }).then((prog) => {
                    setDetail((prev) => (prev ? {
                        ...prev,
                        progress: {
                            ...prev.progress,
                            progressId: prog.progressId,
                            progressState: prog.progressState,
                            completionPercentage: prog.completionPercentage,
                            completedStageIds: prog.completedStageIds,
                            lastStageId: prog.lastStageId
                        }
                    } : prev));
                }).catch(() => {
                    // Non-blocking initial start ping
                });
            }
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to open this lesson."));
        } finally {
            setLoading(false);
        }
    }, [lessonId]);

    useEffect(() => {
        void loadLesson();
    }, [loadLesson]);

    const handleCompleteStage = async () => {
        if (!detail || !detail.stages[activeStageIdx]) return;
        const stage = detail.stages[activeStageIdx];
        setSavingProgress(true);
        setStatusMessage(null);
        try {
            const res = await studentLearningApi.recordProgress(lessonId, {
                publishedVersionId: detail.lesson.publishedVersionId,
                stageId: stage.id,
                eventType: "STAGE_COMPLETED",
                clientEventId: nextClientEventId(`stage-${stage.id}`)
            });
            setDetail((prev) => prev ? {
                ...prev,
                progress: {
                    ...prev.progress,
                    progressId: res.progressId,
                    progressState: res.progressState,
                    completionPercentage: res.completionPercentage,
                    completedStageIds: res.completedStageIds,
                    lastStageId: res.lastStageId,
                    completedAt: res.completedAt
                }
            } : prev);
            setStatusMessage("Stage progress saved.");
            if (activeStageIdx < detail.stages.length - 1) {
                setActiveStageIdx((idx) => idx + 1);
            }
        } catch (err) {
            const formatted = formatErrorMessage(err, "Could not save stage completion.");
            setStatusMessage(formatted.message);
        } finally {
            setSavingProgress(false);
        }
    };

    const handleCompleteLesson = async () => {
        if (!detail) return;
        const currentStage = detail.stages[activeStageIdx];
        setSavingProgress(true);
        setStatusMessage(null);
        try {
            const res = await studentLearningApi.recordProgress(lessonId, {
                publishedVersionId: detail.lesson.publishedVersionId,
                stageId: currentStage?.id,
                eventType: "COMPLETED",
                clientEventId: nextClientEventId("complete")
            });
            setDetail((prev) => prev ? {
                ...prev,
                progress: {
                    ...prev.progress,
                    progressId: res.progressId,
                    progressState: res.progressState,
                    completionPercentage: res.completionPercentage,
                    completedStageIds: res.completedStageIds,
                    lastStageId: res.lastStageId,
                    completedAt: res.completedAt
                }
            } : prev);
            setStatusMessage("Lesson marked as completed!");
        } catch (err) {
            const formatted = formatErrorMessage(err, "Could not complete lesson.");
            setStatusMessage(formatted.message);
        } finally {
            setSavingProgress(false);
        }
    };

    if (loading) {
        return <div className="card"><LoadingSkeleton rows={6} height={24} /></div>;
    }

    if (error || !detail) {
        return (
            <div className="stack-md">
                <div>
                    <Link className="btn btn-secondary btn-sm" to="/student/learning">
                        <ArrowLeft size={14} aria-hidden="true" /> Back to My Learning
                    </Link>
                </div>
                <ErrorBanner
                    title="Lesson Unavailable"
                    message={error?.message || "Published lesson not found."}
                    code={error?.code}
                    onRetry={() => void loadLesson()}
                />
            </div>
        );
    }

    const { lesson, stages, objectives, progress } = detail;
    const currentStage = stages[activeStageIdx];
    const completedStageSet = new Set(progress.completedStageIds || []);

    return (
        <div className="stack-lg">
            {/* Lesson Header */}
            <section className="card stack-md">
                <div className="row-between" style={{ flexWrap: "wrap" }}>
                    <div className="row-wrap">
                        <Link className="btn btn-secondary btn-sm" to={`/student/learning/subjects/${lesson.subjectId}`}>
                            <ArrowLeft size={14} aria-hidden="true" /> {lesson.subjectName}
                        </Link>
                        <span className="badge badge-navy">{lesson.className}</span>
                        {lesson.learningScope === "REVISION" ? (
                            <span className="badge badge-warning">Revision Scope</span>
                        ) : null}
                    </div>
                    <StatusBadge status={progress.progressState} />
                </div>

                <div>
                    <h2 className="page-title">{lesson.title}</h2>
                    {lesson.description ? <p className="page-subtitle">{lesson.description}</p> : null}
                </div>

                <div className="stack-sm">
                    <div className="row-between" style={{ fontSize: "0.84rem" }}>
                        <strong>Lesson Progress: {progress.completionPercentage}%</strong>
                        <span className="card-subtitle">
                            {completedStageSet.size}/{stages.length} stages · Version {lesson.versionNumber}
                        </span>
                    </div>
                    <div className="student-progress-track">
                        <div className="student-progress-fill accent" style={{ width: `${progress.completionPercentage}%` }} />
                    </div>
                </div>

                {objectives.length > 0 ? (
                    <div className="stack-sm" style={{ paddingTop: "6px" }}>
                        <span className="field-label">
                            <Target size={13} style={{ verticalAlign: "middle", marginRight: "4px" }} />
                            Learning Objectives
                        </span>
                        <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                            {objectives.map((o) => <li key={o.id}>{o.text}</li>)}
                        </ul>
                    </div>
                ) : null}
            </section>

            {/* Stage Selector & Content */}
            {stages.length === 0 ? (
                <EmptyState title="No student-visible stages" description="This published lesson does not contain visible learning stages yet." />
            ) : (
                <div className="stack-md">
                    <nav className="student-stage-tabs" aria-label="Lesson stages">
                        {stages.map((st, idx) => {
                            const done = completedStageSet.has(st.id);
                            return (
                                <button
                                    key={st.id}
                                    type="button"
                                    className={`student-stage-tab ${idx === activeStageIdx ? "active" : ""} ${done ? "completed" : ""}`}
                                    onClick={() => setActiveStageIdx(idx)}
                                >
                                    {done ? <CheckCircle2 size={14} aria-hidden="true" /> : null}
                                    <span>{idx + 1}. {st.title}</span>
                                </button>
                            );
                        })}
                    </nav>

                    {currentStage ? (
                        <section className="card stack-md" aria-live="polite">
                            <div className="row-between" style={{ flexWrap: "wrap" }}>
                                <div>
                                    <span className="student-eyebrow">{currentStage.stageType.replace(/_/g, " ")}</span>
                                    <h3 className="card-title">{currentStage.title}</h3>
                                    {currentStage.description ? <p className="card-subtitle">{currentStage.description}</p> : null}
                                </div>
                                <span className="badge badge-neutral">
                                    Stage {activeStageIdx + 1} of {stages.length}
                                </span>
                            </div>

                            {currentStage.blocks.length === 0 ? (
                                <EmptyState
                                    title="Stage overview"
                                    description="No student blocks in this stage. Mark the stage complete to continue."
                                />
                            ) : (
                                <div className="stack-md">
                                    {currentStage.blocks.map((blk) => (
                                        <LessonBlockView
                                            key={blk.id}
                                            block={blk}
                                            slideIndex={slideIndices[blk.id] ?? 0}
                                            onSlideChange={(nextIdx) =>
                                                setSlideIndices((prev) => ({ ...prev, [blk.id]: nextIdx }))
                                            }
                                        />
                                    ))}
                                </div>
                            )}

                            {statusMessage ? (
                                <div className="student-dashboard-note" role="status">
                                    <div>
                                        <strong>Progress Update</strong>
                                        <p>{statusMessage}</p>
                                    </div>
                                </div>
                            ) : null}

                            <div className="row-between" style={{ flexWrap: "wrap", borderTop: "1px solid var(--border-subtle)", paddingTop: "14px" }}>
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    disabled={activeStageIdx <= 0}
                                    onClick={() => setActiveStageIdx((idx) => Math.max(0, idx - 1))}
                                >
                                    <ArrowLeft size={14} aria-hidden="true" /> Previous Stage
                                </button>

                                <div className="row-wrap">
                                    <button
                                        type="button"
                                        className="btn btn-primary"
                                        disabled={savingProgress}
                                        onClick={() => void handleCompleteStage()}
                                    >
                                        <CheckCircle2 size={15} aria-hidden="true" />
                                        {completedStageSet.has(currentStage.id) ? "Stage Completed" : "Complete Stage & Continue"}
                                    </button>

                                    {progress.progressState !== "COMPLETED" ? (
                                        <button
                                            type="button"
                                            className="btn btn-accent"
                                            disabled={savingProgress}
                                            onClick={() => void handleCompleteLesson()}
                                        >
                                            Mark Lesson Completed
                                        </button>
                                    ) : null}

                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        disabled={activeStageIdx >= stages.length - 1}
                                        onClick={() => setActiveStageIdx((idx) => Math.min(stages.length - 1, idx + 1))}
                                    >
                                        Next Stage <ArrowRight size={14} aria-hidden="true" />
                                    </button>
                                </div>
                            </div>
                        </section>
                    ) : null}

                    {/* Gemini AI Study Assistant (strictly grounded in this published lesson) */}
                    <section className="card stack-sm" style={{ gridColumn: "1 / -1", borderLeft: "4px solid #FF6B5B" }}>
                        <div className="row-between" style={{ flexWrap: "wrap", gap: "8px" }}>
                            <div>
                                <strong style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                                    <Sparkles size={16} style={{ color: "#FF6B5B" }} /> AI Study Assistant (Published Lesson Only)
                                </strong>
                                <p className="card-subtitle" style={{ margin: "2px 0 0" }}>
                                    Ask Gemini to simplify, summarize, or generate practice questions strictly from this published lesson.
                                </p>
                            </div>
                            <div className="row-wrap" style={{ gap: "6px" }}>
                                <button type="button" className="btn btn-secondary btn-sm" disabled={aiBusy} onClick={() => void runStudentAi("EXPLAIN_SIMPLER")}>Explain Simpler</button>
                                <button type="button" className="btn btn-secondary btn-sm" disabled={aiBusy} onClick={() => void runStudentAi("SUMMARIZE")}>Summarize</button>
                                <button type="button" className="btn btn-primary btn-sm" disabled={aiBusy} onClick={() => void runStudentAi("PRACTICE_QUESTIONS")}>Practice Questions</button>
                            </div>
                        </div>
                        {aiBusy ? <p className="card-subtitle" style={{ margin: 0 }}>Generating study help with Gemini...</p> : null}
                        {aiError ? <div style={{ color: "var(--status-error-text)", fontSize: "0.84rem" }}>{aiError}</div> : null}
                        {aiResult ? (
                            <div className="card-elevated stack-xs" style={{ padding: "12px" }}>
                                <div className="row-between">
                                    <strong>{aiResult.title}</strong>
                                    <span className="badge badge-neutral">{aiResult.model}</span>
                                </div>
                                <pre style={{ margin: 0, whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: "0.9rem" }}>{aiResult.explanation}</pre>
                                {aiResult.keyPoints.length > 0 ? (
                                    <ul style={{ margin: "4px 0 0 18px", fontSize: "0.86rem" }}>
                                        {aiResult.keyPoints.map((kp, i) => <li key={i}>{kp}</li>)}
                                    </ul>
                                ) : null}
                                {aiResult.practiceQuestions.length > 0 ? (
                                    <div className="stack-xs" style={{ marginTop: "6px" }}>
                                        {aiResult.practiceQuestions.map((pq, i) => (
                                            <div key={i} style={{ fontSize: "0.86rem", padding: "6px 8px", background: "var(--brand-cream-soft)", borderRadius: "var(--radius-xs)" }}>
                                                <strong>Q{i + 1}:</strong> {pq.question}
                                                {pq.hint ? <div className="card-subtitle">Hint: {pq.hint}</div> : null}
                                            </div>
                                        ))}
                                    </div>
                                ) : null}
                            </div>
                        ) : null}
                    </section>
                </div>
            )}
        </div>
    );
}
