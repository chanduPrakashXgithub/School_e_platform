import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, BookOpen, Film, Sparkles } from "lucide-react";
import { apiRequest } from "../../shared/api/client";
import { EmptyState, ErrorBanner, LoadingSkeleton, StatusBadge } from "../../shared/components/StateViews";

interface ExplorerData {
    assignments: Array<{ subjectId: string; subjectName: string; subjectCode: string; sectionId: string; sectionName: string; classId: string; className: string; academicYearName: string }>;
    topics: Array<{ id: string; title: string; chapterTitle: string; subjectId: string; classId: string; estimatedMinutes: number }>;
    approvedResources: Array<{ id: string; subjectId: string; topicId: string | null; title: string; sourceMethod: string; currentVersion: number; chunkCount: number; approvalStatus?: string; downloadUrl: string | null }>;
    sourceUpdateAlerts: Array<{ id: string; lessonId: string; lessonTitle: string; resourceId: string; resourceTitle: string }>;
}

interface Capabilities {
    ai: { providerName: string; externalLlmConfigured: boolean; mode: string };
    video: { ffmpegAvailable: boolean; ttsProviderConfigured: boolean; imageAiConfigured: boolean; supportedVideoExport: string };
    teachingStyles: string[];
    generationModes: string[];
}

interface GeneratedResult {
    jobId: string;
    provider: string;
    externalLlmConfigured: boolean;
    notice: string | null;
    insufficientSource: boolean;
    flags: string[];
    provenance: Array<{ resourceId: string; resourceTitle: string; versionNumber: number; sourceLocator: string; excerpt: string }>;
    output: { mode: string; teachingStyle: string; title: string; sections: Array<{ sectionId: string; type: string; title: string; content?: string; narration?: string; visualPlan?: string; origin: string; citations: string[] }> };
}

interface VideoJob {
    id: string;
    title: string;
    status: string;
    durationSeconds: number;
    visualTheme: string;
    subtitlesVtt: string;
    videoUrl: string | null;
    errorMessage: string | null;
    providerStatus: Record<string, string>;
    storyboard: Array<{ sceneNumber: number; title: string; narration: string; durationSeconds: number }>;
}

const BASE = "/api/v1/teacher/lesson-studio";

