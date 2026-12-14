import { useCallback, useEffect, useState } from "react";
import { Award, BookCheck, Target } from "lucide-react";
import { Link } from "react-router-dom";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    ModalDialog,
    StatusBadge,
    UnavailableNotice
} from "../../../shared/components/StateViews";
import type {
    StudentMetricEnvelope,
    StudentProgressOverviewResponse,
    StudentSubjectProgressItem
} from "../../../shared/types/api";
import { usePreferences } from "../../preferences/preferencesContextDef";
import { HorizontalBarChart } from "../../teacher-dashboard/components/SimpleCharts";
import { studentProgressApi } from "../api/student-progress.api";
import { formatErrorMessage } from "../utils/student-helpers";

function formatMetricDisplay(metric: StudentMetricEnvelope): string {
    if (metric.sufficiencyStatus === "UNAVAILABLE") return "Unavailable";
    if (metric.sufficiencyStatus === "NOT_ASSESSED" || metric.value === null) return "Not assessed";
    return `${metric.value}%`;
}

export function StudentProgressPage() {
    const { formatDate } = usePreferences();

    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [subjectId, setSubjectId] = useState("");

    const [overview, setOverview] = useState<StudentProgressOverviewResponse | null>(null);
    const [subjectsProgress, setSubjectsProgress] = useState<StudentSubjectProgressItem[]>([]);
    const [topicModal, setTopicModal] = useState<Awaited<ReturnType<typeof studentProgressApi.getTopicProgress>> | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<{ message: string; code?: string } | null>(null);

    const loadProgress = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [ov, subs] = await Promise.all([
                studentProgressApi.getOverview({
                    from: fromDate || undefined,
                    to: toDate || undefined,
                    subjectId: subjectId || undefined
                }),
                studentProgressApi.getSubjects({
                    from: fromDate || undefined,
                    to: toDate || undefined
                })
            ]);
            setOverview(ov);
            setSubjectsProgress(subs.subjects ?? []);
            if (!fromDate && ov.window.from) setFromDate(ov.window.from);
            if (!toDate && ov.window.to) setToDate(ov.window.to);
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to load your progress analytics."));
        } finally {
            setLoading(false);
        }
    }, [fromDate, toDate, subjectId]);

    useEffect(() => {
        void loadProgress();
    }, [loadProgress]);

    const openTopicDrilldown = async (topicId: string) => {
        try {
            const res = await studentProgressApi.getTopicProgress(topicId, {
                from: fromDate || undefined,
                to: toDate || undefined
            });
            setTopicModal(res);
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to load topic progress details."));
        }
    };

    if (loading && !overview) {
        return <div className="card"><LoadingSkeleton rows={6} height={24} /></div>;
    }

    if (error && !overview) {
        return <ErrorBanner message={error.message} code={error.code} onRetry={() => void loadProgress()} />;
    }

    if (!overview) return null;

    const chartData = subjectsProgress.map((s) => {
        const lessonPct = s.lessonsTotal > 0 ? Math.round((s.lessonsCompleted / s.lessonsTotal) * 100) : 0;
        const val = s.releasedAssessmentAverage.value ?? lessonPct;
        return {
            label: `${s.subjectName} (${s.subjectCode})`,
            value: val,
            accent: s.releasedAssessmentAverage.value === null,
            subtitle: s.releasedAssessmentAverage.value !== null
                ? `${s.releasedAssessmentAverage.numerator}/${s.releasedAssessmentAverage.denominator} marks`
                : `${s.lessonsCompleted}/${s.lessonsTotal} lessons`
        };
    });

    return (
        <div className="stack-lg">
            {error ? <ErrorBanner message={error.message} code={error.code} /> : null}

            {/* Window & Filter Bar */}
            <section className="card row-between" style={{ flexWrap: "wrap" }}>
                <div className="row-wrap">
                    <StatusBadge status={overview.overallMasteryStatus} />
                    <span className="card-subtitle">
                        Window: {formatDate(overview.window.from)} – {formatDate(overview.window.to)} ({overview.window.timezone})
                    </span>
                </div>

                <div className="row-wrap">
                    <input
                        type="date"
                        className="input"
                        style={{ width: "auto" }}
                        aria-label="Progress window start date"
                        value={fromDate}
                        onChange={(e) => setFromDate(e.target.value)}
                    />
                    <input
                        type="date"
                        className="input"
                        style={{ width: "auto" }}
                        aria-label="Progress window end date"
                        value={toDate}
                        onChange={(e) => setToDate(e.target.value)}
                    />
                    <select
                        className="select"
                        style={{ width: "auto" }}
                        aria-label="Filter progress by subject"
                        value={subjectId}
                        onChange={(e) => setSubjectId(e.target.value)}
                    >
                        <option value="">All Subjects</option>
                        {subjectsProgress.map((s) => (
                            <option key={s.subjectId} value={s.subjectId}>{s.subjectName}</option>
                        ))}
                    </select>
                </div>
            </section>

            {/* Metric Cards */}
            <section className="kpi-grid">
                <div className="card">
                    <span className="card-subtitle">Released Assessment Avg</span>
                    <div className="kpi-value" style={{ fontSize: "1.45rem", marginTop: "6px" }}>
                        {formatMetricDisplay(overview.metrics.releasedAssessmentAverage)}
                    </div>
                    <span className="card-subtitle">
                        {overview.metrics.releasedAssessmentAverage.sampleSize} released result(s)
                    </span>
                </div>
                <div className="card">
                    <span className="card-subtitle">Assessment Completion</span>
                    <div className="kpi-value" style={{ fontSize: "1.45rem", marginTop: "6px" }}>
                        {formatMetricDisplay(overview.metrics.assessmentCompletionRate)}
                    </div>
                    <span className="card-subtitle">
                        {overview.metrics.assessmentCompletionRate.numerator ?? 0} / {overview.metrics.assessmentCompletionRate.denominator ?? 0} assigned
                    </span>
                </div>
                <div className="card">
                    <span className="card-subtitle">Lesson Completion</span>
                    <div className="kpi-value" style={{ fontSize: "1.45rem", marginTop: "6px" }}>
                        {formatMetricDisplay(overview.metrics.lessonCompletionRate)}
                    </div>
                    <span className="card-subtitle">
                        {overview.lessonCounts.completed} completed · {overview.lessonCounts.inProgress} in progress
                    </span>
                </div>
                <div className="card">
                    <span className="card-subtitle">Live Class Participation</span>
                    <div className="kpi-value" style={{ fontSize: "1.45rem", marginTop: "6px" }}>
                        {formatMetricDisplay(overview.metrics.classroomParticipationRate)}
                    </div>
                    <span className="card-subtitle">
                        {overview.metrics.classroomParticipationRate.numerator ?? 0} / {overview.metrics.classroomParticipationRate.denominator ?? 0} activities
                    </span>
                </div>
            </section>

            <UnavailableNotice
                label="Official Attendance"
                reason="Official school attendance is outside platform scope (OFFICIAL_ATTENDANCE_OUT_OF_SCOPE) and is never calculated from lesson logins."
            />

            {/* Subject Breakdown Chart + Table */}
            <section className="card stack-md">
                <div>
                    <h2 className="card-title">Subject-by-Subject Progress</h2>
                    <p className="card-subtitle">Released assessment mastery paired with published lesson completion</p>
                </div>

                {subjectsProgress.length === 0 ? (
                    <EmptyState title="No subject progress records yet" description="Complete lessons or wait for released assessments to view subject summaries." />
                ) : (
                    <>
                        <HorizontalBarChart
                            data={chartData}
                            title="Student Progress by Subject"
                        />

                        <div className="table-wrap">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Subject</th>
                                        <th>Mastery Status</th>
                                        <th>Released Average</th>
                                        <th>Lessons Completed</th>
                                        <th>In Progress</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {subjectsProgress.map((sub) => (
                                        <tr key={sub.subjectId}>
                                            <td><strong>{sub.subjectName}</strong> ({sub.subjectCode})</td>
                                            <td><StatusBadge status={sub.masteryStatus} /></td>
                                            <td>{formatMetricDisplay(sub.releasedAssessmentAverage)}</td>
                                            <td>{sub.lessonsCompleted} / {sub.lessonsTotal}</td>
                                            <td>{sub.lessonsInProgress}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </section>

            <div className="dashboard-main-grid">
                {/* Recent Assessments History */}
                <section className="card stack-md">
                    <h2 className="card-title"><Award size={16} style={{ verticalAlign: "middle", marginRight: "6px" }} /> Assessment History</h2>
                    {overview.recentAssessments.length === 0 ? (
                        <EmptyState title="No submitted assessments in window" description="Submitted assessments appear here with released grades or pending-release status." />
                    ) : (
                        <div className="stack-sm">
                            {overview.recentAssessments.map((a) => (
                                <Link
                                    key={a.attemptId}
                                    to={`/student/attempts/${a.attemptId}?mode=summary`}
                                    className="card-elevated row-between"
                                    style={{ padding: "12px 14px" }}
                                >
                                    <div>
                                        <strong>{a.title}</strong>
                                        <div className="card-subtitle">
                                            {a.subjectName} · {a.submittedAt ? formatDate(a.submittedAt) : "—"}
                                        </div>
                                    </div>
                                    <div style={{ textAlign: "right" }}>
                                        {a.isReleased ? (
                                            <strong>{a.marksAwarded} / {a.totalMarks} ({a.percentage}%)</strong>
                                        ) : (
                                            <StatusBadge status={a.resultStatus} />
                                        )}
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </section>

                {/* Topic Mastery & Recent Lessons */}
                <div className="stack-md">
                    <section className="card stack-md">
                        <h2 className="card-title"><Target size={16} style={{ verticalAlign: "middle", marginRight: "6px" }} /> Topic Mastery</h2>
                        {overview.topicMastery.length === 0 ? (
                            <EmptyState title="No topic evidence yet" description="Released question-tagged assessments populate concept mastery here." />
                        ) : (
                            <div className="stack-sm">
                                {overview.topicMastery.map((tp) => (
                                    <button
                                        key={tp.topicId}
                                        type="button"
                                        className="card-elevated row-between"
                                        style={{ textAlign: "left", padding: "11px 14px" }}
                                        onClick={() => void openTopicDrilldown(tp.topicId)}
                                    >
                                        <div>
                                            <strong>{tp.topicTitle}</strong>
                                            <div className="card-subtitle">{tp.unitTitle} · {tp.chapterTitle}</div>
                                        </div>
                                        <StatusBadge status={tp.masteryStatus} />
                                    </button>
                                ))}
                            </div>
                        )}
                    </section>

                    <section className="card stack-md">
                        <h2 className="card-title"><BookCheck size={16} style={{ verticalAlign: "middle", marginRight: "6px" }} /> Recent Lesson Activity</h2>
                        {overview.recentLessons.length === 0 ? (
                            <EmptyState title="No lesson activity yet" description="Started and completed lessons appear here." />
                        ) : (
                            <div className="stack-sm">
                                {overview.recentLessons.map((les) => (
                                    <Link
                                        key={les.lessonId}
                                        to={`/student/lessons/${les.lessonId}`}
                                        className="card-elevated row-between"
                                        style={{ padding: "11px 14px" }}
                                    >
                                        <div>
                                            <strong>{les.title}</strong>
                                            <div className="card-subtitle">{les.subjectName} · {les.completionPercentage}%</div>
                                        </div>
                                        <StatusBadge status={les.progressState} />
                                    </Link>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            </div>

            {/* Topic Drilldown Modal */}
            <ModalDialog
                open={Boolean(topicModal)}
                title={topicModal?.topic.topicTitle || "Topic Mastery"}
                onClose={() => setTopicModal(null)}
            >
                {topicModal ? (
                    <div className="stack-md">
                        <div className="row-between">
                            <span className="card-subtitle">
                                {topicModal.topic.subjectName} · {topicModal.topic.unitTitle} · {topicModal.topic.chapterTitle}
                            </span>
                            <StatusBadge status={topicModal.masteryStatus} />
                        </div>
                        <div className="card-elevated">
                            <strong>Assessment Evidence:</strong>{" "}
                            {formatMetricDisplay(topicModal.assessmentEvidence)} (samples: {topicModal.assessmentEvidence.sampleSize})
                        </div>
                        {topicModal.objectives.length > 0 ? (
                            <div className="stack-sm">
                                <strong>Objectives</strong>
                                <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.86rem" }}>
                                    {topicModal.objectives.map((o) => <li key={o.objectiveId}>{o.text}</li>)}
                                </ul>
                            </div>
                        ) : null}
                        {topicModal.lessons.length > 0 ? (
                            <div className="stack-sm">
                                <strong>Lessons</strong>
                                {topicModal.lessons.map((l) => (
                                    <Link key={l.lessonId} to={`/student/lessons/${l.lessonId}`} className="row-between card-elevated" style={{ padding: "8px 12px" }}>
                                        <span>{l.title}</span>
                                        <StatusBadge status={l.progressState} />
                                    </Link>
                                ))}
                            </div>
                        ) : null}
                    </div>
                ) : null}
            </ModalDialog>
        </div>
    );
}
