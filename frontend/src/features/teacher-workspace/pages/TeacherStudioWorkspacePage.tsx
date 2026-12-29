import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertTriangle, Download, Eye, Plus, Radio, Save, Send, Sparkles, Trash2 } from "lucide-react";
import { EmptyState, ErrorBanner, LoadingSkeleton, ModalDialog, StatusBadge } from "../../../shared/components/StateViews";
import {
    teacherWorkspaceApi,
    type ApprovedTeacherResource,
    type WorkspaceLessonDetail,
    type WorkspaceLessonItem,
    type WorkspaceLessonSection
} from "../api/teacher-workspace.api";

const SECTION_TYPES = [
    "INTRODUCTION", "OBJECTIVES", "PREREQUISITES", "EXPLANATION", "CONCEPT_BREAKDOWN",
    "STEP_BY_STEP", "REAL_WORLD_EXAMPLE", "MATH_EXAMPLE", "DIAGRAM", "TABLE_FORMULA",
    "CLASSROOM_ACTIVITY", "DISCUSSION", "PRACTICE", "SUMMARY", "HOMEWORK", "ASSESSMENT",
    "TEACHING_NOTES", "PRESENTATION", "VIDEO_ANIMATION"
];

const STYLES = [
    "SIMPLE_EXPLANATION", "DETAILED_EXPLANATION", "STEP_BY_STEP", "EXAMPLE_DRIVEN",
    "STORY_BASED", "CONCEPTUAL", "VISUAL_LEARNING", "ACTIVITY_BASED",
    "QUESTION_AND_ANSWER", "EXAM_PREPARATION", "REVISION_FOCUSED"
];

const AI_SECTION_ACTIONS: Array<{ key: string; label: string }> = [
    { key: "SECTION_REGENERATE", label: "Regenerate" },
    { key: "SIMPLIFY", label: "Simplify" },
    { key: "EXPAND", label: "Expand" },
    { key: "MORE_EXAMPLES", label: "Examples" },
    { key: "PRACTICE_QUESTIONS", label: "Practice Qs" },
    { key: "QUIZ", label: "Quiz" },
    { key: "REVISION_NOTES", label: "Revision" },
    { key: "IMPROVE", label: "Improve" },
    { key: "TRANSLATE", label: "Translate" },
    { key: "ACTIVITIES", label: "Activities" }
];

