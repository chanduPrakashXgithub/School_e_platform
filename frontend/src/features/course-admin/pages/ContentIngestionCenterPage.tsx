import React, { useCallback, useEffect, useState } from "react";
import { FileSpreadsheet, FileText, Globe, Image, PenTool, Presentation, UploadCloud, Video } from "lucide-react";
import { ErrorBanner, LoadingSkeleton } from "../../../shared/components/StateViews";
import { courseAdminApi, type CourseItem, type CurriculumUnit, type ReferenceData } from "../api/course-admin.api";
import {
    courseAdminPlatformApi,
    uploadCurriculumBinary,
    type UrlPreviewResult
} from "../api/course-admin-platform.api";

type UploadMethod = "MANUAL" | "PDF" | "DOCUMENT" | "EXCEL" | "POWERPOINT" | "VIDEO" | "IMAGE" | "WEBSITE_URL";

const METHODS: Array<{ id: UploadMethod; label: string; accept?: string; icon: React.ReactNode; hint: string }> = [
    { id: "MANUAL", label: "Manual Editor", icon: <PenTool size={16} />, hint: "Author structured curriculum notes, formulas & objectives." },
    { id: "PDF", label: "PDF Upload", accept: ".pdf", icon: <FileText size={16} />, hint: "Extracts selectable text with Page N references (OCR flagged for scanned PDFs)." },
    { id: "DOCUMENT", label: "Documents", accept: ".docx,.doc,.txt,.md", icon: <FileText size={16} />, hint: "DOCX, DOC, TXT, MD — preserves headings & section references." },
    { id: "EXCEL", label: "Excel / CSV", accept: ".xlsx,.xls,.csv", icon: <FileSpreadsheet size={16} />, hint: "Extracts worksheet tables & structured headers." },
    { id: "POWERPOINT", label: "PowerPoint", accept: ".pptx,.ppt", icon: <Presentation size={16} />, hint: "Extracts slides with Slide N locators." },
    { id: "VIDEO", label: "Video", accept: ".mp4,.webm", icon: <Video size={16} />, hint: "Probes real duration/codec via ffprobe (transcript requires external provider)." },
    { id: "IMAGE", label: "Images", accept: ".png,.jpg,.jpeg,.webp", icon: <Image size={16} />, hint: "Diagrams, charts & illustrations stored privately." },
    { id: "WEBSITE_URL", label: "Website URL", icon: <Globe size={16} />, hint: "SSRF-safe import with sanitized preview & section selection." }
];

