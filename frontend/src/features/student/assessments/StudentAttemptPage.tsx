import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Save, Send, ShieldAlert } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
    ConfirmDialog,
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    StatusBadge
} from "../../../shared/components/StateViews";
import type { StudentAttemptDetailResponse, StudentAttemptQuestionItem } from "../../../shared/types/api";
import { usePreferences } from "../../preferences/preferencesContextDef";
import { studentAssessmentsApi } from "../api/student-assessments.api";
import { formatCountdownSeconds, formatErrorMessage } from "../utils/student-helpers";

interface OptionItem {
    id: string;
    label?: string;
    text?: string;
}

function QuestionResponseEditor({
    question,
    value,
    onChange
}: {
    question: StudentAttemptQuestionItem;
    value: unknown;
    onChange: (nextVal: unknown) => void;
}) {
    const qType = question.questionType;
    const prompt = (question.promptData || {}) as {
        prompt?: string;
        questionText?: string;
        options?: OptionItem[];
        blanks?: Array<{ blankId: string; hint?: string }>;
        leftItems?: Array<{ key: string; label: string }>;
        rightOptions?: string[];
    };

    if (qType === "MCQ") {
        const selectedId = (value && typeof value === "object" && "selectedOptionId" in value)
            ? String((value as { selectedOptionId?: unknown }).selectedOptionId ?? "")
            : typeof value === "string"
                ? value
                : "";
        return (
            <div className="stack-sm">
                {(prompt.options || []).map((opt) => (
                    <label key={opt.id} className={`student-option-row ${selectedId === opt.id ? "selected" : ""}`}>
                        <input
                            type="radio"
                            name={`q-${question.questionVersionId}`}
                            value={opt.id}
                            checked={selectedId === opt.id}
                            onChange={() => onChange({ selectedOptionId: opt.id })}
                        />
                        <span>{opt.text || opt.label || opt.id}</span>
                    </label>
                ))}
            </div>
        );
    }

    if (qType === "MULTI_SELECT") {
        const currentIds = (value && typeof value === "object" && Array.isArray((value as { selectedOptionIds?: unknown }).selectedOptionIds))
            ? (value as { selectedOptionIds: string[] }).selectedOptionIds.map(String)
            : [];
        const toggle = (id: string) => {
            const set = new Set(currentIds);
            if (set.has(id)) set.delete(id);
            else set.add(id);
            onChange({ selectedOptionIds: [...set] });
        };
        return (
            <div className="stack-sm">
                {(prompt.options || []).map((opt) => (
                    <label key={opt.id} className={`student-option-row ${currentIds.includes(opt.id) ? "selected" : ""}`}>
                        <input
                            type="checkbox"
                            checked={currentIds.includes(opt.id)}
                            onChange={() => toggle(opt.id)}
                        />
                        <span>{opt.text || opt.label || opt.id}</span>
                    </label>
                ))}
            </div>
        );
    }

    if (qType === "TRUE_FALSE") {
        const selected = (value && typeof value === "object" && "selectedAnswer" in value)
            ? (value as { selectedAnswer?: boolean }).selectedAnswer
            : null;
        return (
            <div className="stack-sm">
                {[true, false].map((boolVal) => (
                    <label key={String(boolVal)} className={`student-option-row ${selected === boolVal ? "selected" : ""}`}>
                        <input
                            type="radio"
                            name={`q-${question.questionVersionId}`}
                            checked={selected === boolVal}
                            onChange={() => onChange({ selectedAnswer: boolVal })}
                        />
                        <span>{boolVal ? "True" : "False"}</span>
                    </label>
                ))}
            </div>
        );
    }

    if (qType === "NUMERICAL") {
        const rawNum = (value && typeof value === "object" && "numericValue" in value)
            ? String((value as { numericValue?: unknown }).numericValue ?? "")
            : "";
        return (
            <label className="field" style={{ maxWidth: "280px" }}>
                <span className="field-label">Numeric Answer</span>
                <input
                    type="number"
                    step="any"
                    className="input"
                    value={rawNum}
                    onChange={(e) => {
                        const raw = e.target.value;
                        onChange(raw === "" ? null : { numericValue: Number(raw) });
                    }}
                />
            </label>
        );
    }

    if (qType === "FILL_BLANKS" && Array.isArray(prompt.blanks) && prompt.blanks.length > 0) {
        const blanksMap = (value && typeof value === "object" && "blanks" in value && typeof (value as { blanks?: unknown }).blanks === "object")
            ? { ...((value as { blanks: Record<string, string> }).blanks) }
            : {};
        return (
            <div className="stack-sm">
                {prompt.blanks.map((blank, idx) => (
                    <label key={blank.blankId} className="field">
                        <span className="field-label">Blank {idx + 1}{blank.hint ? ` (${blank.hint})` : ""}</span>
                        <input
                            type="text"
                            className="input"
                            value={blanksMap[blank.blankId] ?? ""}
                            onChange={(e) => onChange({ blanks: { ...blanksMap, [blank.blankId]: e.target.value } })}
                        />
                    </label>
                ))}
            </div>
        );
    }

    if (qType === "MATCHING" && Array.isArray(prompt.leftItems) && Array.isArray(prompt.rightOptions)) {
        const pairs = (value && typeof value === "object" && "pairs" in value && typeof (value as { pairs?: unknown }).pairs === "object")
            ? { ...((value as { pairs: Record<string, string> }).pairs) }
            : {};
        return (
            <div className="stack-sm">
                {prompt.leftItems.map((left) => (
                    <label key={left.key} className="field">
                        <span className="field-label">{left.label}</span>
                        <select
                            className="select"
                            value={pairs[left.key] ?? ""}
                            onChange={(e) => onChange({ pairs: { ...pairs, [left.key]: e.target.value } })}
                        >
                            <option value="">Select matching option...</option>
                            {prompt.rightOptions!.map((opt) => (
                                <option key={opt} value={opt}>{opt}</option>
                            ))}
                        </select>
                    </label>
                ))}
            </div>
        );
    }

    // SHORT_ANSWER, LONG_ANSWER, ESSAY, and flexible fallback
    const currentText = (value && typeof value === "object" && "text" in value)
        ? String((value as { text?: unknown }).text ?? "")
        : typeof value === "string"
            ? value
            : "";
    const isLong = qType === "LONG_ANSWER" || qType === "ESSAY" || qType === "DESCRIPTIVE";

    return (
        <label className="field">
            <span className="field-label">Your Response</span>
            {isLong ? (
                <textarea
                    rows={5}
                    className="textarea"
                    value={currentText}
                    onChange={(e) => onChange({ text: e.target.value })}
                />
            ) : (
                <input
                    type="text"
                    className="input"
                    value={currentText}
                    onChange={(e) => onChange({ text: e.target.value })}
                />
            )}
        </label>
    );
}

