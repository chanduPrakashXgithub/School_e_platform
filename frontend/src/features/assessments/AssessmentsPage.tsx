import React, { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { CheckCircle2, ClipboardCheck, Copy, Plus, Send, Sparkles } from "lucide-react";
import { apiRequest } from "../../shared/api/client";
import { usePreferences } from "../preferences/preferencesContextDef";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    ModalDialog,
    PaginationControls,
    StatusBadge
} from "../../shared/components/StateViews";
import type { AssessmentAssignmentItem, AssessmentListItem, PaginationMeta, StudioContextData } from "../../shared/types/api";

export function AssessmentsPage() {
    const location = useLocation();
    const { formatDate } = usePreferences();

    const [tab, setTab] = useState<"assessments" | "assignments" | "bank" | "rubrics">(
        location.pathname.endsWith("/grading") ? "assignments" : "assessments"
    );

    const [studioCtx, setStudioCtx] = useState<StudioContextData | null>(null);
    const [assessments, setAssessments] = useState<AssessmentListItem[]>([]);
    const [assessmentsPag, setAssessmentsPag] = useState<PaginationMeta | null>(null);
    const [assPage, setAssPage] = useState(1);
    const [assSearch, setAssSearch] = useState("");

    const [assignments, setAssignments] = useState<AssessmentAssignmentItem[]>([]);
    const [assignPag, setAssignPag] = useState<PaginationMeta | null>(null);

    const [bankQuestions, setBankQuestions] = useState<Array<{ id: string; questionType: string; subjectName?: string; marks: number; promptData?: { prompt?: string; questionText?: string } }>>([]);
    const [rubrics, setRubrics] = useState<Array<{ id: string; title: string; criteriaData?: Array<{ criterionId: string; title: string; maxMarks: number }> }>>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    // Selected assessment authoring detail
    const [selectedAssessmentId, setSelectedAssessmentId] = useState<string | null>(null);
    const [assessmentDetail, setAssessmentDetail] = useState<{
        assessment: AssessmentListItem;
        versions: Array<{ id: string; versionNumber: number; versionStatus: string; totalMarks: number }>;
        activeVersionQuestions: Array<{ versionQuestionId: string; questionType: string; effectiveMarks: number; promptData?: { prompt?: string; questionText?: string } }>;
    } | null>(null);

    // Inline question modal
    const [addQOpen, setAddQOpen] = useState(false);
    const [qType, setQType] = useState<"MCQ" | "TRUE_FALSE" | "NUMERICAL" | "SHORT_ANSWER" | "LONG_ANSWER">("MCQ");
    const [qPrompt, setQPrompt] = useState("");
    const [qMarks, setQMarks] = useState(5);
    const [qOptA, setQOptA] = useState("Option A");
    const [qOptB, setQOptB] = useState("Option B");
    const [qCorrectOpt, setQCorrectOpt] = useState("opt1");
    const [qTrueFalse, setQTrueFalse] = useState(true);
    const [qNumVal, setQNumVal] = useState(0);

    // Create Assessment modal
    const [createOpen, setCreateOpen] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [newType, setNewType] = useState<"FORMATIVE" | "PRACTICE" | "SUMMATIVE" | "DIAGNOSTIC">("FORMATIVE");
    const [newClassId, setNewClassId] = useState("");
    const [newSubjectId, setNewSubjectId] = useState("");
    const [newDuration, setNewDuration] = useState(30);

    // Assign published assessment modal
    const [assignModalOpen, setAssignModalOpen] = useState(false);
    const [assignSectionId, setAssignSectionId] = useState("");
    const [assignFrom, setAssignFrom] = useState("");
    const [assignUntil, setAssignUntil] = useState("");

    // Submissions / Grading Drawer
    const [submissionsModalAssign, setSubmissionsModalAssign] = useState<AssessmentAssignmentItem | null>(null);
    const [submissions, setSubmissions] = useState<Array<{ attemptId: string; studentName: string; attemptStatus: string; totalMarksAwarded: number | null; percentage: number | null; needsManualGrading?: boolean }>>([]);
    const [attemptReview, setAttemptReview] = useState<{
        attempt: { id: string; studentName?: string; attemptStatus: string };
        items: Array<{ versionQuestionId: string; questionType: string; effectiveMarks: number; promptData?: { prompt?: string }; studentResponse?: { id: string; responseData: unknown; autoScore: number | null; manualScore: number | null; finalScore: number | null } | null }>;
    } | null>(null);
    const [gradeDraft, setGradeDraft] = useState<Record<string, { marks: number; feedback: string }>>({});

    useEffect(() => {
        apiRequest<StudioContextData>("/api/v1/teacher/teaching-context")
            .then((ctx) => {
                setStudioCtx(ctx);
                if (ctx.sections.length > 0 && !newClassId) {
                    setNewClassId(ctx.sections[0].classId);
                    setAssignSectionId(ctx.sections[0].sectionId);
                }
                if (ctx.subjects.length > 0 && !newSubjectId) setNewSubjectId(ctx.subjects[0].subjectId);
            })
            .catch(() => {});
    }, [newClassId, newSubjectId]);

    const loadCurrentTab = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            if (tab === "assessments") {
                const res = await apiRequest<{ items: AssessmentListItem[]; pagination: PaginationMeta }>("/api/v1/teacher/assessments", {
                    query: { search: assSearch.trim() || undefined, page: assPage, limit: 15 }
                });
                setAssessments(res.items ?? []);
                setAssessmentsPag(res.pagination);
            } else if (tab === "assignments") {
                const res = await apiRequest<{ items: AssessmentAssignmentItem[]; pagination: PaginationMeta }>("/api/v1/teacher/assessment-assignments", {
                    query: { page: 1, limit: 25 }
                });
                setAssignments(res.items ?? []);
                setAssignPag(res.pagination);
            } else if (tab === "bank") {
                const res = await apiRequest<{ items: typeof bankQuestions }>("/api/v1/teacher/question-bank");
                setBankQuestions(res.items ?? []);
            } else {
                const res = await apiRequest<{ items?: typeof rubrics; rubrics?: typeof rubrics }>("/api/v1/teacher/assessment-rubrics");
                setRubrics(res.items ?? res.rubrics ?? []);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load assessments module");
        } finally {
            setLoading(false);
        }
    }, [tab, assSearch, assPage]);

    useEffect(() => {
        void loadCurrentTab();
    }, [loadCurrentTab]);

    const loadAssessmentDetail = async (id: string) => {
        setSelectedAssessmentId(id);
        setError(null);
        try {
            const detail = await apiRequest<typeof assessmentDetail>(`/api/v1/assessments/${id}`);
            setAssessmentDetail(detail);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load assessment detail");
        }
    };

    const handleCreateAssessment = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        if (!newTitle.trim() || !newClassId || !newSubjectId) return;
        try {
            const res = await apiRequest<{ assessment: AssessmentListItem }>("/api/v1/teacher/assessments", {
                method: "POST",
                body: {
                    classId: newClassId,
                    subjectId: newSubjectId,
                    assessmentType: newType,
                    title: newTitle.trim(),
                    durationMinutes: newDuration
                }
            });
            setCreateOpen(false);
            setNewTitle("");
            setNotice("Assessment created with initial editable draft.");
            await loadCurrentTab();
            if (res.assessment?.id) await loadAssessmentDetail(res.assessment.id);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create assessment");
        }
    };

    const handleAddInlineQuestion = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!assessmentDetail?.assessment.currentDraftVersionId || !qPrompt.trim()) return;
        setError(null);
        let promptData: Record<string, unknown> = { prompt: qPrompt.trim() };
        let answerConfig: Record<string, unknown> | null = null;
        let evaluationConfig: Record<string, unknown> | null = null;

        if (qType === "MCQ") {
            promptData = {
                prompt: qPrompt.trim(),
                options: [
                    { id: "opt1", text: qOptA.trim() || "Option A" },
                    { id: "opt2", text: qOptB.trim() || "Option B" }
                ]
            };
            answerConfig = { correctOptionId: qCorrectOpt };
        } else if (qType === "TRUE_FALSE") {
            answerConfig = { correctAnswer: qTrueFalse };
        } else if (qType === "NUMERICAL") {
            answerConfig = { expectedValue: qNumVal, tolerance: 0 };
        } else {
            evaluationConfig = { mode: "MANUAL" };
        }

        try {
            await apiRequest(`/api/v1/assessments/${assessmentDetail.assessment.id}/versions/${assessmentDetail.assessment.currentDraftVersionId}/questions`, {
                method: "POST",
                body: {
                    question: {
                        questionType: qType,
                        promptData,
                        answerConfig,
                        evaluationConfig,
                        marks: qMarks,
                        negativeMarks: 0,
                        saveToBank: true
                    }
                }
            });
            setAddQOpen(false);
            setQPrompt("");
            setNotice("Question added to draft version and saved to Question Bank.");
            await loadAssessmentDetail(assessmentDetail.assessment.id);
            await loadCurrentTab();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to add question");
        }
    };

    const handlePublishAssessment = async () => {
        if (!assessmentDetail?.assessment.currentDraftVersionId) return;
        setError(null);
        try {
            await apiRequest(
                `/api/v1/assessments/${assessmentDetail.assessment.id}/versions/${assessmentDetail.assessment.currentDraftVersionId}/publish`,
                { method: "POST", body: {} }
            );
            setNotice("Assessment version published cleanly and ready to assign to sections.");
            await loadAssessmentDetail(assessmentDetail.assessment.id);
            await loadCurrentTab();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Publish failed validation");
        }
    };

    const handleAssignToSection = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!assessmentDetail?.assessment.currentPublishedVersionId || !assignSectionId || !assignFrom || !assignUntil) return;
        setError(null);
        try {
            await apiRequest(
                `/api/v1/assessments/${assessmentDetail.assessment.id}/versions/${assessmentDetail.assessment.currentPublishedVersionId}/assignments`,
                {
                    method: "POST",
                    body: {
                        sectionId: assignSectionId,
                        availableFrom: new Date(assignFrom).toISOString(),
                        availableUntil: new Date(assignUntil).toISOString(),
                        assignmentStatus: "ACTIVE",
                        attemptLimit: 1,
                        resultReleaseMode: "MANUAL"
                    }
                }
            );
            setAssignModalOpen(false);
            setNotice("Assessment assigned to section.");
            setTab("assignments");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create section assignment");
        }
    };

    const openSubmissions = async (assign: AssessmentAssignmentItem) => {
        setSubmissionsModalAssign(assign);
        setAttemptReview(null);
        try {
            const res = await apiRequest<{ items: typeof submissions }>(`/api/v1/teacher/assessment-assignments/${assign.id}/submissions`);
            setSubmissions(res.items ?? []);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not load submissions");
        }
    };

    const openAttemptReview = async (attemptId: string) => {
        try {
            const res = await apiRequest<typeof attemptReview>(`/api/v1/teacher/assessment-attempts/${attemptId}`);
            setAttemptReview(res);
            const initDraft: Record<string, { marks: number; feedback: string }> = {};
            for (const item of res?.items ?? []) {
                if (item.studentResponse) {
                    initDraft[item.studentResponse.id] = {
                        marks: item.studentResponse.manualScore ?? item.studentResponse.autoScore ?? 0,
                        feedback: ""
                    };
                }
            }
            setGradeDraft(initDraft);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to open attempt review");
        }
    };

    const uniqueClasses = Array.from(new Map((studioCtx?.sections ?? []).map((s) => [s.classId, { classId: s.classId, className: s.className }])).values());
    const uniqueSubjects = Array.from(new Map((studioCtx?.subjects ?? []).map((s) => [s.subjectId, { subjectId: s.subjectId, subjectName: s.subjectName }])).values());

    return (
        <div className="stack-lg">
            {error ? <ErrorBanner message={error} /> : null}
            {notice ? (
                <div role="status" className="card" style={{ backgroundColor: "var(--status-success-bg)", borderColor: "var(--status-success-border)", color: "var(--status-success-text)", padding: "12px 16px" }}>
                    {notice}
                </div>
            ) : null}

            <section className="card">
                <div className="row-between" style={{ flexWrap: "wrap", gap: "10px" }}>
                    <div className="row-wrap" role="tablist">
                        {(["assessments", "assignments", "bank", "rubrics"] as const).map((t) => (
                            <button
                                key={t}
                                type="button"
                                role="tab"
                                aria-selected={tab === t}
                                className={tab === t ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"}
                                onClick={() => setTab(t)}
                            >
                                {t === "assessments" ? "Assessments" : t === "assignments" ? "Assignments & Grading" : t === "bank" ? "Question Bank" : "Rubrics"}
                            </button>
                        ))}
                    </div>

                    <div className="row-wrap" style={{ gap: "8px" }}>
                        {tab === "assessments" ? (
                            <input
                                type="search"
                                aria-label="Search assessments"
                                className="input"
                                placeholder="Search title..."
                                value={assSearch}
                                onChange={(e) => { setAssSearch(e.target.value); setAssPage(1); }}
                                style={{ width: "210px" }}
                            />
                        ) : null}
                        <button type="button" className="btn btn-accent btn-sm" onClick={() => setCreateOpen(true)}>
                            <Plus size={14} /> New Assessment
                        </button>
                    </div>
                </div>
            </section>

            {loading ? (
                <LoadingSkeleton rows={5} height={24} />
            ) : tab === "assessments" ? (
                <div className="dashboard-main-grid" style={{ gridTemplateColumns: "minmax(280px, 1fr) minmax(0, 1.85fr)" }}>
                    <section className="card">
                        <div className="card-header">
                            <h2 className="card-title">Assessments</h2>
                        </div>
                        {assessments.length === 0 ? (
                            <EmptyState icon={<ClipboardCheck size={18} />} title="No assessments yet" description="Author quizzes, practice tests, or exams across all 12 supported question types." />
                        ) : (
                            <div className="stack-sm">
                                {assessments.map((a) => (
                                    <button
                                        key={a.id}
                                        type="button"
                                        onClick={() => void loadAssessmentDetail(a.id)}
                                        style={{
                                            textAlign: "left",
                                            padding: "12px",
                                            borderRadius: "var(--radius-sm)",
                                            border: selectedAssessmentId === a.id ? "2px solid var(--brand-navy)" : "1px solid var(--border-subtle)",
                                            backgroundColor: selectedAssessmentId === a.id ? "var(--brand-surface-elevated)" : "var(--brand-cream-soft)"
                                        }}
                                    >
                                        <div className="row-between">
                                            <strong>{a.title}</strong>
                                            <StatusBadge status={a.currentPublishedVersionId ? "PUBLISHED" : "DRAFT"} />
                                        </div>
                                        <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "3px" }}>
                                            {a.assessmentType} · {a.className} · {a.subjectName} · {a.totalMarks} marks
                                        </div>
                                    </button>
                                ))}
                                {assessmentsPag ? (
                                    <PaginationControls page={assessmentsPag.page} totalPages={assessmentsPag.totalPages} total={assessmentsPag.total} onPageChange={setAssPage} />
                                ) : null}
                            </div>
                        )}
                    </section>

                    <section className="card">
                        {!assessmentDetail ? (
                            <EmptyState title="Select an assessment" description="Inspect versions, add questions, publish, or assign to sections." />
                        ) : (
                            <div className="stack-md">
                                <div className="row-between" style={{ flexWrap: "wrap", gap: "8px" }}>
                                    <div>
                                        <h2 className="card-title" style={{ fontSize: "1.18rem" }}>{assessmentDetail.assessment.title}</h2>
                                        <p className="card-subtitle">
                                            {assessmentDetail.assessment.className} · {assessmentDetail.assessment.subjectName} · Total Marks: {assessmentDetail.assessment.totalMarks}
                                        </p>
                                    </div>
                                    <div className="row-wrap" style={{ gap: "6px" }}>
                                        {assessmentDetail.assessment.currentDraftVersionId ? (
                                            <>
                                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAddQOpen(true)}>
                                                    <Plus size={14} /> Add Question
                                                </button>
                                                <button type="button" className="btn btn-accent btn-sm" onClick={() => void handlePublishAssessment()}>
                                                    <Send size={14} /> Publish
                                                </button>
                                            </>
                                        ) : null}
                                        {assessmentDetail.assessment.currentPublishedVersionId ? (
                                            <button type="button" className="btn btn-primary btn-sm" onClick={() => setAssignModalOpen(true)}>
                                                <Sparkles size={14} /> Assign to Section
                                            </button>
                                        ) : null}
                                        <button
                                            type="button"
                                            className="btn btn-ghost btn-sm"
                                            onClick={async () => {
                                                await apiRequest(`/api/v1/assessments/${assessmentDetail.assessment.id}/duplicate`, { method: "POST", body: {} });
                                                setNotice("Assessment duplicated into a fresh draft.");
                                                await loadCurrentTab();
                                            }}
                                        >
                                            <Copy size={14} /> Duplicate
                                        </button>
                                    </div>
                                </div>

                                <div className="stack-sm">
                                    <strong>Questions ({assessmentDetail.activeVersionQuestions.length})</strong>
                                    {assessmentDetail.activeVersionQuestions.length === 0 ? (
                                        <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", margin: 0 }}>No questions added yet.</p>
                                    ) : (
                                        assessmentDetail.activeVersionQuestions.map((q, idx) => (
                                            <div key={q.versionQuestionId} className="card-elevated row-between">
                                                <div>
                                                    <span className="badge badge-navy" style={{ marginRight: "8px" }}>Q{idx + 1} · {q.questionType}</span>
                                                    <span>{q.promptData?.prompt || q.promptData?.questionText || "Question prompt"}</span>
                                                </div>
                                                <strong>{q.effectiveMarks} pts</strong>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        )}
                    </section>
                </div>
            ) : tab === "assignments" ? (
                <section className="card">
                    <div className="card-header">
                        <div>
                            <h2 className="card-title">Section Assignments & Grading Queue</h2>
                            <p className="card-subtitle">Inspect submissions, apply manual/rubric grades, finalize, and release student results</p>
                        </div>
                        {assignPag ? <span className="badge badge-neutral">{assignPag.total} assignments</span> : null}
                    </div>
                    {assignments.length === 0 ? (
                        <EmptyState title="No section assignments" description="Publish an assessment first, then assign it to an active section." />
                    ) : (
                        <div className="table-wrap">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Assessment</th>
                                        <th>Section / Subject</th>
                                        <th>Window</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {assignments.map((asgn) => (
                                        <tr key={asgn.id}>
                                            <td style={{ fontWeight: 700 }}>{asgn.assessmentTitle}</td>
                                            <td>{asgn.className} {asgn.sectionName} · {asgn.subjectName}</td>
                                            <td style={{ fontSize: "0.82rem" }}>
                                                {formatDate(asgn.availableFrom)} – {formatDate(asgn.availableUntil)}
                                            </td>
                                            <td><StatusBadge status={asgn.assignmentStatus} /></td>
                                            <td>
                                                <div className="row-wrap" style={{ gap: "6px" }}>
                                                    <button type="button" className="btn btn-primary btn-sm" onClick={() => void openSubmissions(asgn)}>
                                                        Submissions / Grade
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-secondary btn-sm"
                                                        onClick={async () => {
                                                            await apiRequest(`/api/v1/teacher/assessment-assignments/${asgn.id}/release-results`, { method: "POST", body: {} });
                                                            setNotice("Results released to eligible students and notifications dispatched.");
                                                        }}
                                                    >
                                                        <CheckCircle2 size={13} /> Release Results
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            ) : tab === "bank" ? (
                <section className="card">
                    <div className="card-header">
                        <h2 className="card-title">Reusable Question Bank ({bankQuestions.length})</h2>
                    </div>
                    {bankQuestions.length === 0 ? (
                        <EmptyState title="Question Bank is empty" description="Questions created with 'Save to Bank' appear here for reuse." />
                    ) : (
                        <div className="stack-sm">
                            {bankQuestions.map((bq) => (
                                <div key={bq.id} className="card-elevated row-between">
                                    <div>
                                        <StatusBadge status={bq.questionType} tone="navy" />
                                        <span style={{ marginLeft: "8px", fontWeight: 600 }}>{bq.promptData?.prompt || bq.promptData?.questionText || "Question"}</span>
                                    </div>
                                    <strong>{bq.marks} marks</strong>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            ) : (
                <section className="card">
                    <div className="card-header">
                        <h2 className="card-title">Grading Rubrics ({rubrics.length})</h2>
                    </div>
                    {rubrics.length === 0 ? (
                        <EmptyState title="No rubrics defined yet" description="Rubrics standardize manual criteria scoring for short and long answers." />
                    ) : (
                        <div className="stack-sm">
                            {rubrics.map((r) => (
                                <div key={r.id} className="card-elevated">
                                    <strong>{r.title}</strong>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {/* Create Assessment Modal */}
            <ModalDialog open={createOpen} title="Create Assessment" onClose={() => setCreateOpen(false)}>
                <form onSubmit={handleCreateAssessment} className="stack-md">
                    <label className="field">
                        <span className="field-label">Title</span>
                        <input className="input" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. Unit 1 Diagnostic Quiz" required />
                    </label>
                    <div className="grid-2">
                        <label className="field">
                            <span className="field-label">Class</span>
                            <select className="select" value={newClassId} onChange={(e) => setNewClassId(e.target.value)} required>
                                {uniqueClasses.map((c) => <option key={c.classId} value={c.classId}>{c.className}</option>)}
                            </select>
                        </label>
                        <label className="field">
                            <span className="field-label">Subject</span>
                            <select className="select" value={newSubjectId} onChange={(e) => setNewSubjectId(e.target.value)} required>
                                {uniqueSubjects.map((s) => <option key={s.subjectId} value={s.subjectId}>{s.subjectName}</option>)}
                            </select>
                        </label>
                    </div>
                    <div className="grid-2">
                        <label className="field">
                            <span className="field-label">Assessment Type</span>
                            <select className="select" value={newType} onChange={(e) => setNewType(e.target.value as typeof newType)}>
                                <option value="FORMATIVE">Formative</option>
                                <option value="PRACTICE">Practice</option>
                                <option value="SUMMATIVE">Summative</option>
                                <option value="DIAGNOSTIC">Diagnostic</option>
                            </select>
                        </label>
                        <label className="field">
                            <span className="field-label">Duration (Minutes)</span>
                            <input type="number" min={1} max={360} className="input" value={newDuration} onChange={(e) => setNewDuration(Number(e.target.value) || 30)} />
                        </label>
                    </div>
                    <div className="row-wrap" style={{ justifyContent: "flex-end" }}>
                        <button type="submit" className="btn btn-primary">Create Assessment</button>
                    </div>
                </form>
            </ModalDialog>

            {/* Add Question Modal */}
            <ModalDialog open={addQOpen} title="Add Question to Draft" onClose={() => setAddQOpen(false)}>
                <form onSubmit={handleAddInlineQuestion} className="stack-md">
                    <div className="grid-2">
                        <label className="field">
                            <span className="field-label">Question Type</span>
                            <select className="select" value={qType} onChange={(e) => setQType(e.target.value as typeof qType)}>
                                <option value="MCQ">MCQ (Auto)</option>
                                <option value="TRUE_FALSE">True / False (Auto)</option>
                                <option value="NUMERICAL">Numerical (Auto)</option>
                                <option value="SHORT_ANSWER">Short Answer (Manual)</option>
                                <option value="LONG_ANSWER">Long Answer (Manual)</option>
                            </select>
                        </label>
                        <label className="field">
                            <span className="field-label">Marks</span>
                            <input type="number" min={1} max={1000} className="input" value={qMarks} onChange={(e) => setQMarks(Number(e.target.value) || 1)} />
                        </label>
                    </div>
                    <label className="field">
                        <span className="field-label">Question Prompt</span>
                        <textarea className="textarea" rows={2} value={qPrompt} onChange={(e) => setQPrompt(e.target.value)} required />
                    </label>
                    {qType === "MCQ" ? (
                        <div className="stack-sm">
                            <div className="grid-2">
                                <input className="input" aria-label="Option A" value={qOptA} onChange={(e) => setQOptA(e.target.value)} />
                                <input className="input" aria-label="Option B" value={qOptB} onChange={(e) => setQOptB(e.target.value)} />
                            </div>
                            <select className="select" value={qCorrectOpt} onChange={(e) => setQCorrectOpt(e.target.value)} aria-label="Correct option">
                                <option value="opt1">Correct: Option A</option>
                                <option value="opt2">Correct: Option B</option>
                            </select>
                        </div>
                    ) : qType === "TRUE_FALSE" ? (
                        <select className="select" value={String(qTrueFalse)} onChange={(e) => setQTrueFalse(e.target.value === "true")} aria-label="Correct boolean answer">
                            <option value="true">True</option>
                            <option value="false">False</option>
                        </select>
                    ) : qType === "NUMERICAL" ? (
                        <input type="number" step="any" className="input" value={qNumVal} onChange={(e) => setQNumVal(Number(e.target.value))} aria-label="Expected numeric answer" />
                    ) : null}
                    <div className="row-wrap" style={{ justifyContent: "flex-end" }}>
                        <button type="submit" className="btn btn-primary">Save Question</button>
                    </div>
                </form>
            </ModalDialog>

            {/* Assign Modal */}
            <ModalDialog open={assignModalOpen} title="Assign Assessment to Section" onClose={() => setAssignModalOpen(false)}>
                <form onSubmit={handleAssignToSection} className="stack-md">
                    <label className="field">
                        <span className="field-label">Section</span>
                        <select className="select" value={assignSectionId} onChange={(e) => setAssignSectionId(e.target.value)} required>
                            {(studioCtx?.sections ?? []).map((s) => (
                                <option key={s.sectionId} value={s.sectionId}>{s.className} {s.sectionName}</option>
                            ))}
                        </select>
                    </label>
                    <div className="grid-2">
                        <label className="field">
                            <span className="field-label">Available From</span>
                            <input type="datetime-local" className="input" value={assignFrom} onChange={(e) => setAssignFrom(e.target.value)} required />
                        </label>
                        <label className="field">
                            <span className="field-label">Available Until</span>
                            <input type="datetime-local" className="input" value={assignUntil} onChange={(e) => setAssignUntil(e.target.value)} required />
                        </label>
                    </div>
                    <div className="row-wrap" style={{ justifyContent: "flex-end" }}>
                        <button type="submit" className="btn btn-primary">Activate Assignment</button>
                    </div>
                </form>
            </ModalDialog>

            {/* Submissions & Grading Modal */}
            <ModalDialog open={Boolean(submissionsModalAssign)} title={`Submissions — ${submissionsModalAssign?.assessmentTitle || ""}`} onClose={() => setSubmissionsModalAssign(null)} maxWidth="760px">
                <div className="stack-md">
                    {submissions.length === 0 ? (
                        <EmptyState title="No submissions yet" description="Student attempts submitted for this assignment will appear here for review." />
                    ) : (
                        <div className="stack-sm">
                            {submissions.map((sub) => (
                                <div key={sub.attemptId} className="card-elevated row-between">
                                    <div>
                                        <strong>{sub.studentName}</strong> · <StatusBadge status={sub.attemptStatus} />
                                        <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                                            Score: {sub.totalMarksAwarded ?? "—"} ({sub.percentage ?? "—"}%)
                                        </div>
                                    </div>
                                    <button type="button" className="btn btn-primary btn-sm" onClick={() => void openAttemptReview(sub.attemptId)}>
                                        Review & Grade
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {attemptReview ? (
                        <div className="card stack-sm" style={{ backgroundColor: "var(--brand-cream-soft)" }}>
                            <div className="row-between">
                                <strong>Attempt Grading ({attemptReview.attempt.studentName || `Attempt #${attemptReview.attempt.id}`})</strong>
                                <button
                                    type="button"
                                    className="btn btn-accent btn-sm"
                                    onClick={async () => {
                                        await apiRequest(`/api/v1/teacher/assessment-attempts/${attemptReview.attempt.id}/finalize-grade`, { method: "POST", body: {} });
                                        setNotice("Attempt grade finalized.");
                                        if (submissionsModalAssign) await openSubmissions(submissionsModalAssign);
                                    }}
                                >
                                    Finalize Grade
                                </button>
                            </div>
                            {attemptReview.items.map((item, idx) => (
                                <div key={item.versionQuestionId} className="card-elevated stack-sm">
                                    <div>
                                        <span className="badge badge-navy" style={{ marginRight: "6px" }}>Q{idx + 1} · {item.questionType}</span>
                                        {item.promptData?.prompt || "Question"} (Max {item.effectiveMarks} pts)
                                    </div>
                                    {item.studentResponse ? (
                                        <div className="row-wrap" style={{ gap: "8px" }}>
                                            <input
                                                type="number"
                                                step="0.5"
                                                className="input"
                                                aria-label={`Marks awarded for Q${idx + 1}`}
                                                style={{ width: "110px" }}
                                                value={gradeDraft[item.studentResponse.id]?.marks ?? 0}
                                                onChange={(e) => {
                                                    const id = item.studentResponse!.id;
                                                    setGradeDraft((prev) => ({
                                                        ...prev,
                                                        [id]: { ...(prev[id] || { feedback: "" }), marks: Number(e.target.value) }
                                                    }));
                                                }}
                                            />
                                            <input
                                                className="input"
                                                style={{ flex: 1 }}
                                                placeholder="Teacher feedback"
                                                value={gradeDraft[item.studentResponse.id]?.feedback ?? ""}
                                                onChange={(e) => {
                                                    const id = item.studentResponse!.id;
                                                    setGradeDraft((prev) => ({
                                                        ...prev,
                                                        [id]: { ...(prev[id] || { marks: 0 }), feedback: e.target.value }
                                                    }));
                                                }}
                                            />
                                            <button
                                                type="button"
                                                className="btn btn-secondary btn-sm"
                                                onClick={async () => {
                                                    const id = item.studentResponse!.id;
                                                    const draft = gradeDraft[id];
                                                    await apiRequest(`/api/v1/teacher/assessment-responses/${id}/grade`, {
                                                        method: "PUT",
                                                        body: { marksAwarded: draft?.marks ?? 0, feedback: draft?.feedback || null }
                                                    });
                                                    setNotice("Response grade saved.");
                                                }}
                                            >
                                                Save Score
                                            </button>
                                        </div>
                                    ) : (
                                        <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>No response submitted</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : null}
                </div>
            </ModalDialog>
        </div>
    );
}
