import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Eye, Grid2x2, List, Search, Send } from "lucide-react";
import { EmptyState, ErrorBanner, LoadingSkeleton, ModalDialog, StatusBadge } from "../../../shared/components/StateViews";
import { courseAdminApi, type CourseItem } from "../api/course-admin.api";
import { courseAdminPlatformApi, type SourceResourceItem } from "../api/course-admin-platform.api";

export function ContentLibraryPage() {
    const [items, setItems] = useState<SourceResourceItem[]>([]);
    const [courses, setCourses] = useState<CourseItem[]>([]);
    const [viewMode, setViewMode] = useState<"grid" | "list">("list");
    const [search, setSearch] = useState("");
    const [subjectFilter, setSubjectFilter] = useState("");
    const [methodFilter, setMethodFilter] = useState("ALL");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [preview, setPreview] = useState<SourceResourceItem | null>(null);

    const load = useCallback(async () => {
        setLoading(true); setError(null);
        try {
            const [res, c] = await Promise.all([
                courseAdminPlatformApi.listContentLibrary({
                    search: search.trim() || undefined,
                    subjectId: subjectFilter || undefined,
                    sourceMethod: methodFilter,
                    approvalStatus: statusFilter,
                    limit: 50
                }),
                courseAdminApi.listCourses({ limit: 100 })
            ]);
            setItems(res.items);
            setCourses(c.items);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load content library.");
        } finally {
            setLoading(false);
        }
    }, [search, subjectFilter, methodFilter, statusFilter]);

    useEffect(() => { void load(); }, [load]);

    const runAction = async (id: string, action: "approve" | "publish" | "reject" | "archive") => {
        setError(null); setNotice(null);
        try {
            const updated = await courseAdminPlatformApi.transitionResource(id, action);
            setNotice(`Resource "${updated.title}" updated to ${updated.approvalStatus}.`);
            if (preview?.id === id) setPreview(updated);
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update resource status.");
        }
    };

    const openPreview = async (id: string) => {
        try { setPreview(await courseAdminPlatformApi.getContentResource(id)); }
        catch (err) { setError(err instanceof Error ? err.message : "Failed to load resource preview."); }
    };

    return (
        <div className="stack-lg">
            <div className="card row-wrap" style={{ justifyContent: "space-between", gap: "10px" }}>
                <div className="row-wrap" style={{ gap: "8px", flex: 1 }}>
                    <div style={{ position: "relative", minWidth: "200px", maxWidth: "300px", flex: 1 }}>
                        <Search size={15} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                        <input className="input" style={{ paddingLeft: "32px" }} placeholder="Search curriculum resources..." value={search} onChange={(e) => setSearch(e.target.value)} />
                    </div>
                    <select className="input" style={{ width: "auto" }} value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
                        <option value="">All Subjects</option>
                        {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <select className="input" style={{ width: "auto" }} value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)}>
                        <option value="ALL">All Types</option>
                        {["MANUAL", "PDF", "DOCUMENT", "EXCEL", "POWERPOINT", "VIDEO", "IMAGE", "WEBSITE_URL"].map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                    <select className="input" style={{ width: "auto" }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                        <option value="ALL">All Statuses</option>
                        {["DRAFT", "REVIEW_REQUIRED", "APPROVED", "PUBLISHED", "REJECTED", "ARCHIVED"].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
                <div className="row-wrap" style={{ gap: "4px" }}>
                    <button type="button" className={`btn btn-sm ${viewMode === "list" ? "btn-primary" : "btn-secondary"}`} onClick={() => setViewMode("list")} aria-label="List view"><List size={14} /></button>
                    <button type="button" className={`btn btn-sm ${viewMode === "grid" ? "btn-primary" : "btn-secondary"}`} onClick={() => setViewMode("grid")} aria-label="Grid view"><Grid2x2 size={14} /></button>
                </div>
            </div>

            {notice ? <div className="card" style={{ borderLeft: "4px solid var(--status-success-text)", padding: "12px 16px" }} role="status">{notice}</div> : null}
            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

            {loading ? (
                <div className="card"><LoadingSkeleton rows={6} height={28} /></div>
            ) : items.length === 0 ? (
                <div className="card"><EmptyState title="No resources in Content Library" description="Use Upload Resources to ingest PDFs, DOCX, PPTX, Excel/CSV, videos, images, manual content, or permitted URLs." /></div>
            ) : viewMode === "grid" ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "14px" }}>
                    {items.map((r) => (
                        <div key={r.id} className="card stack-sm">
                            <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                                <span style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--brand-coral-text)" }}>{r.sourceMethod} · v{r.currentVersion}</span>
                                <StatusBadge status={r.approvalStatus} />
                            </div>
                            <strong style={{ fontSize: "0.96rem" }}>{r.title}</strong>
                            <div className="text-muted" style={{ fontSize: "0.8rem" }}>{r.subjectName}{r.topicTitle ? ` · ${r.topicTitle}` : ""} · {r.chunkCount ?? 0} chunks</div>
                            <div className="row-wrap" style={{ gap: "6px", marginTop: "auto" }}>
                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => void openPreview(r.id)}><Eye size={13} /> Preview</button>
                                {r.approvalStatus !== "PUBLISHED" ? (
                                    <button type="button" className="btn btn-primary btn-sm" onClick={() => void runAction(r.id, "publish")}><Send size={13} /> Publish</button>
                                ) : null}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="card">
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead><tr><th>Title</th><th>Type</th><th>Subject / Topic</th><th>Ver.</th><th>Processing</th><th>Approval</th><th>Chunks</th><th>Actions</th></tr></thead>
                            <tbody>
                                {items.map((r) => (
                                    <tr key={r.id}>
                                        <td><strong>{r.title}</strong><div className="text-muted" style={{ fontSize: "0.76rem" }}>{r.originalFilename || r.sourceUrl || "Manual content"}</div></td>
                                        <td>{r.sourceMethod}</td>
                                        <td>{r.subjectName}{r.topicTitle ? <div className="text-muted" style={{ fontSize: "0.76rem" }}>{r.topicTitle}</div> : null}</td>
                                        <td>v{r.currentVersion}</td>
                                        <td><StatusBadge status={r.processingStatus} /></td>
                                        <td><StatusBadge status={r.approvalStatus} /></td>
                                        <td>{r.chunkCount ?? 0}</td>
                                        <td>
                                            <div className="row-wrap" style={{ gap: "6px" }}>
                                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => void openPreview(r.id)}><Eye size={13} /></button>
                                                {r.approvalStatus === "REVIEW_REQUIRED" || r.approvalStatus === "DRAFT" ? (
                                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => void runAction(r.id, "approve")}><CheckCircle2 size={13} /> Approve</button>
                                                ) : null}
                                                {r.approvalStatus !== "PUBLISHED" && r.approvalStatus !== "ARCHIVED" ? (
                                                    <button type="button" className="btn btn-primary btn-sm" onClick={() => void runAction(r.id, "publish")}>Publish</button>
                                                ) : null}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            <ModalDialog open={Boolean(preview)} title={preview ? `Preview: ${preview.title}` : "Preview"} onClose={() => setPreview(null)} maxWidth="780px">
                {preview ? (
                    <div className="stack-md">
                        <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                            <span className="text-muted">{preview.sourceMethod} · v{preview.currentVersion} · {preview.subjectName}</span>
                            <div className="row-wrap" style={{ gap: "6px" }}>
                                <StatusBadge status={preview.processingStatus} />
                                <StatusBadge status={preview.approvalStatus} />
                            </div>
                        </div>
                        {preview.downloadUrl ? (
                            <a href={preview.downloadUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm" style={{ width: "fit-content" }}>
                                Open Original File (Signed URL)
                            </a>
                        ) : null}
                        <div className="stack-sm" style={{ maxHeight: "340px", overflowY: "auto" }}>
                            {(preview.chunks ?? []).length === 0 ? (
                                <div className="text-muted">No extracted text chunks available yet (check metadata warnings below).</div>
                            ) : (
                                (preview.chunks ?? []).map((ch) => (
                                    <div key={ch.id} style={{ padding: "10px 12px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)" }}>
                                        <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--brand-coral-text)" }}>{ch.sourceLocator}{ch.heading ? ` — ${ch.heading}` : ""}</div>
                                        <pre style={{ margin: "6px 0 0", whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: "0.86rem" }}>{ch.contentText}</pre>
                                    </div>
                                ))
                            )}
                        </div>
                        <div className="row-wrap" style={{ justifyContent: "flex-end", gap: "8px" }}>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => void runAction(preview.id, "approve")}>Approve</button>
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => void runAction(preview.id, "publish")}>Publish to Curriculum</button>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void runAction(preview.id, "archive")}>Archive</button>
                        </div>
                    </div>
                ) : null}
            </ModalDialog>
        </div>
    );
}