export function StudentAttemptPage() {
    const { attemptId = "" } = useParams();
    const [searchParams, setSearchParams] = useSearchParams();
    const isSummaryMode = searchParams.get("mode") === "summary";
    const { formatDate, formatTime } = usePreferences();

    const [detail, setDetail] = useState<StudentAttemptDetailResponse | null>(null);
    const [answers, setAnswers] = useState<Record<string, unknown>>({});
    const [revisions, setRevisions] = useState<Record<string, number>>({});
    const [currentIdx, setCurrentIdx] = useState(0);
    const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [error, setError] = useState<{ message: string; code?: string } | null>(null);
    const [saveNotice, setSaveNotice] = useState<string | null>(null);

    const hydrateAttempt = useCallback((res: StudentAttemptDetailResponse) => {
        setDetail(res);
        const map: Record<string, unknown> = {};
        const revMap: Record<string, number> = {};
        for (const q of res.questions || []) {
            if (q.response?.responseData !== undefined) {
                map[q.questionVersionId] = q.response.responseData;
            }
            if (q.response?.responseRevision !== undefined) {
                revMap[q.questionVersionId] = q.response.responseRevision;
            }
        }
        setAnswers(map);
        setRevisions(revMap);
    }, []);

    const loadAttempt = useCallback(async () => {
        if (!attemptId) return;
        setLoading(true);
        setError(null);
        try {
            if (isSummaryMode) {
                const summary = await studentAssessmentsApi.getAttemptSummary(attemptId);
                hydrateAttempt(summary);
            } else {
                try {
                    const resumed = await studentAssessmentsApi.resumeAttempt(attemptId);
                    hydrateAttempt(resumed);
                } catch (resumeErr) {
                    const formatted = formatErrorMessage(resumeErr);
                    if (formatted.code === "ATTEMPT_NOT_IN_PROGRESS") {
                        setSearchParams({ mode: "summary" }, { replace: true });
                        return;
                    }
                    throw resumeErr;
                }
            }
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to load assessment attempt."));
        } finally {
            setLoading(false);
        }
    }, [attemptId, isSummaryMode, hydrateAttempt, setSearchParams]);

    useEffect(() => {
        void loadAttempt();
    }, [loadAttempt]);

    // Countdown timer for active IN_PROGRESS attempts
    useEffect(() => {
        if (!detail || detail.attempt.attemptStatus !== "IN_PROGRESS" || !detail.attempt.deadlineAt) {
            setSecondsLeft(null);
            return;
        }
        const update = () => {
            const diffSec = Math.max(0, Math.floor((new Date(detail.attempt.deadlineAt).getTime() - Date.now()) / 1000));
            setSecondsLeft(diffSec);
        };
        update();
        const timer = window.setInterval(update, 1000);
        return () => window.clearInterval(timer);
    }, [detail]);

    const saveQuestionAnswer = async (qvId: string) => {
        if (!detail || detail.attempt.attemptStatus !== "IN_PROGRESS") return;
        setSaving(true);
        setSaveNotice(null);
        setError(null);
        try {
            const res = await studentAssessmentsApi.saveResponse(attemptId, {
                questionVersionId: qvId,
                responseData: answers[qvId] ?? null,
                expectedRevision: revisions[qvId]
            });
            setRevisions((prev) => ({ ...prev, [qvId]: res.responseRevision }));
            setSaveNotice("Response saved.");
        } catch (err) {
            setError(formatErrorMessage(err, "Failed to save response."));
        } finally {
            setSaving(false);
        }
    };

    const handleSubmitAttempt = async () => {
        if (!detail) return;
        setSubmitting(true);
        setError(null);
        try {
            const payloadResponses = detail.questions
                .filter((q) => answers[q.questionVersionId] !== undefined)
                .map((q) => ({
                    questionVersionId: q.questionVersionId,
                    responseData: answers[q.questionVersionId]
                }));

            const submitted = await studentAssessmentsApi.submitAttempt(
                attemptId,
                { responses: payloadResponses },
                `student-submit-${attemptId}-${detail.attempt.attemptNumber}`
            );
            setConfirmOpen(false);
            if (submitted.result?.isReleased) {
                hydrateAttempt(submitted);
                setSearchParams({ mode: "summary" }, { replace: true });
            } else {
                setDetail(submitted);
                setSearchParams({ mode: "summary" }, { replace: true });
            }
        } catch (err) {
            setConfirmOpen(false);
            setError(formatErrorMessage(err, "Unable to submit attempt."));
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <div className="card"><LoadingSkeleton rows={6} height={24} /></div>;
    }

    // Specific user-friendly view for 403 RESULTS_NOT_RELEASED
    if (error?.code === "RESULTS_NOT_RELEASED") {
        return (
            <div className="stack-lg">
                <div>
                    <Link className="btn btn-secondary btn-sm" to="/student/assessments">
                        <ArrowLeft size={14} aria-hidden="true" /> Back to Assessments
                    </Link>
                </div>
                <section className="card stack-md">
                    <div className="row-wrap" style={{ gap: "10px" }}>
                        <ShieldAlert size={22} style={{ color: "var(--status-warning-text)" }} aria-hidden="true" />
                        <h2 className="card-title">Submitted — Results Pending Release</h2>
                    </div>
                    <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                        Your attempt has been submitted. Scores, feedback, and review details will appear automatically once your teacher releases results for this assignment.
                    </p>
                </section>
            </div>
        );
    }

    if (error && !detail) {
        return (
            <div className="stack-md">
                <div>
                    <Link className="btn btn-secondary btn-sm" to="/student/assessments">
                        <ArrowLeft size={14} aria-hidden="true" /> Back to Assessments
                    </Link>
                </div>
                <ErrorBanner message={error.message} code={error.code} onRetry={() => void loadAttempt()} />
            </div>
        );
    }

    if (!detail) return null;
    const { attempt, assignment, result, questions } = detail;
    const isReadonlySummary = attempt.attemptStatus !== "IN_PROGRESS";

    if (isReadonlySummary) {
        return (
            <div className="stack-lg">
                <section className="card stack-md">
                    <div className="row-between" style={{ flexWrap: "wrap" }}>
                        <Link className="btn btn-secondary btn-sm" to={`/student/assessments/${assignment.id}`}>
                            <ArrowLeft size={14} aria-hidden="true" /> Back to Assignment
                        </Link>
                        <StatusBadge status={result.isReleased ? result.resultStatus : attempt.attemptStatus} />
                    </div>

                    <div>
                        <h2 className="page-title">{assignment.title} — Attempt #{attempt.attemptNumber}</h2>
                        <p className="page-subtitle">
                            Submitted {attempt.submittedAt ? `${formatDate(attempt.submittedAt)} ${formatTime(attempt.submittedAt)}` : "—"}
                        </p>
                    </div>

                    {result.isReleased ? (
                        <div className="kpi-grid">
                            <div className="card-elevated">
                                <span className="card-subtitle">Score</span>
                                <div className="kpi-value" style={{ fontSize: "1.45rem" }}>
                                    {result.marksAwarded ?? 0} / {result.totalMarks ?? assignment.totalMarks}
                                </div>
                            </div>
                            <div className="card-elevated">
                                <span className="card-subtitle">Percentage</span>
                                <div className="kpi-value" style={{ fontSize: "1.45rem" }}>
                                    {result.percentage !== null ? `${result.percentage}%` : "—"}
                                </div>
                            </div>
                            <div className="card-elevated">
                                <span className="card-subtitle">Grade</span>
                                <div className="kpi-value" style={{ fontSize: "1.45rem" }}>
                                    {result.gradeLabel || "—"}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="student-dashboard-note">
                            <div>
                                <strong>Results awaiting teacher release</strong>
                                <p>Marks and feedback are hidden until your teacher releases this assessment.</p>
                            </div>
                        </div>
                    )}
                </section>

                {result.isReleased ? (
                    <section className="stack-md">
                        {questions.map((q, idx) => {
                            const promptObj = q.promptData as { prompt?: string; questionText?: string };
                            return (
                                <article key={q.versionQuestionId} className="card stack-sm">
                                    <div className="row-between">
                                        <strong>Q{idx + 1}. {promptObj.prompt || promptObj.questionText || q.questionType}</strong>
                                        <span className="badge badge-neutral">
                                            {q.response?.scoreAwarded ?? 0} / {q.marks} marks
                                        </span>
                                    </div>
                                    <div style={{ fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                                        Your Answer: <code>{JSON.stringify(q.response?.responseData ?? "Unanswered")}</code>
                                    </div>
                                    {q.response?.feedback ? (
                                        <div className="card-elevated" style={{ padding: "10px 12px", fontSize: "0.85rem" }}>
                                            <strong>Teacher Feedback:</strong> {q.response.feedback}
                                        </div>
                                    ) : null}
                                </article>
                            );
                        })}
                    </section>
                ) : null}
            </div>
        );
    }

    const currentQ = questions[currentIdx];
    const answeredCount = questions.filter((q) => {
        const val = answers[q.questionVersionId];
        return val !== undefined && val !== null && val !== "";
    }).length;

    return (
        <div className="stack-lg">
            {error ? <ErrorBanner message={error.message} code={error.code} /> : null}

            {/* Top Attempt Header */}
            <section className="card row-between" style={{ flexWrap: "wrap" }}>
                <div>
                    <span className="badge badge-neutral">Attempt #{attempt.attemptNumber}</span>
                    <h2 className="card-title" style={{ marginTop: "6px" }}>{assignment.title}</h2>
                    <span className="card-subtitle">
                        {answeredCount} of {questions.length} answered · {assignment.totalMarks} total marks
                    </span>
                </div>

                <div className="row-wrap">
                    {secondsLeft !== null ? (
                        <span className={`badge ${secondsLeft < 180 ? "badge-danger" : "badge-navy"}`}>
                            <Clock size={13} aria-hidden="true" /> {formatCountdownSeconds(secondsLeft)} left
                        </span>
                    ) : null}
                    <button
                        type="button"
                        className="btn btn-accent btn-sm"
                        disabled={submitting}
                        onClick={() => setConfirmOpen(true)}
                    >
                        <Send size={14} aria-hidden="true" /> Review &amp; Submit
                    </button>
                </div>
            </section>

            {questions.length === 0 ? (
                <EmptyState title="No questions loaded" description="This assessment version has no questions." />
            ) : (
                <div className="dashboard-main-grid">
                    {/* Active Question Card */}
                    {currentQ ? (
                        <section className="card stack-md" aria-live="polite">
                            <div className="row-between">
                                <span className="badge badge-navy">
                                    Question {currentIdx + 1} of {questions.length}
                                </span>
                                <span className="badge badge-neutral">
                                    {currentQ.marks} marks {currentQ.negativeMarks > 0 ? `(−${currentQ.negativeMarks})` : ""}
                                </span>
                            </div>

                            {currentQ.sectionLabel ? (
                                <span className="card-subtitle">{currentQ.sectionLabel}</span>
                            ) : null}

                            <h3 style={{ margin: 0, fontSize: "1.08rem" }}>
                                {String((currentQ.promptData as { prompt?: string; questionText?: string }).prompt ||
                                    (currentQ.promptData as { prompt?: string; questionText?: string }).questionText ||
                                    "Question")}
                            </h3>

                            <QuestionResponseEditor
                                question={currentQ}
                                value={answers[currentQ.questionVersionId]}
                                onChange={(nextVal) => {
                                    setAnswers((prev) => ({ ...prev, [currentQ.questionVersionId]: nextVal }));
                                    setSaveNotice(null);
                                }}
                            />

                            {saveNotice ? (
                                <span className="card-subtitle" style={{ color: "var(--status-success-text)", fontWeight: 600 }}>
                                    <CheckCircle2 size={14} style={{ verticalAlign: "middle", marginRight: "4px" }} aria-hidden="true" />
                                    {saveNotice}
                                </span>
                            ) : null}

                            <div className="row-between" style={{ flexWrap: "wrap", borderTop: "1px solid var(--border-subtle)", paddingTop: "14px" }}>
                                <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    disabled={currentIdx <= 0}
                                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                                >
                                    <ArrowLeft size={14} aria-hidden="true" /> Previous
                                </button>

                                <div className="row-wrap">
                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        disabled={saving}
                                        onClick={() => void saveQuestionAnswer(currentQ.questionVersionId)}
                                    >
                                        <Save size={14} aria-hidden="true" /> {saving ? "Saving..." : "Save Answer"}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-primary btn-sm"
                                        disabled={currentIdx >= questions.length - 1}
                                        onClick={() => {
                                            if (answers[currentQ.questionVersionId] !== undefined) {
                                                void saveQuestionAnswer(currentQ.questionVersionId);
                                            }
                                            setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
                                        }}
                                    >
                                        Next <ArrowRight size={14} aria-hidden="true" />
                                    </button>
                                </div>
                            </div>
                        </section>
                    ) : null}

                    {/* Question Navigator */}
                    <aside className="card stack-md">
                        <h3 className="card-title">Question Navigator</h3>
                        <div className="student-question-nav-grid">
                            {questions.map((q, idx) => {
                                const isAnswered =
                                    answers[q.questionVersionId] !== undefined &&
                                    answers[q.questionVersionId] !== null &&
                                    answers[q.questionVersionId] !== "";
                                return (
                                    <button
                                        key={q.questionVersionId}
                                        type="button"
                                        className={`student-q-pill ${idx === currentIdx ? "active" : isAnswered ? "answered" : ""}`}
                                        aria-label={`Question ${idx + 1}${isAnswered ? " answered" : ""}`}
                                        onClick={() => setCurrentIdx(idx)}
                                    >
                                        {idx + 1}
                                    </button>
                                );
                            })}
                        </div>
                    </aside>
                </div>
            )}

            <ConfirmDialog
                open={confirmOpen}
                title="Submit Assessment Attempt?"
                message={`You have answered ${answeredCount} of ${questions.length} questions. Once submitted, your answers cannot be edited.`}
                confirmLabel="Submit Attempt"
                busy={submitting}
                onConfirm={() => void handleSubmitAttempt()}
                onCancel={() => setConfirmOpen(false)}
            />
        </div>
    );
}