export function TeacherStudioWorkspacePage() {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const [lessons, setLessons] = useState<WorkspaceLessonItem[]>([]);
    const [assignments, setAssignments] = useState<Array<{ subjectId: string; subjectName: string; classId: string; className: string; sectionId: string; sectionName: string }>>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const [active, setActive] = useState<WorkspaceLessonDetail | null>(null);
    const [titleDraft, setTitleDraft] = useState("");
    const [styleDraft, setStyleDraft] = useState("STEP_BY_STEP");
    const [depthDraft, setDepthDraft] = useState<"SIMPLE" | "STANDARD" | "DEEP">("STANDARD");
    const [toneDraft, setToneDraft] = useState("ENCOURAGING");
    const [sectionsDraft, setSectionsDraft] = useState<WorkspaceLessonSection[]>([]);
    const [dirty, setDirty] = useState(false);
    const [saveLabel, setSaveLabel] = useState("Saved");
    const [previewOpen, setPreviewOpen] = useState(false);

    const [createOpen, setCreateOpen] = useState(params.get("create") === "1");
    const [createForm, setCreateForm] = useState({
        subjectId: params.get("subjectId") || "",
        classId: params.get("classId") || "",
        topicId: params.get("topicId") || "",
        title: "",
        teachingStyle: "STEP_BY_STEP",
        sourceResourceIds: (params.get("resourceIds") || "").split(",").filter(Boolean)
    });

    const [selectedPublishSections, setSelectedPublishSections] = useState<string[]>([]);
    const [aiStatus, setAiStatus] = useState<{ configured: boolean; model: string | null; hourlyRemaining: number; hourlyLimit: number } | null>(null);
    const [approvedResources, setApprovedResources] = useState<ApprovedTeacherResource[]>([]);
    const [aiModalOpen, setAiModalOpen] = useState(false);
    const [aiBusy, setAiBusy] = useState(false);
    const [sectionBusyIdx, setSectionBusyIdx] = useState<number | null>(null);
    const [aiForm, setAiForm] = useState({
        chapterTitle: "",
        topicTitle: "",
        learningObjectives: "",
        knowledgeLevel: "",
        durationMinutes: 45,
        explanationDepth: "STANDARD" as "SIMPLE" | "STANDARD" | "DEEP",
        difficulty: "INTERMEDIATE" as "BEGINNER" | "INTERMEDIATE" | "ADVANCED",
        teachingStyle: "STEP_BY_STEP",
        language: "English",
        additionalInstructions: "",
        sourceResourceIds: [] as string[],
        replaceExistingAiSections: false
    });
    const [aiWarnings, setAiWarnings] = useState<string[]>([]);
    const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const aiGenerateInFlightRef = useRef(false);

    const loadList = useCallback(async () => {
        setLoading(true); setError(null);
        try {
            const [list, exp, aiSt] = await Promise.all([
                teacherWorkspaceApi.listLessons(),
                teacherWorkspaceApi.getTeachingResources(),
                teacherWorkspaceApi.getAiStatus().catch(() => null)
            ]);
            const safeItems = Array.isArray(list?.items) ? list.items : [];
            const safeAssignments = Array.isArray(exp?.assignments) ? exp.assignments : [];
            setLessons(safeItems);
            setAssignments(safeAssignments);
            setApprovedResources(Array.isArray(exp?.resources) ? exp.resources : []);
            if (aiSt) setAiStatus({ configured: aiSt.configured, model: aiSt.model, hourlyRemaining: aiSt.hourlyRemaining, hourlyLimit: aiSt.hourlyLimit });
            if (!createForm.subjectId && safeAssignments[0]) {
                setCreateForm((p) => ({
                    ...p,
                    subjectId: p.subjectId || safeAssignments[0].subjectId,
                    classId: p.classId || safeAssignments[0].classId
                }));
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load Teaching Studio.");
        } finally {
            setLoading(false);
        }
    }, [createForm.subjectId]);

    useEffect(() => { void loadList(); }, [loadList]);

    useEffect(() => {
        const handler = (e: BeforeUnloadEvent) => {
            if (dirty) { e.preventDefault(); e.returnValue = ""; }
        };
        window.addEventListener("beforeunload", handler);
        return () => window.removeEventListener("beforeunload", handler);
    }, [dirty]);

    const openLesson = async (id: string) => {
        setError(null);
        try {
            const detail = await teacherWorkspaceApi.getLessonDetail(id);
            setActive(detail);
            setTitleDraft(detail.lesson.title);
            setStyleDraft(detail.lesson.teachingStyle);
            setDepthDraft(detail.lesson.explanationDepth);
            setToneDraft(detail.lesson.teachingTone);
            setSectionsDraft(detail.sections);
            setSelectedPublishSections(detail.publications.filter((p) => p.status === "PUBLISHED").map((p) => p.sectionId));
            setDirty(false);
            setSaveLabel(`Saved rev ${detail.lesson.autosaveRevision}`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to open lesson.");
        }
    };

    const persistDraft = useCallback(async (lessonId: string) => {
        setSaveLabel("Saving...");
        try {
            const res = await teacherWorkspaceApi.autosaveLesson(lessonId, {
                title: titleDraft.trim() || "Untitled Lesson",
                teachingStyle: styleDraft,
                explanationDepth: depthDraft,
                teachingTone: toneDraft,
                sections: sectionsDraft
            });
            setDirty(false);
            setSaveLabel(`Saved rev ${res.autosaveRevision}`);
        } catch (err) {
            setSaveLabel("Save failed");
            setError(err instanceof Error ? err.message : "Autosave failed.");
        }
    }, [titleDraft, styleDraft, depthDraft, toneDraft, sectionsDraft]);

    useEffect(() => {
        if (!active || !dirty) return;
        if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = setTimeout(() => { void persistDraft(active.lesson.id); }, 2000);
        return () => { if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current); };
    }, [active, dirty, persistDraft]);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        try {
            const created = await teacherWorkspaceApi.createLesson({
                subjectId: createForm.subjectId,
                classId: createForm.classId,
                topicId: createForm.topicId || null,
                title: createForm.title.trim(),
                teachingStyle: createForm.teachingStyle,
                sourceResourceIds: createForm.sourceResourceIds
            });
            setCreateOpen(false);
            setCreateForm((p) => ({ ...p, title: "", sourceResourceIds: [] }));
            setNotice("Lesson draft created with selected approved sources.");
            await loadList();
            await openLesson(created.id);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create lesson.");
        }
    };

    const handlePublish = async () => {
        if (!active) return;
        if (selectedPublishSections.length === 0) {
            setError("Select at least one assigned section to publish to.");
            return;
        }
        setError(null);
        try {
            if (dirty) await persistDraft(active.lesson.id);
            const res = await teacherWorkspaceApi.publishToSections(active.lesson.id, selectedPublishSections);
            setNotice(`Published v${res.versionNumber} to ${res.publishedSectionIds.length} authorized section(s)!`);
            await openLesson(active.lesson.id);
            await loadList();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Publishing failed.");
        }
    };

    const updateSection = (idx: number, patch: Partial<WorkspaceLessonSection>) => {
        setSectionsDraft((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
        setDirty(true);
    };

    const handleGeminiGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!active || aiGenerateInFlightRef.current || aiBusy) return;
        aiGenerateInFlightRef.current = true;
        setAiBusy(true);
        setError(null);
        setAiWarnings([]);
        const idempotencyKey =
            typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
                ? `ai-gen-${active.lesson.id}-${crypto.randomUUID()}`
                : `ai-gen-${active.lesson.id}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        try {
            if (dirty) await persistDraft(active.lesson.id);
            const res = await teacherWorkspaceApi.generateLessonWithGemini(active.lesson.id, {
                lessonTitle: titleDraft.trim() || active.lesson.title,
                chapterTitle: aiForm.chapterTitle.trim() || undefined,
                topicTitle: aiForm.topicTitle.trim() || undefined,
                learningObjectives: aiForm.learningObjectives.trim() || undefined,
                knowledgeLevel: aiForm.knowledgeLevel.trim() || undefined,
                durationMinutes: aiForm.durationMinutes,
                explanationDepth: aiForm.explanationDepth,
                teachingStyle: aiForm.teachingStyle,
                difficulty: aiForm.difficulty,
                language: aiForm.language.trim() || "English",
                additionalInstructions: aiForm.additionalInstructions.trim() || undefined,
                sourceResourceIds: aiForm.sourceResourceIds,
                replaceExistingAiSections: aiForm.replaceExistingAiSections
            }, { idempotencyKey });
            setSectionsDraft(res.sections);
            setAiModalOpen(false);
            setDirty(false);
            const warnings: string[] = [];
            if (res.unverifiedGeneral) {
                warnings.push("AI-generated general lesson — NOT verified against official school source materials. Review carefully before publishing.");
            }
            if (res.insufficientSource && res.missingInfoNotes.length > 0) {
                warnings.push(`Source gaps noted: ${res.missingInfoNotes.join(" · ")}`);
            }
            setAiWarnings(warnings);
            setNotice(`Gemini (${res.model}) generated ${res.addedSectionCount} structured section(s) using ${res.usage.totalTokens} tokens. Saved as draft (not auto-published).`);
            void teacherWorkspaceApi.getAiStatus().then((st) => setAiStatus({ configured: st.configured, model: st.model, hourlyRemaining: st.hourlyRemaining, hourlyLimit: st.hourlyLimit })).catch(() => {});
        } catch (err) {
            setError(err instanceof Error ? err.message : "Gemini lesson generation failed. Your existing content was preserved.");
        } finally {
            aiGenerateInFlightRef.current = false;
            setAiBusy(false);
        }
    };

    const handleSectionAiAction = async (idx: number, action: string) => {
        if (!active) return;
        const sec = sectionsDraft[idx];
        if (!sec) return;
        setSectionBusyIdx(idx);
        setError(null);
        try {
            const attachedIds = active.sources.map((s) => s.resourceId);
            const res = await teacherWorkspaceApi.runSectionAiAction(active.lesson.id, {
                action,
                sectionId: sec.id ?? null,
                sectionType: sec.sectionType,
                title: sec.title,
                contentText: sec.contentText,
                teachingStyle: styleDraft,
                language: aiForm.language || "English",
                sourceResourceIds: attachedIds
            });
            updateSection(idx, {
                title: res.section.title,
                contentText: res.section.contentText,
                origin: res.section.origin,
                sourceLocator: res.section.sourceLocator ?? sec.sourceLocator
            });
            setNotice(`Section updated via Gemini (${action.replaceAll("_", " ")}) — ${res.usage.totalTokens} tokens. Review and save/publish when ready.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Section AI update failed. Original section preserved.");
        } finally {
            setSectionBusyIdx(null);
        }
    };

    const uniqueCourses = Array.from(new Map(assignments.map((a) => [`${a.classId}:${a.subjectId}`, a])).values());

    if (loading) return <div className="card"><LoadingSkeleton rows={6} height={26} /></div>;

    return (
        <div className="stack-lg">
            <section className="card row-wrap" style={{ justifyContent: "space-between", gap: "12px" }}>
                <div>
                    <h1 className="page-title" style={{ margin: 0 }}>Teaching Studio Workspace</h1>
                    <p className="text-muted" style={{ margin: "2px 0 0", fontSize: "0.86rem" }}>
                        Author personalized lessons grounded in Course Admin–approved sources, customize teaching style, and publish strictly to your assigned sections.
                    </p>
                </div>
                <div className="row-wrap" style={{ gap: "8px" }}>
                    {aiStatus ? (
                        <span className="badge badge-navy" title="Gemini AI status (backend configured)">
                            <Sparkles size={12} /> {aiStatus.configured ? `Gemini: ${aiStatus.model}` : "Gemini Not Configured"} ({aiStatus.hourlyRemaining}/{aiStatus.hourlyLimit} left)
                        </span>
                    ) : null}
                    {active ? <span className="text-muted" style={{ fontSize: "0.82rem" }}>{saveLabel}</span> : null}
                    {active ? (
                        <button type="button" className="btn btn-accent" onClick={() => setAiModalOpen(true)}>
                            <Sparkles size={15} /> Generate with AI
                        </button>
                    ) : null}
                    <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}><Plus size={15} /> New Lesson</button>
                </div>
            </section>

            {notice ? <div className="card" style={{ borderLeft: "4px solid var(--status-success-text)", padding: "12px 16px" }} role="status">{notice}</div> : null}
            {error ? <ErrorBanner message={error} /> : null}

            <div style={{ display: "grid", gridTemplateColumns: "minmax(260px, 310px) minmax(0, 1fr)", gap: "16px", alignItems: "start" }}>
                <aside className="card stack-sm" aria-label="My Lessons">
                    <strong>My Lessons ({lessons.length})</strong>
                    {lessons.length === 0 ? (
                        <div className="text-muted" style={{ fontSize: "0.82rem" }}>Create your first lesson to begin teaching.</div>
                    ) : (
                        lessons.map((l) => (
                            <button
                                key={l.id}
                                type="button"
                                onClick={() => void openLesson(l.id)}
                                style={{
                                    textAlign: "left", padding: "10px", borderRadius: "var(--radius-sm)", cursor: "pointer",
                                    border: active?.lesson.id === l.id ? "2px solid var(--brand-coral)" : "1px solid var(--border-subtle)",
                                    background: active?.lesson.id === l.id ? "var(--brand-cream)" : "var(--surface-card)"
                                }}
                            >
                                <div className="row-wrap" style={{ justifyContent: "space-between", gap: "4px" }}>
                                    <strong style={{ fontSize: "0.86rem", color: "var(--brand-navy)" }}>{l.title}</strong>
                                    {l.needsSourceReview ? <AlertTriangle size={14} style={{ color: "var(--status-warning-text)" }} /> : null}
                                </div>
                                <div className="text-muted" style={{ fontSize: "0.76rem", marginTop: "3px" }}>
                                    {l.className} · {l.subjectName} · {l.isPublished ? `Published (${l.publishedSections || "All"})` : "Draft"}
                                </div>
                            </button>
                        ))
                    )}
                </aside>

                <section>
                    {!active ? (
                        <div className="card"><EmptyState title="Select a lesson or create a new one" description="Pick a draft from the left or start from Teaching Resources → Prepare Lesson." /></div>
                    ) : (
                        <div className="stack-md">
                            {active.sources.some((s) => s.needsReview) ? (
                                <div className="card row-wrap" style={{ borderLeft: "4px solid var(--status-warning-text)", justifyContent: "space-between" }}>
                                    <span className="row-wrap" style={{ gap: "8px", fontSize: "0.86rem" }}>
                                        <AlertTriangle size={16} style={{ color: "var(--status-warning-text)" }} />
                                        Course Admin updated a source resource referenced by this lesson. Review your sections before republishing.
                                    </span>
                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => void teacherWorkspaceApi.acknowledgeSourceUpdate(active.lesson.id).then(() => openLesson(active.lesson.id))}>Mark Reviewed</button>
                                </div>
                            ) : null}

                            <div className="card stack-md">
                                <div className="grid-2">
                                    <label className="field">
                                        <span className="field-label">Lesson Title</span>
                                        <input className="input" value={titleDraft} onChange={(e) => { setTitleDraft(e.target.value); setDirty(true); }} />
                                    </label>
                                    <div className="grid-2">
                                        <label className="field">
                                            <span className="field-label">Teaching Style</span>
                                            <select className="input" value={styleDraft} onChange={(e) => { setStyleDraft(e.target.value); setDirty(true); }}>
                                                {STYLES.map((s) => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}
                                            </select>
                                        </label>
                                        <label className="field">
                                            <span className="field-label">Depth</span>
                                            <select className="input" value={depthDraft} onChange={(e) => { setDepthDraft(e.target.value as "SIMPLE" | "STANDARD" | "DEEP"); setDirty(true); }}>
                                                <option value="SIMPLE">Simple</option>
                                                <option value="STANDARD">Standard</option>
                                                <option value="DEEP">Deep</option>
                                            </select>
                                        </label>
                                    </div>
                                </div>

                                <div className="row-wrap" style={{ gap: "8px", fontSize: "0.8rem" }}>
                                    <strong>Attached Approved Sources:</strong>
                                    {active.sources.length === 0 ? <span className="text-muted">None attached yet</span> : active.sources.map((s) => (
                                        <StatusBadge key={s.id} status={s.needsReview ? "REVIEW_REQUIRED" : `${s.resourceTitle} (v${s.currentVersion})`} />
                                    ))}
                                </div>
                            </div>

                            {aiWarnings.map((w, wi) => (
                                <div key={wi} className="card" style={{ borderLeft: "4px solid var(--status-warning-text)", padding: "10px 14px", fontSize: "0.84rem" }} role="status">
                                    {w}
                                </div>
                            ))}

                            <div className="stack-sm">
                                {sectionsDraft.map((sec, idx) => (
                                    <div key={idx} className="card stack-xs">
                                        <div className="row-wrap" style={{ justifyContent: "space-between", gap: "8px" }}>
                                            <div className="row-wrap" style={{ gap: "8px", flex: 1 }}>
                                                <select className="input" style={{ width: "auto", fontSize: "0.8rem" }} value={sec.sectionType} onChange={(e) => updateSection(idx, { sectionType: e.target.value })}>
                                                    {SECTION_TYPES.map((t) => <option key={t} value={t}>{t.replaceAll("_", " ")}</option>)}
                                                </select>
                                                <input className="input" style={{ flex: 1, fontWeight: 600 }} value={sec.title} onChange={(e) => updateSection(idx, { title: e.target.value })} />
                                            </div>
                                            <div className="row-wrap" style={{ gap: "6px" }}>
                                                <span style={{ fontSize: "0.7rem", fontWeight: 700, padding: "2px 6px", borderRadius: "4px", background: sec.origin === "SOURCE_DERIVED" ? "var(--status-success-bg)" : sec.origin === "AI_GENERATED" ? "rgba(255,107,91,0.16)" : "var(--brand-cream)" }}>{sec.origin}</span>
                                                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setSectionsDraft((p) => p.filter((_, i) => i !== idx)); setDirty(true); }}><Trash2 size={14} /></button>
                                            </div>
                                        </div>
                                        <textarea className="input" rows={4} value={sec.contentText} onChange={(e) => updateSection(idx, { contentText: e.target.value })} placeholder="Write your teaching explanation, examples, activities, or use Gemini AI actions below..." />
                                        <div className="row-wrap" style={{ gap: "4px", paddingTop: "4px" }}>
                                            <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginRight: "4px" }}>
                                                {sectionBusyIdx === idx ? "Gemini updating..." : "AI:"}
                                            </span>
                                            {AI_SECTION_ACTIONS.map((a) => (
                                                <button
                                                    key={a.key}
                                                    type="button"
                                                    className="btn btn-ghost btn-sm"
                                                    style={{ fontSize: "0.72rem", padding: "2px 7px" }}
                                                    disabled={sectionBusyIdx !== null}
                                                    onClick={() => void handleSectionAiAction(idx, a.key)}
                                                >
                                                    {a.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                                <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    style={{ width: "fit-content" }}
                                    onClick={() => { setSectionsDraft((p) => [...p, { sectionType: "EXPLANATION", title: "New Section", contentText: "", origin: "TEACHER_AUTHORED" }]); setDirty(true); }}
                                >
                                    <Plus size={14} /> Add Lesson Section
                                </button>
                            </div>

                            <div className="card stack-sm">
                                <strong>Publish to Authorized Sections ({active.lesson.className} — {active.lesson.subjectName})</strong>
                                <div className="row-wrap" style={{ gap: "8px" }}>
                                    {active.eligibleSections.map((sec) => (
                                        <label key={sec.sectionId} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "6px 10px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)", cursor: "pointer", background: selectedPublishSections.includes(sec.sectionId) ? "var(--brand-cream)" : "var(--surface-card)" }}>
                                            <input type="checkbox" checked={selectedPublishSections.includes(sec.sectionId)} onChange={() => setSelectedPublishSections((p) => p.includes(sec.sectionId) ? p.filter((x) => x !== sec.sectionId) : [...p, sec.sectionId])} />
                                            Section {sec.sectionName}
                                        </label>
                                    ))}
                                </div>
                                <div className="row-wrap" style={{ gap: "8px" }}>
                                    <button type="button" className="btn btn-secondary" onClick={() => void persistDraft(active.lesson.id)}><Save size={14} /> Save Draft</button>
                                    <button type="button" className="btn btn-secondary" onClick={() => setPreviewOpen(true)}><Eye size={14} /> Preview</button>
                                    <button type="button" className="btn btn-secondary" onClick={() => void teacherWorkspaceApi.exportLesson(active.lesson.id, "pdf").then(() => setNotice("Exported lesson PDF.")).catch((e) => setError(e instanceof Error ? e.message : "PDF export failed."))}><Download size={14} /> Export PDF</button>
                                    <button type="button" className="btn btn-secondary" onClick={() => void teacherWorkspaceApi.exportLesson(active.lesson.id, "pptx").then(() => setNotice("Exported lesson PPTX.")).catch((e) => setError(e instanceof Error ? e.message : "PPTX export failed."))}><Download size={14} /> Export PPTX</button>
                                    <button type="button" className="btn btn-accent" onClick={() => navigate(`/teacher/classroom/start?lessonId=${active.lesson.id}`)}><Radio size={14} /> Present Live</button>
                                    <button type="button" className="btn btn-primary" onClick={() => void handlePublish()}><Send size={14} /> Publish to Selected Sections</button>
                                </div>
                            </div>
                        </div>
                    )}
                </section>
            </div>

            <ModalDialog open={createOpen} title="Create Personalized Lesson" onClose={() => setCreateOpen(false)}>
                <form onSubmit={(e) => void handleCreate(e)} className="stack-md">
                    <label className="field">
                        <span className="field-label">Assigned Class & Subject</span>
                        <select
                            className="input"
                            required
                            value={`${createForm.classId}:${createForm.subjectId}`}
                            onChange={(e) => { const [cid, sid] = e.target.value.split(":"); setCreateForm((p) => ({ ...p, classId: cid, subjectId: sid })); }}
                        >
                            {uniqueCourses.map((c) => <option key={`${c.classId}:${c.subjectId}`} value={`${c.classId}:${c.subjectId}`}>{c.className} — {c.subjectName}</option>)}
                        </select>
                    </label>
                    <label className="field">
                        <span className="field-label">Lesson Title</span>
                        <input className="input" required value={createForm.title} onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })} placeholder="e.g. Linear Equations — Visual Walkthrough" />
                    </label>
                    <label className="field">
                        <span className="field-label">Teaching Style</span>
                        <select className="input" value={createForm.teachingStyle} onChange={(e) => setCreateForm({ ...createForm, teachingStyle: e.target.value })}>
                            {STYLES.map((s) => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}
                        </select>
                    </label>
                    {createForm.sourceResourceIds.length > 0 ? (
                        <div className="text-muted" style={{ fontSize: "0.82rem" }}>
                            Preloaded with {createForm.sourceResourceIds.length} approved source resource(s) from Teaching Resources.
                        </div>
                    ) : null}
                    <div className="row-wrap" style={{ justifyContent: "flex-end", gap: "8px" }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
                        <button type="submit" className="btn btn-primary">Create Lesson Draft</button>
                    </div>
                </form>
            </ModalDialog>

            <ModalDialog open={aiModalOpen} title="Generate Structured Lesson with Google Gemini AI" onClose={() => setAiModalOpen(false)} maxWidth="680px">
                <form onSubmit={(e) => void handleGeminiGenerate(e)} className="stack-md">
                    {!aiStatus?.configured ? (
                        <div className="card" style={{ borderLeft: "4px solid var(--status-warning-text)", fontSize: "0.84rem" }}>
                            Gemini API key or model is not configured on the backend. Set <code>GEMINI_API_KEY</code> and <code>GEMINI_MODEL</code> in <code>backend/.env</code>.
                        </div>
                    ) : null}
                    <div className="grid-2">
                        <label className="field">
                            <span className="field-label">Chapter (optional)</span>
                            <input className="input" value={aiForm.chapterTitle} onChange={(e) => setAiForm({ ...aiForm, chapterTitle: e.target.value })} placeholder="e.g. Chapter 3: Linear Equations" />
                        </label>
                        <label className="field">
                            <span className="field-label">Topic (optional)</span>
                            <input className="input" value={aiForm.topicTitle} onChange={(e) => setAiForm({ ...aiForm, topicTitle: e.target.value })} placeholder="e.g. Solving One-Variable Equations" />
                        </label>
                    </div>
                    <div className="grid-3">
                        <label className="field">
                            <span className="field-label">Teaching Style</span>
                            <select className="input" value={aiForm.teachingStyle} onChange={(e) => setAiForm({ ...aiForm, teachingStyle: e.target.value })}>
                                {STYLES.map((s) => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}
                            </select>
                        </label>
                        <label className="field">
                            <span className="field-label">Difficulty</span>
                            <select className="input" value={aiForm.difficulty} onChange={(e) => setAiForm({ ...aiForm, difficulty: e.target.value as "BEGINNER" | "INTERMEDIATE" | "ADVANCED" })}>
                                <option value="BEGINNER">Beginner</option>
                                <option value="INTERMEDIATE">Intermediate</option>
                                <option value="ADVANCED">Advanced</option>
                            </select>
                        </label>
                        <label className="field">
                            <span className="field-label">Depth</span>
                            <select className="input" value={aiForm.explanationDepth} onChange={(e) => setAiForm({ ...aiForm, explanationDepth: e.target.value as "SIMPLE" | "STANDARD" | "DEEP" })}>
                                <option value="SIMPLE">Simple</option>
                                <option value="STANDARD">Standard</option>
                                <option value="DEEP">Deep</option>
                            </select>
                        </label>
                    </div>
                    <div className="grid-3">
                        <label className="field">
                            <span className="field-label">Language</span>
                            <input className="input" value={aiForm.language} onChange={(e) => setAiForm({ ...aiForm, language: e.target.value })} placeholder="English" />
                        </label>
                        <label className="field">
                            <span className="field-label">Duration (min)</span>
                            <input type="number" min={5} max={300} className="input" value={aiForm.durationMinutes} onChange={(e) => setAiForm({ ...aiForm, durationMinutes: Number(e.target.value) || 45 })} />
                        </label>
                        <label className="field">
                            <span className="field-label">Knowledge Level</span>
                            <input className="input" value={aiForm.knowledgeLevel} onChange={(e) => setAiForm({ ...aiForm, knowledgeLevel: e.target.value })} placeholder="Grade appropriate" />
                        </label>
                    </div>
                    <label className="field">
                        <span className="field-label">Learning Objectives (optional)</span>
                        <textarea className="input" rows={2} value={aiForm.learningObjectives} onChange={(e) => setAiForm({ ...aiForm, learningObjectives: e.target.value })} placeholder="What should students be able to do after this lesson?" />
                    </label>
                    <label className="field">
                        <span className="field-label">Ground in Approved Teaching Resources (optional)</span>
                        <div className="stack-xs" style={{ maxHeight: "120px", overflowY: "auto", padding: "8px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)" }}>
                            {approvedResources.filter((r) => !active || r.subjectId === active.lesson.subjectId).length === 0 ? (
                                <span className="text-muted" style={{ fontSize: "0.8rem" }}>No approved resources for this subject — lesson will be marked AI-generated (unverified general).</span>
                            ) : approvedResources.filter((r) => !active || r.subjectId === active.lesson.subjectId).map((r) => (
                                <label key={r.id} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.82rem", cursor: "pointer" }}>
                                    <input
                                        type="checkbox"
                                        checked={aiForm.sourceResourceIds.includes(r.id)}
                                        onChange={() => setAiForm((p) => ({
                                            ...p,
                                            sourceResourceIds: p.sourceResourceIds.includes(r.id)
                                                ? p.sourceResourceIds.filter((x) => x !== r.id)
                                                : [...p.sourceResourceIds, r.id]
                                        }))}
                                    />
                                    {r.title} (v{r.currentVersion}, {r.sourceMethod})
                                </label>
                            ))}
                        </div>
                    </label>
                    <label className="field">
                        <span className="field-label">Additional Instructions</span>
                        <textarea className="input" rows={2} value={aiForm.additionalInstructions} onChange={(e) => setAiForm({ ...aiForm, additionalInstructions: e.target.value })} placeholder="Include everyday examples, quick quiz, and homework..." />
                    </label>
                    <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.84rem" }}>
                        <input type="checkbox" checked={aiForm.replaceExistingAiSections} onChange={(e) => setAiForm({ ...aiForm, replaceExistingAiSections: e.target.checked })} />
                        Replace prior AI/source sections (always preserves teacher-authored sections)
                    </label>
                    <div className="row-wrap" style={{ justifyContent: "flex-end", gap: "8px" }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setAiModalOpen(false)}>Cancel</button>
                        <button type="submit" className="btn btn-accent" disabled={aiBusy}>
                            <Sparkles size={14} /> {aiBusy ? "Generating with Gemini..." : "Generate Lesson Draft"}
                        </button>
                    </div>
                </form>
            </ModalDialog>

            <ModalDialog open={previewOpen} title={`Student Preview: ${titleDraft}`} onClose={() => setPreviewOpen(false)} maxWidth="780px">
                <div className="stack-md">
                    {sectionsDraft.map((s, i) => (
                        <div key={i} style={{ padding: "12px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)" }}>
                            <div style={{ fontSize: "0.74rem", color: "var(--brand-coral-text)", fontWeight: 700 }}>{s.sectionType.replaceAll("_", " ")}</div>
                            <h3 style={{ margin: "2px 0 6px" }}>{s.title}</h3>
                            <pre style={{ margin: 0, whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: "0.9rem" }}>{s.contentText || "(Empty section)"}</pre>
                        </div>
                    ))}
                </div>
            </ModalDialog>
        </div>
    );
}
