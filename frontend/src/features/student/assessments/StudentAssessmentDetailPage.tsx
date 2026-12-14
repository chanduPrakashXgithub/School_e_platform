import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, PlayCircle } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    StatusBadge
} from "../../../shared/components/StateViews";
import type { StudentAssignmentDetailResponse } from "../../../shared/types/api";
import { usePreferences } from "../../preferences/preferencesContextDef";
import { studentAssessmentsApi } from "../api/student-assessments.api";
import { formatErrorMessage } from "../utils/student-helpers";

export function StudentAssessmentDetailPage() {
    const { assignmentId = "" } = useParams();
    const navigate = useNavigate();
    const { formatDate, formatTime } = usePreferences();

    const [detail, setDetail] = useState<StudentAssignmentDetailResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [starting, setStarting] = useState(false);
    const [error, setError] = useState<{ message: string; code?: string } | null>(null);

    const loadDetail = useCallback(async () => {
        if (!assignmentId) return;
        setLoading(true);
        setError(null);
        try {
            const res = await studentAssessmentsApi.getAssignmentDetails(assignmentId);
            setDetail(res);
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to load assessment details."));
        } finally {
            setLoading(false);
        }
    }, [assignmentId]);

    useEffect(() => {
        void loadDetail();
    }, [loadDetail]);

    const handleStartAttempt = async () => {
        setStarting(true);
        setError(null);
        try {
            const started = await studentAssessmentsApi.startAttempt(assignmentId);
            navigate(`/student/attempts/${started.attempt.id}`);
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to start assessment attempt."));
        } finally {
            setStarting(false);
        }
    };

    if (loading) {
        return <div className="card"><LoadingSkeleton rows={6} height={22} /></div>;
    }

    if (error && !detail) {
        return (
            <div className="stack-md">
                <div>
                    <Link className="btn btn-secondary btn-sm" to="/student/assessments">
                        <ArrowLeft size={14} aria-hidden="true" /> Back to Assessments
                    </Link>
                </div>
                <ErrorBanner message={error.message} code={error.code} onRetry={() => void loadDetail()} />
            </div>
        );
    }

    if (!detail) return null;
    const { assignment, attempts } = detail;
    const openAttempt = attempts.find((a) => a.attemptStatus === "IN_PROGRESS");
    const nonVoidCount = attempts.filter((a) => a.attemptStatus !== "VOIDED").length;
    const canStartNew =
        !openAttempt &&
        assignment.assignmentStatus === "ACTIVE" &&
        nonVoidCount < assignment.attemptLimit;

    return (
        <div className="stack-lg">
            {error ? (
                <ErrorBanner message={error.message} code={error.code} />
            ) : null}

            <section className="card stack-md">
                <div className="row-between" style={{ flexWrap: "wrap" }}>
                    <Link className="btn btn-ghost btn-sm" to="/student/assessments" style={{ paddingLeft: 0 }}>
                        <ArrowLeft size={14} aria-hidden="true" /> All Assessments
                    </Link>
                    <StatusBadge status={assignment.assignmentStatus} />
                </div>

                <div>
                    <div className="row-wrap" style={{ gap: "8px", marginBottom: "6px" }}>
                        <span className="badge badge-navy">{assignment.subjectName}</span>
                        <span className="badge badge-neutral">{assignment.assessmentType}</span>
                        <span className="badge badge-neutral">{assignment.className} · Section {assignment.sectionName}</span>
                    </div>
                    <h2 className="page-title">{assignment.title}</h2>
                </div>

                <div className="kpi-grid">
                    <div className="card-elevated">
                        <span className="card-subtitle">Total Marks</span>
                        <div className="kpi-value" style={{ fontSize: "1.35rem" }}>{assignment.totalMarks}</div>
                    </div>
                    <div className="card-elevated">
                        <span className="card-subtitle">Duration</span>
                        <div className="kpi-value" style={{ fontSize: "1.35rem" }}>
                            {assignment.durationMinutes ? `${assignment.durationMinutes} min` : "Untimed"}
                        </div>
                    </div>
                    <div className="card-elevated">
                        <span className="card-subtitle">Attempts Used</span>
                        <div className="kpi-value" style={{ fontSize: "1.35rem" }}>
                            {nonVoidCount} / {assignment.attemptLimit}
                        </div>
                    </div>
                    <div className="card-elevated">
                        <span className="card-subtitle">Window Closes</span>
                        <div style={{ fontWeight: 700, fontSize: "0.95rem", marginTop: "4px" }}>
                            {formatDate(assignment.availableUntil)} {formatTime(assignment.availableUntil)}
                        </div>
                    </div>
                </div>

                {assignment.instructions ? (
                    <div className="card-elevated stack-sm">
                        <strong>Instructions</strong>
                        <p style={{ margin: 0, whiteSpace: "pre-wrap", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
                            {assignment.instructions}
                        </p>
                    </div>
                ) : null}

                <div className="row-wrap">
                    {openAttempt ? (
                        <Link className="btn btn-accent" to={`/student/attempts/${openAttempt.id}`}>
                            <PlayCircle size={16} aria-hidden="true" /> Resume Attempt #{openAttempt.attemptNumber}
                        </Link>
                    ) : canStartNew ? (
                        <button
                            type="button"
                            className="btn btn-primary"
                            disabled={starting}
                            onClick={() => void handleStartAttempt()}
                        >
                            <PlayCircle size={16} aria-hidden="true" /> {starting ? "Starting..." : "Start Assessment Attempt"}
                        </button>
                    ) : (
                        <span className="card-subtitle">
                            {nonVoidCount >= assignment.attemptLimit
                                ? "Maximum attempt limit reached for this assessment."
                                : `Assessment status is ${assignment.assignmentStatus}.`}
                        </span>
                    )}
                </div>
            </section>

            {/* Attempt History */}
            <section className="card stack-md" aria-labelledby="attempt-history-heading">
                <h3 id="attempt-history-heading" className="card-title">Your Attempts</h3>
                {attempts.length === 0 ? (
                    <EmptyState title="No attempts yet" description="Start your first attempt above when the assessment window is open." />
                ) : (
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Attempt</th>
                                    <th>Status</th>
                                    <th>Started</th>
                                    <th>Submitted</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {attempts.map((a) => (
                                    <tr key={a.id}>
                                        <td>Attempt #{a.attemptNumber}</td>
                                        <td><StatusBadge status={a.attemptStatus} /></td>
                                        <td>{formatDate(a.startedAt)} {formatTime(a.startedAt)}</td>
                                        <td>{a.submittedAt ? `${formatDate(a.submittedAt)} ${formatTime(a.submittedAt)}` : "—"}</td>
                                        <td>
                                            {a.attemptStatus === "IN_PROGRESS" ? (
                                                <Link className="btn btn-primary btn-sm" to={`/student/attempts/${a.id}`}>
                                                    Resume <ArrowRight size={13} aria-hidden="true" />
                                                </Link>
                                            ) : a.attemptStatus !== "VOIDED" ? (
                                                <Link className="btn btn-secondary btn-sm" to={`/student/attempts/${a.id}?mode=summary`}>
                                                    View Summary <ArrowRight size={13} aria-hidden="true" />
                                                </Link>
                                            ) : null}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}