export function AiLessonStudioPage() {
    const [tab, setTab] = useState<"explorer" | "generate" | "video">("explorer");
    const [explorer, setExplorer] = useState<ExplorerData | null>(null);
    const [caps, setCaps] = useState<Capabilities | null>(null);
    const [videos, setVideos] = useState<VideoJob[]>([]);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const [selectedSubject, setSelectedSubject] = useState("");
    const [selectedTopic, setSelectedTopic] = useState("");
    const [mode, setMode] = useState("COMPLETE_LESSON");
    const [style, setStyle] = useState("STEP_BY_STEP");
    const [customInstructions, setCustomInstructions] = useState("");
    const [generated, setGenerated] = useState<GeneratedResult | null>(null);

    const [videoTitle, setVideoTitle] = useState("");
    const [sceneTitle, setSceneTitle] = useState("Core Concept Overview");
    const [sceneNarration, setSceneNarration] = useState("");
    const [videoTheme, setVideoTheme] = useState<"NAVY_CREAM" | "CREAM_CORAL">("NAVY_CREAM");

    const load = useCallback(async () => {
        setLoading(true); setError(null);
        try {
            const [exp, cap, vids] = await Promise.all([
                apiRequest<ExplorerData>(`${BASE}/curriculum-explorer`),
                apiRequest<Capabilities>(`${BASE}/capabilities`),
                apiRequest<{ items: VideoJob[] }>(`${BASE}/videos`)
            ]);
            setExplorer(exp);
            setCaps(cap);
            setVideos(vids.items);
            if (exp.assignments[0]) {
                setSelectedSubject((p) => p || exp.assignments[0].subjectId);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load AI Lesson Studio.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { void load(); }, [load]);

    const subjects = explorer
        ? Array.from(new Map(explorer.assignments.map((a) => [a.subjectId, { id: a.subjectId, name: a.subjectName, code: a.subjectCode }])).values())
        : [];
    const filteredTopics = (explorer?.topics ?? []).filter((t) => !selectedSubject || t.subjectId === selectedSubject);
    const filteredResources = (explorer?.approvedResources ?? []).filter((r) => !selectedSubject || r.subjectId === selectedSubject);

    const handleGenerate = async () => {
        if (!selectedSubject) return;
        setBusy(true); setError(null); setGenerated(null);
        try {
            const res = await apiRequest<GeneratedResult>(`${BASE}/generate`, {
                method: "POST",
                body: {
                    subjectId: selectedSubject,
                    topicId: selectedTopic || null,
                    mode,
                    teachingStyle: style,
                    customInstructions: customInstructions.trim() || undefined
                }
            });
            setGenerated(res);
            setNotice(res.insufficientSource ? "Insufficient approved source content flagged." : "Source-grounded lesson draft generated with provenance.");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Generation failed.");
        } finally {
            setBusy(false);
        }
    };

    const handleCreateVideo = async () => {
        if (!selectedSubject || !videoTitle.trim() || !sceneNarration.trim()) {
            setError("Provide subject, video title, and narration script.");
            return;
        }
        setBusy(true); setError(null); setNotice(null);
        try {
            const job = await apiRequest<VideoJob>(`${BASE}/videos`, {
                method: "POST",
                body: {
                    subjectId: selectedSubject,
                    topicId: selectedTopic || null,
                    title: videoTitle.trim(),
                    visualTheme: videoTheme,
                    teachingStyle: style,
                    scenes: [
                        { title: "Introduction", narration: `Welcome to ${videoTitle.trim()}.`, durationSeconds: 5 },
                        { title: sceneTitle.trim(), narration: sceneNarration.trim(), durationSeconds: 10 }
                    ]
                }
            });
            setNotice(`Storyboard "${job.title}" created with WebVTT subtitles.`);
            setVideoTitle("");
            setSceneNarration("");
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create storyboard.");
        } finally {
            setBusy(false);
        }
    };

    const handleRenderVideo = async (jobId: string) => {
        setBusy(true); setError(null);
        try {
            const res = await apiRequest<VideoJob>(`${BASE}/videos/${jobId}/render`, { method: "POST", body: {} });
            setNotice(res.status === "COMPLETED" ? "Video rendered successfully via local ffmpeg!" : `Render status: ${res.status} — ${res.errorMessage || ""}`);
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Render failed.");
        } finally {
            setBusy(false);
        }
    };

    if (loading) return <div className="card"><LoadingSkeleton rows={6} height={26} /></div>;

    return (
        <div className="stack-lg">
            <section className="card row-wrap" style={{ justifyContent: "space-between", gap: "12px" }}>
                <div>
                    <h1 className="page-title" style={{ margin: 0 }}>Curriculum Explorer & AI Lesson Studio</h1>
                    <p className="text-muted" style={{ margin: "4px 0 0", fontSize: "0.86rem" }}>
                        AI Provider: <strong>{caps?.ai.providerName}</strong> ({caps?.ai.externalLlmConfigured ? "Live LLM" : "Local Source-Grounded"}) · Video Export: <strong>{caps?.video.ffmpegAvailable ? "ffmpeg MP4 ready" : "Storyboard/VTT only"}</strong>
                    </p>
                </div>
                <div className="row-wrap" style={{ gap: "8px" }}>
                    <button type="button" className={`btn btn-sm ${tab === "explorer" ? "btn-primary" : "btn-secondary"}`} onClick={() => setTab("explorer")}><BookOpen size={14} /> Approved Sources</button>
                    <button type="button" className={`btn btn-sm ${tab === "generate" ? "btn-primary" : "btn-secondary"}`} onClick={() => setTab("generate")}><Sparkles size={14} /> AI Lesson Builder</button>
                    <button type="button" className={`btn btn-sm ${tab === "video" ? "btn-primary" : "btn-secondary"}`} onClick={() => setTab("video")}><Film size={14} /> Animated Video</button>
                </div>
            </section>

            {(explorer?.sourceUpdateAlerts.length ?? 0) > 0 ? (
                <div className="card row-wrap" style={{ borderLeft: "4px solid var(--status-warning-text)", gap: "10px" }}>
                    <AlertTriangle size={18} style={{ color: "var(--status-warning-text)" }} />
                    <div style={{ fontSize: "0.88rem" }}>
                        <strong>Source material update alert:</strong> {explorer!.sourceUpdateAlerts.length} lesson reference(s) point to older approved versions. Please review your lessons.
                    </div>
                </div>
            ) : null}

            {notice ? <div className="card" style={{ borderLeft: "4px solid var(--status-success-text)", padding: "12px 16px" }} role="status">{notice}</div> : null}
            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

            <div className="card row-wrap" style={{ gap: "10px" }}>
                <label className="field" style={{ minWidth: "220px" }}>
                    <span className="field-label">Assigned Subject</span>
                    <select className="input" value={selectedSubject} onChange={(e) => { setSelectedSubject(e.target.value); setSelectedTopic(""); }}>
                        {subjects.length === 0 ? <option value="">No assigned subjects</option> : null}
                        {subjects.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                    </select>
                </label>
                <label className="field" style={{ minWidth: "240px", flex: 1 }}>
                    <span className="field-label">Topic</span>
                    <select className="input" value={selectedTopic} onChange={(e) => setSelectedTopic(e.target.value)}>
                        <option value="">All Topics in Subject</option>
                        {filteredTopics.map((t) => <option key={t.id} value={t.id}>{t.chapterTitle} → {t.title}</option>)}
                    </select>
                </label>
            </div>

            {tab === "explorer" ? (
                <div className="card">
                    {filteredResources.length === 0 ? (
                        <EmptyState title="No approved curriculum materials yet" description="Ask your Course Admin to upload, approve, and publish source materials for this subject." />
                    ) : (
                        <div className="table-wrap">
                            <table className="data-table">
                                <thead><tr><th>Title</th><th>Type</th><th>Version</th><th>Indexed Chunks</th><th>Status</th><th>File</th></tr></thead>
                                <tbody>
                                    {filteredResources.map((r) => (
                                        <tr key={r.id}>
                                            <td><strong>{r.title}</strong></td>
                                            <td>{r.sourceMethod}</td>
                                            <td>v{r.currentVersion}</td>
                                            <td>{r.chunkCount}</td>
                                            <td><StatusBadge status={r.approvalStatus || "APPROVED"} /></td>
                                            <td>{r.downloadUrl ? <a href={r.downloadUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">Open</a> : "—"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            ) : tab === "generate" ? (
                <div className="stack-md">
                    <div className="card stack-md">
                        <div className="grid-2">
                            <label className="field">
                                <span className="field-label">Generation Mode</span>
                                <select className="input" value={mode} onChange={(e) => setMode(e.target.value)}>
                                    {(caps?.generationModes ?? []).map((m) => <option key={m} value={m}>{m.replaceAll("_", " ")}</option>)}
                                </select>
                            </label>
                            <label className="field">
                                <span className="field-label">Teaching Style</span>
                                <select className="input" value={style} onChange={(e) => setStyle(e.target.value)}>
                                    {(caps?.teachingStyles ?? []).map((s) => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}
                                </select>
                            </label>
                        </div>
                        <label className="field">
                            <span className="field-label">Custom Teacher Instructions (bounded by source-grounding rules)</span>
                            <textarea className="input" rows={2} value={customInstructions} onChange={(e) => setCustomInstructions(e.target.value)} placeholder="e.g. Use simple relatable examples for Class 8 learners..." />
                        </label>
                        <button type="button" className="btn btn-primary" style={{ width: "fit-content" }} disabled={busy || !selectedSubject} onClick={() => void handleGenerate()}>
                            <Sparkles size={15} /> {busy ? "Generating from approved sources..." : "Generate Source-Grounded Draft"}
                        </button>
                    </div>

                    {generated ? (
                        <div className="card stack-md">
                            <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                                <h3 style={{ margin: 0 }}>{generated.output.title}</h3>
                                <StatusBadge status={generated.insufficientSource ? "REVIEW_REQUIRED" : "COMPLETED"} />
                            </div>
                            {generated.notice ? <div className="text-muted" style={{ fontSize: "0.82rem" }}>{generated.notice}</div> : null}
                            {generated.flags.map((f, i) => (
                                <div key={i} style={{ padding: "10px", background: "var(--status-warning-bg)", color: "var(--status-warning-text)", borderRadius: "var(--radius-sm)", fontSize: "0.86rem" }}>{f}</div>
                            ))}
                            {generated.output.sections.map((sec) => (
                                <div key={sec.sectionId} style={{ padding: "12px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)" }}>
                                    <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                                        <strong>{sec.title}</strong>
                                        <span style={{ fontSize: "0.72rem", fontWeight: 700, color: sec.origin === "SOURCE_DERIVED" ? "var(--status-success-text)" : "var(--text-muted)" }}>
                                            {sec.origin}
                                        </span>
                                    </div>
                                    <pre style={{ margin: "6px 0 0", whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: "0.88rem" }}>{sec.content || sec.narration}</pre>
                                    {sec.citations.length > 0 ? <div className="text-muted" style={{ fontSize: "0.76rem", marginTop: "6px" }}>Source: {sec.citations.join(" · ")}</div> : null}
                                </div>
                            ))}
                        </div>
                    ) : null}
                </div>
            ) : (
                <div className="stack-md">
                    <div className="card stack-md">
                        <h3 style={{ margin: 0 }}>Create Animated Educational Video Storyboard</h3>
                        <div className="grid-2">
                            <input className="input" placeholder="Video title" value={videoTitle} onChange={(e) => setVideoTitle(e.target.value)} />
                            <select className="input" value={videoTheme} onChange={(e) => setVideoTheme(e.target.value as "NAVY_CREAM" | "CREAM_CORAL")}>
                                <option value="NAVY_CREAM">Theme: Navy & Cream</option>
                                <option value="CREAM_CORAL">Theme: Cream & Coral</option>
                            </select>
                        </div>
                        <input className="input" placeholder="Main scene title" value={sceneTitle} onChange={(e) => setSceneTitle(e.target.value)} />
                        <textarea className="input" rows={3} placeholder="Narration script for scene..." value={sceneNarration} onChange={(e) => setSceneNarration(e.target.value)} />
                        <button type="button" className="btn btn-primary" style={{ width: "fit-content" }} disabled={busy || !selectedSubject} onClick={() => void handleCreateVideo()}>
                            <Film size={15} /> Build Storyboard & WebVTT Subtitles
                        </button>
                    </div>

                    <div className="card stack-sm">
                        <h3 style={{ margin: 0 }}>Video Generation Jobs</h3>
                        {videos.length === 0 ? (
                            <EmptyState title="No video jobs yet" description="Create a storyboard above to generate subtitles and render via ffmpeg." />
                        ) : (
                            videos.map((v) => (
                                <div key={v.id} style={{ padding: "12px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)" }}>
                                    <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                                        <div>
                                            <strong>{v.title}</strong>
                                            <div className="text-muted" style={{ fontSize: "0.78rem" }}>{v.storyboard.length} scenes · {v.durationSeconds}s · TTS: {v.providerStatus.ttsNarration || "N/A"}</div>
                                        </div>
                                        <div className="row-wrap" style={{ gap: "6px" }}>
                                            <StatusBadge status={v.status} />
                                            {v.status !== "COMPLETED" ? (
                                                <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => void handleRenderVideo(v.id)}>
                                                    Render MP4 (ffmpeg)
                                                </button>
                                            ) : null}
                                            {v.videoUrl ? (
                                                <a href={v.videoUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">Watch MP4</a>
                                            ) : null}
                                        </div>
                                    </div>
                                    {v.errorMessage ? <div className="text-muted" style={{ fontSize: "0.8rem", marginTop: "4px" }}>{v.errorMessage}</div> : null}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
