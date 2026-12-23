import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Eye, Grid2x2, List, Save, Search, Sparkles } from "lucide-react";
import { EmptyState, ErrorBanner, LoadingSkeleton, ModalDialog, StatusBadge } from "../../../shared/components/StateViews";
import {
    teacherWorkspaceApi,
    type ApprovedTeacherResource,
    type ResourcePreviewPayload
} from "../api/teacher-workspace.api";

export function TeachingResourcesExplorerPage() {
    const navigate = useNavigate();
    const [params] = useSearchParams();

    const [subjectId, setSubjectId] = useState(params.get("subjectId") || "");
    const [classId, setClassId] = useState(params.get("classId") || "");
    const [selectedChapterId, setSelectedChapterId] = useState("");
    const [selectedTopicId, setSelectedTopicId] = useState("");
    const [sourceMethod, setSourceMethod] = useState("ALL");
    const [search, setSearch] = useState("");
    const [sort, setSort] = useState("updated");
    const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

    const [assignments, setAssignments] = useState<Array<{ subjectId: string; subjectName: string; subjectCode: string; sectionId: string; sectionName: string; classId: string; className: string; academicYearName: string }>>([]);
    const [curriculumTree, setCurriculumTree] = useState<Array<{ id: string; subjectId: string; classId: string; title: string; topics: Array<{ id: string; title: string; estimatedMinutes: number; objectives: Array<{ id: string; code: string | null; objectiveText: string }> }> }>>([]);
    const [resources, setResources] = useState<ApprovedTeacherResource[]>([]);
    const [pendingApprovalCount, setPendingApprovalCount] = useState(0);
    const [selectedResourceIds, setSelectedResourceIds] = useState<string[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const [preview, setPreview] = useState<ResourcePreviewPayload | null>(null);
    const [previewTab, setPreviewTab] = useState<"content" | "original" | "details">("content");
    const [noteDraft, setNoteDraft] = useState("");
    const [savingNote, setSavingNote] = useState(false);

    const load = useCallback(async () => {
        setLoading(true); setError(null);
        try {
            const res = await teacherWorkspaceApi.getTeachingResources({
                subjectId: subjectId || undefined,
                classId: classId || undefined,
                chapterId: selectedChapterId || undefined,
                topicId: selectedTopicId || undefined,
                sourceMethod,
                search: search.trim() || undefined,
                sort
            });
            setAssignments(Array.isArray(res?.assignments) ? res.assignments : []);
            setCurriculumTree(Array.isArray(res?.curriculumTree) ? res.curriculumTree : []);
            setPendingApprovalCount(Number(res?.pendingApprovalCount ?? 0));
            setResources(Array.isArray(res?.resources) ? res.resources : []);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load approved teaching resources.");
        } finally {
            setLoading(false);
        }
    }, [subjectId, classId, selectedChapterId, selectedTopicId, sourceMethod, search, sort]);

    useEffect(() => { void load(); }, [load]);

    const subjects = Array.from(new Map(assignments.map((a) => [a.subjectId, { id: a.subjectId, name: a.subjectName, code: a.subjectCode }])).values());
    const classesForSubject = Array.from(new Map(assignments.filter((a) => !subjectId || a.subjectId === subjectId).map((a) => [a.classId, { id: a.classId, name: a.className }])).values());

    const openPreview = async (id: string) => {
        setError(null);
        try {
            const payload = await teacherWorkspaceApi.getResourcePreview(id);
            setPreview(payload);
            setNoteDraft(payload.resource.privateNote || "");
            setPreviewTab("content");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load resource preview.");
        }
    };

    const handleSaveNote = async () => {
        if (!preview) return;
        setSavingNote(true);
        try {
            await teacherWorkspaceApi.saveResourceNote(preview.resource.id, noteDraft);
            setNotice("Private teacher note saved (official Course Admin source unchanged).");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to save private note.");
        } finally {
            setSavingNote(false);
        }
    };

    const toggleSelect = (id: string) => {
        setSelectedResourceIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
    };

    const handlePrepareLesson = (forcedIds?: string[]) => {
        const ids = forcedIds ?? selectedResourceIds;
        const firstRes = resources.find((r) => ids.includes(r.id));
        const targetSubject = firstRes?.subjectId || subjectId;
        const targetClass = firstRes?.classId || classId;
        const targetTopic = firstRes?.topicId || selectedTopicId || "";
        const qs = new URLSearchParams();
        if (targetSubject) qs.set("subjectId", targetSubject);
        if (targetClass) qs.set("classId", targetClass);
        if (targetTopic) qs.set("topicId", targetTopic);
        if (ids.length > 0) qs.set("resourceIds", ids.join(","));
        qs.set("create", "1");
        navigate(`/teacher/studio-workspace?${qs.toString()}`);
    };

    return (
        <div className="stack-lg">
            <section className="card row-wrap" style={{ justifyContent: "space-between", gap: "12px" }}>
                <div>
                    <h1 className="page-title" style={{ margin: 0 }}>Approved Teaching Resources</h1>
                    <p className="text-muted" style={{ margin: "2px 0 0", fontSize: "0.86rem" }}>
                        Official Course Admin–approved curriculum sources automatically scoped to your assigned classes and subjects.
                    </p>
                </div>
                <button
                    type="button"
                    className="btn btn-primary"
                    disabled={selectedResourceIds.length === 0 && !subjectId}
                    onClick={() => handlePrepareLesson()}
                >
                    <Sparkles size={15} /> Prepare Lesson {selectedResourceIds.length > 0 ? `(${selectedResourceIds.length} selected)` : ""}
                </button>
            </section>

            {notice ? <div className="card" style={{ borderLeft: "4px solid var(--status-success-text)", padding: "12px 16px" }} role="status">{notice}</div> : null}
            {pendingApprovalCount > 0 ? (
                <div className="card" style={{ borderLeft: "4px solid var(--status-warning-text)", padding: "10px 16px", fontSize: "0.86rem" }} role="status">
                    <strong>{pendingApprovalCount}</strong> curriculum resource(s) uploaded for your assigned subject(s) are currently awaiting Course Admin approval &amp; publication in <strong>Content Library</strong>.
                </div>
            ) : null}
            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

            <div className="card row-wrap" style={{ gap: "10px" }}>
                <select className="input" style={{ width: "auto" }} value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setSelectedChapterId(""); setSelectedTopicId(""); }}>
                    <option value="">All Assigned Subjects</option>
                    {subjects.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                </select>
                <select className="input" style={{ width: "auto" }} value={classId} onChange={(e) => { setClassId(e.target.value); setSelectedChapterId(""); setSelectedTopicId(""); }}>
                    <option value="">All Assigned Classes</option>
                    {classesForSubject.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <div style={{ position: "relative", minWidth: "200px", flex: 1 }}>
                    <Search size={15} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                    <input className="input" style={{ paddingLeft: "32px" }} placeholder="Search approved resources..." value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <select className="input" style={{ width: "auto" }} value={sourceMethod} onChange={(e) => setSourceMethod(e.target.value)}>
                    <option value="ALL">All Formats</option>
                    {["PDF", "DOCUMENT", "POWERPOINT", "EXCEL", "VIDEO", "IMAGE", "MANUAL", "WEBSITE_URL"].map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
                <select className="input" style={{ width: "auto" }} value={sort} onChange={(e) => setSort(e.target.value)}>
                    <option value="updated">Recently Updated</option>
                    <option value="newest">Newest</option>
                    <option value="title">Title A–Z</option>
                </select>
                <div className="row-wrap" style={{ gap: "4px" }}>
                    <button type="button" className={`btn btn-sm ${viewMode === "grid" ? "btn-primary" : "btn-secondary"}`} onClick={() => setViewMode("grid")} aria-label="Grid view"><Grid2x2 size={14} /></button>
                    <button type="button" className={`btn btn-sm ${viewMode === "list" ? "btn-primary" : "btn-secondary"}`} onClick={() => setViewMode("list")} aria-label="List view"><List size={14} /></button>
                </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "minmax(220px, 270px) minmax(0, 1fr)", gap: "16px", alignItems: "start" }}>
                <aside className="card stack-sm" aria-label="Curriculum Explorer">
                    <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                        <strong style={{ fontSize: "0.9rem" }}>Curriculum Tree</strong>
                        {(selectedChapterId || selectedTopicId) ? (
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setSelectedChapterId(""); setSelectedTopicId(""); }}>Clear</button>
                        ) : null}
                    </div>
                    {curriculumTree.length === 0 ? (
                        <div className="text-muted" style={{ fontSize: "0.82rem" }}>No chapters published for this subject yet.</div>
                    ) : (
                        curriculumTree.map((ch) => (
                            <div key={ch.id} className="stack-xs">
                                <button
                                    type="button"
                                    onClick={() => { setSelectedChapterId(ch.id); setSelectedTopicId(""); }}
                                    style={{
                                        border: "none", background: selectedChapterId === ch.id && !selectedTopicId ? "var(--brand-cream)" : "transparent",
                                        padding: "6px 8px", borderRadius: "var(--radius-sm)", textAlign: "left", cursor: "pointer",
                                        fontWeight: 600, fontSize: "0.84rem", color: "var(--brand-navy)"
                                    }}
                                >
                                    {ch.title}
                                </button>
                                <div style={{ paddingLeft: "12px", display: "grid", gap: "2px" }}>
                                    {ch.topics.map((tp) => (
                                        <button
                                            key={tp.id}
                                            type="button"
                                            onClick={() => { setSelectedChapterId(ch.id); setSelectedTopicId(tp.id); }}
                                            style={{
                                                border: "none", background: selectedTopicId === tp.id ? "var(--brand-coral)" : "transparent",
                                                color: selectedTopicId === tp.id ? "#fff" : "var(--text-secondary)",
                                                padding: "4px 8px", borderRadius: "var(--radius-sm)", textAlign: "left", cursor: "pointer", fontSize: "0.8rem"
                                            }}
                                        >
                                            {tp.title}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))
                    )}
                </aside>

                <section>
                    {loading ? (
                        <div className="card"><LoadingSkeleton rows={6} height={28} /></div>
                    ) : resources.length === 0 ? (
                        <div className="card"><EmptyState title="No approved curriculum resources match" description="Try clearing filters, or ask your Course Admin to approve and publish resources for this subject." /></div>
                    ) : viewMode === "grid" ? (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))", gap: "14px" }}>
                            {resources.map((r) => (
                                <article key={r.id} className="card stack-sm" style={{ border: selectedResourceIds.includes(r.id) ? "2px solid var(--brand-coral)" : undefined }}>
                                    <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                                        <label className="row-wrap" style={{ gap: "6px", fontSize: "0.75rem", fontWeight: 700, color: "var(--brand-coral-text)", cursor: "pointer" }}>
                                            <input type="checkbox" checked={selectedResourceIds.includes(r.id)} onChange={() => toggleSelect(r.id)} />
                                            {r.sourceMethod} · v{r.currentVersion}
                                        </label>
                                        <StatusBadge status={r.approvalStatus} />
                                    </div>
                                    <strong style={{ fontSize: "0.96rem" }}>{r.title}</strong>
                                    <div className="text-muted" style={{ fontSize: "0.8rem" }}>
                                        {r.subjectName}{r.topicTitle ? ` · ${r.topicTitle}` : ""} · {r.chunkCount} extracted chunk(s)
                                    </div>
                                    {r.privateNote ? <div style={{ fontSize: "0.78rem", padding: "6px 8px", background: "var(--brand-cream)", borderRadius: "var(--radius-sm)" }}>Note: {r.privateNote.slice(0, 80)}</div> : null}
                                    <div className="row-wrap" style={{ gap: "6px", marginTop: "auto" }}>
                                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void openPreview(r.id)}><Eye size={13} /> Preview</button>
                                        <button type="button" className="btn btn-primary btn-sm" onClick={() => handlePrepareLesson([r.id])}><Sparkles size={13} /> Prepare Lesson</button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    ) : (
                        <div className="card">
                            <div className="table-wrap">
                                <table className="data-table">
                                    <thead><tr><th>Select</th><th>Title</th><th>Format</th><th>Chapter / Topic</th><th>Ver.</th><th>Status</th><th>Actions</th></tr></thead>
                                    <tbody>
                                        {resources.map((r) => (
                                            <tr key={r.id}>
                                                <td><input type="checkbox" checked={selectedResourceIds.includes(r.id)} onChange={() => toggleSelect(r.id)} /></td>
                                                <td><strong>{r.title}</strong><div className="text-muted" style={{ fontSize: "0.76rem" }}>{r.subjectName}</div></td>
                                                <td>{r.sourceMethod}</td>
                                                <td>{r.chapterTitle || "—"}{r.topicTitle ? ` / ${r.topicTitle}` : ""}</td>
                                                <td>v{r.currentVersion}</td>
                                                <td><StatusBadge status={r.approvalStatus} /></td>
                                                <td>
                                                    <div className="row-wrap" style={{ gap: "6px" }}>
                                                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void openPreview(r.id)}>Preview</button>
                                                        <button type="button" className="btn btn-primary btn-sm" onClick={() => handlePrepareLesson([r.id])}>Prepare Lesson</button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </section>
            </div>

            <ModalDialog open={Boolean(preview)} title={preview ? preview.resource.title : "Preview"} onClose={() => setPreview(null)} maxWidth="920px">
                {preview ? (
                    <div className="stack-md">
                        <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                            <div className="row-wrap" style={{ gap: "6px" }}>
                                <button type="button" className={`btn btn-sm ${previewTab === "content" ? "btn-primary" : "btn-secondary"}`} onClick={() => setPreviewTab("content")}>Full Extracted Content ({preview.chunks.length})</button>
                                {preview.resource.downloadUrl ? (
                                    <button type="button" className={`btn btn-sm ${previewTab === "original" ? "btn-primary" : "btn-secondary"}`} onClick={() => setPreviewTab("original")}>Original File Viewer</button>
                                ) : null}
                                <button type="button" className={`btn btn-sm ${previewTab === "details" ? "btn-primary" : "btn-secondary"}`} onClick={() => setPreviewTab("details")}>Details & Private Note</button>
                            </div>
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => { setPreview(null); handlePrepareLesson([preview.resource.id]); }}>
                                <Sparkles size={13} /> Prepare Lesson With This Source
                            </button>
                        </div>

                        {previewTab === "content" ? (
                            <div className="stack-sm" style={{ maxHeight: "420px", overflowY: "auto" }}>
                                {preview.chunks.length === 0 ? (
                                    <EmptyState title="No extracted text available" description={`Processing status: ${preview.resource.processingStatus}. Use Original File Viewer if available.`} />
                                ) : (
                                    preview.chunks.map((ch) => (
                                        <div key={ch.id} style={{ padding: "12px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)" }}>
                                            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--brand-coral-text)" }}>{ch.sourceLocator}{ch.heading ? ` — ${ch.heading}` : ""}</div>
                                            {ch.structuredJson?.headers && ch.structuredJson?.rows ? (
                                                <div className="table-wrap" style={{ marginTop: "8px" }}>
                                                    <table className="data-table">
                                                        <thead><tr>{ch.structuredJson.headers.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
                                                        <tbody>{ch.structuredJson.rows.slice(0, 25).map((row, ri) => <tr key={ri}>{row.map((cell, ci) => <td key={ci}>{cell}</td>)}</tr>)}</tbody>
                                                    </table>
                                                </div>
                                            ) : (
                                                <pre style={{ margin: "6px 0 0", whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: "0.86rem" }}>{ch.contentText}</pre>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
                        ) : previewTab === "original" && preview.resource.downloadUrl ? (
                            <div style={{ minHeight: "380px" }}>
                                {preview.resource.sourceMethod === "PDF" ? (
                                    <iframe title={preview.resource.title} src={preview.resource.downloadUrl} style={{ width: "100%", height: "440px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)" }} />
                                ) : preview.resource.sourceMethod === "VIDEO" ? (
                                    <video controls src={preview.resource.downloadUrl} style={{ width: "100%", maxHeight: "420px", borderRadius: "var(--radius-sm)" }} />
                                ) : preview.resource.sourceMethod === "IMAGE" ? (
                                    <img src={preview.resource.downloadUrl} alt={preview.resource.title} style={{ maxWidth: "100%", maxHeight: "440px", objectFit: "contain", borderRadius: "var(--radius-sm)" }} />
                                ) : (
                                    <div className="card stack-sm">
                                        <p className="text-muted">Download or open original file securely via signed URL:</p>
                                        <a href={preview.resource.downloadUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm" style={{ width: "fit-content" }}>Open {preview.resource.originalFilename || "File"}</a>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="stack-md">
                                <div className="grid-2" style={{ fontSize: "0.86rem" }}>
                                    <div><strong>Original File:</strong> {preview.resource.originalFilename || preview.resource.sourceUrl || "Manual"}</div>
                                    <div><strong>Uploaded By:</strong> {preview.resource.uploadedByName}</div>
                                    <div><strong>Version:</strong> v{preview.resource.currentVersion}</div>
                                    <div><strong>Status:</strong> {preview.resource.approvalStatus}</div>
                                </div>
                                <div className="stack-xs">
                                    <label className="field">
                                        <span className="field-label">Private Teacher Note (visible only to you)</span>
                                        <textarea className="input" rows={4} value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} placeholder="Add your personal teaching reminders, examples, or pacing notes..." />
                                    </label>
                                    <button type="button" className="btn btn-secondary btn-sm" style={{ width: "fit-content" }} disabled={savingNote} onClick={() => void handleSaveNote()}>
                                        <Save size={13} /> {savingNote ? "Saving..." : "Save Private Note"}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                ) : null}
            </ModalDialog>
        </div>
    );
}