export function ContentIngestionCenterPage() {
    const [method, setMethod] = useState<UploadMethod>("PDF");
    const [courses, setCourses] = useState<CourseItem[]>([]);
    const [refs, setRefs] = useState<ReferenceData | null>(null);
    const [units, setUnits] = useState<CurriculumUnit[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const [meta, setMeta] = useState({ subjectId: "", classId: "", chapterId: "", topicId: "", title: "", description: "", contentText: "" });
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [autoPublish, setAutoPublish] = useState(true);
    const [lastUploadedId, setLastUploadedId] = useState<{ id: string; title: string; status: string } | null>(null);

    const [urlInput, setUrlInput] = useState("");
    const [urlPreview, setUrlPreview] = useState<UrlPreviewResult | null>(null);
    const [selectedSections, setSelectedSections] = useState<Record<number, boolean>>({});

    const loadRefs = useCallback(async () => {
        setLoading(true);
        try {
            const [c, r] = await Promise.all([courseAdminApi.listCourses({ limit: 100 }), courseAdminApi.getReferenceData()]);
            setCourses(c.items);
            setRefs(r);
            if (c.items[0]) setMeta((p) => ({ ...p, subjectId: p.subjectId || c.items[0].id }));
            if (r.classes[0]) setMeta((p) => ({ ...p, classId: p.classId || r.classes[0].id }));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load reference data.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadRefs();
    }, [loadRefs]);

    useEffect(() => {
        if (!meta.subjectId) return;
        void courseAdminApi.getCurriculum(meta.subjectId, meta.classId || undefined)
            .then((res) => setUnits(res.units))
            .catch(() => setUnits([]));
    }, [meta.subjectId, meta.classId]);

    const chapters = units.flatMap((u) => u.chapters);
    const topics = chapters.filter((ch) => !meta.chapterId || ch.id === meta.chapterId).flatMap((ch) => ch.topics);
    const activeSpec = METHODS.find((m) => m.id === method)!;

    const handleFileUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedFile) { setError("Please choose a file to upload."); return; }
        setSubmitting(true); setError(null); setNotice(null);
        try {
            const out = await uploadCurriculumBinary(selectedFile, {
                subjectId: meta.subjectId,
                classId: meta.classId || undefined,
                chapterId: meta.chapterId || undefined,
                topicId: meta.topicId || undefined,
                title: meta.title.trim() || selectedFile.name,
                description: meta.description.trim() || undefined,
                inline: true,
                autoPublish
            });
            setLastUploadedId({ id: out.resource.id, title: out.resource.title, status: out.resource.approvalStatus });
            setNotice(
                out.resource.approvalStatus === "PUBLISHED"
                    ? `Uploaded and published "${out.resource.title}" (v${out.versionNumber}). Assigned teachers can now see it in Teaching Resources.`
                    : `Uploaded "${out.resource.title}" (v${out.versionNumber}). Status: ${out.resource.approvalStatus} — teachers cannot see it until approved & published.`
            );
            setSelectedFile(null);
            setMeta((p) => ({ ...p, title: "", description: "" }));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Upload failed.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleManualSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true); setError(null); setNotice(null);
        try {
            const created = await courseAdminPlatformApi.createManualContent({
                subjectId: meta.subjectId,
                classId: meta.classId || null,
                chapterId: meta.chapterId || null,
                topicId: meta.topicId || null,
                title: meta.title.trim(),
                description: meta.description.trim() || null,
                contentText: meta.contentText.trim(),
                autoPublish
            });
            setLastUploadedId({ id: created.id, title: created.title, status: created.approvalStatus });
            setNotice(
                created.approvalStatus === "PUBLISHED"
                    ? `Manual content "${created.title}" published to assigned teachers (${created.chunks?.length ?? 0} section(s)).`
                    : `Manual content "${created.title}" saved for review (${created.chunks?.length ?? 0} section(s)). Click Publish Now to make it visible to teachers.`
            );
            setMeta((p) => ({ ...p, title: "", description: "", contentText: "" }));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to save manual content.");
        } finally {
            setSubmitting(false);
        }
    };

    const handlePreviewUrl = async () => {
        setSubmitting(true); setError(null); setUrlPreview(null);
        try {
            const preview = await courseAdminPlatformApi.previewUrl(urlInput.trim());
            setUrlPreview(preview);
            const init: Record<number, boolean> = {};
            preview.sections.forEach((_, i) => { init[i] = true; });
            setSelectedSections(init);
            if (!meta.title) setMeta((p) => ({ ...p, title: preview.pageTitle }));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to preview URL.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleImportUrl = async () => {
        if (!urlPreview) return;
        const chosen = urlPreview.sections.filter((_, i) => selectedSections[i]);
        if (chosen.length === 0) { setError("Select at least one section to import."); return; }
        setSubmitting(true); setError(null); setNotice(null);
        try {
            const imported = await courseAdminPlatformApi.importUrl({
                subjectId: meta.subjectId,
                classId: meta.classId || null,
                chapterId: meta.chapterId || null,
                topicId: meta.topicId || null,
                sourceUrl: urlPreview.sourceUrl,
                title: meta.title.trim() || urlPreview.pageTitle,
                description: meta.description.trim() || null,
                selectedSections: chosen
            });
            setNotice(`Imported ${chosen.length} sanitized section(s) from ${urlPreview.sourceUrl} into "${imported.title}".`);
            setUrlPreview(null);
            setUrlInput("");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to import URL sections.");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="card"><LoadingSkeleton rows={5} height={26} /></div>;

    return (
        <div className="stack-lg">
            <section className="card stack-md">
                <div>
                    <h2 className="section-title" style={{ margin: 0 }}>Select Ingestion Method</h2>
                    <p className="text-muted" style={{ margin: "2px 0 0", fontSize: "0.86rem" }}>
                        Every uploaded resource goes through validation → private storage → extraction pipeline → review → approval before teachers see it.
                    </p>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: "10px" }}>
                    {METHODS.map((m) => (
                        <button
                            key={m.id}
                            type="button"
                            onClick={() => { setMethod(m.id); setError(null); setNotice(null); }}
                            className="card"
                            style={{
                                padding: "12px",
                                cursor: "pointer",
                                textAlign: "left",
                                border: method === m.id ? "2px solid var(--brand-coral)" : "1px solid var(--border-subtle)",
                                background: method === m.id ? "var(--brand-cream)" : "var(--surface-card)"
                            }}
                        >
                            <div className="row-wrap" style={{ gap: "8px", fontWeight: 600, fontSize: "0.88rem", color: "var(--brand-navy)" }}>
                                {m.icon} {m.label}
                            </div>
                        </button>
                    ))}
                </div>
                <div className="text-muted" style={{ fontSize: "0.84rem" }}>{activeSpec.hint}</div>
            </section>

            {notice ? (
                <div className="card row-wrap" style={{ borderLeft: "4px solid var(--status-success-text)", padding: "12px 16px", justifyContent: "space-between", gap: "10px" }} role="status">
                    <span>{notice}</span>
                    {lastUploadedId && lastUploadedId.status !== "PUBLISHED" ? (
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => void courseAdminPlatformApi.transitionResource(lastUploadedId.id, "publish").then((u) => {
                                setLastUploadedId({ id: u.id, title: u.title, status: u.approvalStatus });
                                setNotice(`Published "${u.title}"! Assigned teachers can now see it in Teaching Resources.`);
                            }).catch((err) => setError(err instanceof Error ? err.message : "Publish failed."))}
                        >
                            Publish to Teachers Now
                        </button>
                    ) : null}
                </div>
            ) : null}
            {error ? <ErrorBanner message={error} /> : null}

            <section className="card stack-md">
                <h2 className="section-title" style={{ margin: 0 }}>Curriculum Association</h2>
                <div className="grid-2">
                    <label className="field">
                        <span className="field-label">Subject / Course *</span>
                        <select className="input" value={meta.subjectId} onChange={(e) => setMeta({ ...meta, subjectId: e.target.value, chapterId: "", topicId: "" })}>
                            {courses.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
                        </select>
                    </label>
                    <label className="field">
                        <span className="field-label">Class</span>
                        <select className="input" value={meta.classId} onChange={(e) => setMeta({ ...meta, classId: e.target.value, chapterId: "", topicId: "" })}>
                            <option value="">All Classes</option>
                            {(refs?.classes ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    </label>
                    <label className="field">
                        <span className="field-label">Chapter (optional)</span>
                        <select className="input" value={meta.chapterId} onChange={(e) => setMeta({ ...meta, chapterId: e.target.value, topicId: "" })}>
                            <option value="">Unassigned / Subject-level</option>
                            {chapters.map((ch) => <option key={ch.id} value={ch.id}>{ch.title}</option>)}
                        </select>
                    </label>
                    <label className="field">
                        <span className="field-label">Topic (optional)</span>
                        <select className="input" value={meta.topicId} onChange={(e) => setMeta({ ...meta, topicId: e.target.value })}>
                            <option value="">Unassigned</option>
                            {topics.map((tp) => <option key={tp.id} value={tp.id}>{tp.title}</option>)}
                        </select>
                    </label>
                </div>

                <div className="grid-2">
                    <label className="field">
                        <span className="field-label">Resource Title *</span>
                        <input className="input" value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} placeholder="e.g. Chapter 3 Linear Equations Textbook PDF" />
                    </label>
                    <label className="field">
                        <span className="field-label">Description</span>
                        <input className="input" value={meta.description} onChange={(e) => setMeta({ ...meta, description: e.target.value })} placeholder="Short summary for teachers" />
                    </label>
                </div>

                <label className="row-wrap" style={{ gap: "8px", fontSize: "0.86rem", cursor: "pointer", padding: "8px 12px", background: "var(--brand-cream)", borderRadius: "var(--radius-sm)", width: "fit-content" }}>
                    <input type="checkbox" checked={autoPublish} onChange={(e) => setAutoPublish(e.target.checked)} />
                    <span><strong>Approve &amp; publish immediately</strong> to assigned teachers after extraction (makes visible in Teacher → Teaching Resources)</span>
                </label>

                {method === "MANUAL" ? (
                    <form onSubmit={(e) => void handleManualSubmit(e)} className="stack-md">
                        <label className="field">
                            <span className="field-label">Educational Content (headings, notes, formulas, structured paragraphs) *</span>
                            <textarea className="input" rows={8} required value={meta.contentText} onChange={(e) => setMeta({ ...meta, contentText: e.target.value })} placeholder="Paste or author approved curriculum content here..." />
                        </label>
                        <div>
                            <button type="submit" className="btn btn-primary" disabled={submitting}>
                                {submitting ? "Saving..." : "Save & Index Manual Content"}
                            </button>
                        </div>
                    </form>
                ) : method === "WEBSITE_URL" ? (
                    <div className="stack-md">
                        <div className="row-wrap" style={{ gap: "10px" }}>
                            <input className="input" style={{ flex: 1 }} type="url" placeholder="https://example.org/educational-article" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} />
                            <button type="button" className="btn btn-secondary" disabled={submitting || !urlInput.trim()} onClick={() => void handlePreviewUrl()}>
                                {submitting ? "Fetching safely..." : "Fetch & Preview"}
                            </button>
                        </div>
                        {urlPreview ? (
                            <div className="stack-sm">
                                <div className="text-muted" style={{ fontSize: "0.84rem" }}>
                                    Source: {urlPreview.sourceUrl} · {urlPreview.sections.length} sanitized section(s) extracted ({Math.round(urlPreview.byteSize / 1024)} KB)
                                </div>
                                {urlPreview.sections.map((sec, idx) => (
                                    <label key={idx} style={{ display: "flex", gap: "10px", padding: "10px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)" }}>
                                        <input type="checkbox" checked={Boolean(selectedSections[idx])} onChange={(e) => setSelectedSections((p) => ({ ...p, [idx]: e.target.checked }))} />
                                        <div>
                                            <strong>{sec.heading}</strong> <span className="text-muted">({sec.sourceLocator})</span>
                                            <div className="text-muted" style={{ fontSize: "0.82rem", marginTop: "4px" }}>{sec.contentText.slice(0, 260)}...</div>
                                        </div>
                                    </label>
                                ))}
                                <button type="button" className="btn btn-primary" style={{ width: "fit-content" }} disabled={submitting} onClick={() => void handleImportUrl()}>
                                    Confirm & Import Selected Sections
                                </button>
                            </div>
                        ) : null}
                    </div>
                ) : (
                    <form onSubmit={(e) => void handleFileUpload(e)} className="stack-md">
                        <label
                            style={{
                                display: "grid",
                                placeItems: "center",
                                gap: "8px",
                                padding: "28px",
                                borderRadius: "var(--radius-md)",
                                border: "2px dashed var(--border-strong)",
                                background: "var(--surface-muted)",
                                cursor: "pointer",
                                textAlign: "center"
                            }}
                        >
                            <UploadCloud size={28} style={{ color: "var(--brand-coral)" }} />
                            <div style={{ fontWeight: 600 }}>{selectedFile ? `${selectedFile.name} (${(selectedFile.size / 1024).toFixed(1)} KB)` : `Click to select ${activeSpec.label} file (${activeSpec.accept})`}</div>
                            <span className="text-muted" style={{ fontSize: "0.82rem" }}>Max file size: 50 MB · Stored privately with HMAC-signed preview tickets</span>
                            <input
                                type="file"
                                accept={activeSpec.accept}
                                style={{ display: "none" }}
                                onChange={(e) => {
                                    const f = e.target.files?.[0] || null;
                                    setSelectedFile(f);
                                    if (f && !meta.title) setMeta((p) => ({ ...p, title: f.name.replace(/\.[^.]+$/, "") }));
                                }}
                            />
                        </label>
                        <div>
                            <button type="submit" className="btn btn-primary" disabled={submitting || !selectedFile}>
                                {submitting ? "Uploading & Processing..." : "Upload & Queue Processing"}
                            </button>
                        </div>
                    </form>
                )}
            </section>
        </div>
    );
}
