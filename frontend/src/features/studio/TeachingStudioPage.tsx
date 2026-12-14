import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
    BookOpen,
    CalendarPlus,
    CheckCircle2,
    Copy,
    Eye,
    Lock,
    Plus,
    Send,
    Trash2
} from "lucide-react";
import { apiRequest, ApiClientError } from "../../shared/api/client";
import { usePreferences } from "../preferences/preferencesContextDef";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    ModalDialog,
    PaginationControls,
    StatusBadge
} from "../../shared/components/StateViews";
import type { PaginationMeta, StudioContextData, StudioLessonDetail, StudioLessonSummary } from "../../shared/types/api";

export function TeachingStudioPage() {
    const { lessonId: routeLessonId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { formatDate, formatTime } = usePreferences();

    const isCreateRoute = location.pathname.endsWith("/studio/create");

    const [context, setContext] = useState<StudioContextData | null>(null);
    const [lessons, setLessons] = useState<StudioLessonSummary[]>([]);
    const [pagination, setPagination] = useState<PaginationMeta | null>(null);
    const [search, setSearch] = useState("");
    const [versionStatusFilter, setVersionStatusFilter] = useState("ALL");
    const [page, setPage] = useState(1);

    const [loadingList, setLoadingList] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    // Create Lesson Modal
    const [createOpen, setCreateOpen] = useState(isCreateRoute);
    const [newTitle, setNewTitle] = useState("");
    const [newClassId, setNewClassId] = useState("");
    const [newSubjectId, setNewSubjectId] = useState("");
    const [newYearId, setNewYearId] = useState("");
    const [newDuration, setNewDuration] = useState(45);
    const [newDescription, setNewDescription] = useState("");
    const [creating, setCreating] = useState(false);

    // Selected Lesson Builder
    const [selectedLesson, setSelectedLesson] = useState<StudioLessonDetail | null>(null);
    const [loadingDetail, setLoadingDetail] = useState(false);
    const [lockToken, setLockToken] = useState<string | null>(null);
    const [metaTitle, setMetaTitle] = useState("");
    const [metaDescription, setMetaDescription] = useState("");
    const [selectedStageId, setSelectedStageId] = useState("");
    const [newBlockTitle, setNewBlockTitle] = useState("");
    const [newBlockType, setNewBlockType] = useState("TEXT");
    const [newBlockText, setNewBlockText] = useState("");

    // Validation & Preview & Scheduling Modals
    const [validationResult, setValidationResult] = useState<{ readyToPublish?: boolean; valid?: boolean; issues?: Array<{ message: string }> } | null>(null);
    const [previewData, setPreviewData] = useState<{ mode: string; stages: Array<{ id: string; title: string; blocks: Array<{ id: string; title: string; blockType: string; contentData?: Record<string, unknown> }> }> } | null>(null);
    const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
    const [schedSectionId, setSchedSectionId] = useState("");
    const [schedStart, setSchedStart] = useState("");
    const [schedEnd, setSchedEnd] = useState("");
    const [conflictInfo, setConflictInfo] = useState<{ hasConflict: boolean; conflictingOccurrences: unknown[]; blockingCalendarEvents: unknown[] } | null>(null);
    const [schedulesList, setSchedulesList] = useState<Array<{ scheduleId?: string; id?: string; startsAt: string; endsAt: string; sectionName?: string; status?: string; scheduleStatus?: string }>>([]);

    useEffect(() => {
        if (isCreateRoute) setCreateOpen(true);
    }, [isCreateRoute]);

    const loadTeachingContext = useCallback(async () => {
        try {
            const ctx = await apiRequest<StudioContextData>("/api/v1/teacher/teaching-context");
            setContext(ctx);
            if (ctx.academicYears.length > 0 && !newYearId) {
                setNewYearId(String(ctx.academicYears[0].id));
            }
            if (ctx.sections.length > 0 && !newClassId) {
                setNewClassId(String(ctx.sections[0].classId));
                setSchedSectionId(String(ctx.sections[0].sectionId));
            }
            if (ctx.subjects.length > 0 && !newSubjectId) {
                setNewSubjectId(String(ctx.subjects[0].subjectId));
            }
        } catch {
            // Ignored
        }
    }, [newYearId, newClassId, newSubjectId]);

    const loadLessons = useCallback(async () => {
        setLoadingList(true);
        setError(null);
        try {
            const res = await apiRequest<{ lessons: StudioLessonSummary[]; pagination: PaginationMeta }>("/api/v1/teacher/lessons", {
                query: {
                    search: search.trim() || undefined,
                    versionStatus: versionStatusFilter,
                    page,
                    limit: 12
                }
            });
            setLessons(res.lessons);
            setPagination(res.pagination);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load lessons");
        } finally {
            setLoadingList(false);
        }
    }, [search, versionStatusFilter, page]);

    const loadLessonDetail = useCallback(async (id: string) => {
        setLoadingDetail(true);
        setError(null);
        setValidationResult(null);
        try {
            const [detail, sched] = await Promise.all([
                apiRequest<StudioLessonDetail>(`/api/v1/teacher/lessons/${id}`),
                apiRequest<{ schedules?: typeof schedulesList; items?: typeof schedulesList }>(`/api/v1/teacher/lessons/${id}/schedules`).catch(() => ({ schedules: [] as typeof schedulesList, items: [] as typeof schedulesList }))
            ]);
            setSelectedLesson(detail);
            setMetaTitle(detail.title);
            setMetaDescription(detail.description || "");
            if (detail.draft?.stages && detail.draft.stages.length > 0) {
                setSelectedStageId(String(detail.draft.stages[0].id));
            }
            setSchedulesList(sched.schedules ?? sched.items ?? []);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load lesson details");
        } finally {
            setLoadingDetail(false);
        }
    }, []);

    useEffect(() => {
        void loadTeachingContext();
        void loadLessons();
    }, [loadTeachingContext, loadLessons]);

    useEffect(() => {
        if (routeLessonId) {
            void loadLessonDetail(routeLessonId);
        }
    }, [routeLessonId, loadLessonDetail]);

    const handleCreateLesson = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        if (!newYearId || !newClassId || !newSubjectId || !newTitle.trim()) {
            setError("Academic Year, Class, Subject (assigned to you), and Title are required.");
            return;
        }
        setCreating(true);
        try {
            const created = await apiRequest<{ lessonId: string }>("/api/v1/teacher/lessons", {
                method: "POST",
                body: {
                    academicYearId: String(newYearId),
                    classId: String(newClassId),
                    subjectId: String(newSubjectId),
                    title: newTitle.trim(),
                    description: newDescription.trim() || null,
                    durationMinutes: newDuration
                }
            });
            setCreateOpen(false);
            setNewTitle("");
            setNewDescription("");
            setNotice("Lesson created with 5 default instructional stages.");
            await loadLessons();
            navigate(`/teacher/studio/lessons/${created.lessonId}`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create lesson");
        } finally {
            setCreating(false);
        }
    };

    const ensureLock = async (id: string): Promise<string | null> => {
        if (lockToken) return lockToken;
        try {
            const lock = await apiRequest<{ lockToken: string }>(`/api/v1/teacher/lessons/${id}/draft/lock`, {
                method: "POST",
                body: { ttlSeconds: 300 }
            });
            setLockToken(lock.lockToken);
            return lock.lockToken;
        } catch (err) {
            setError(err instanceof ApiClientError ? err.message : "Could not acquire edit lock");
            return null;
        }
    };

    const releaseLock = async () => {
        if (!selectedLesson || !lockToken) return;
        try {
            await apiRequest(`/api/v1/teacher/lessons/${selectedLesson.lessonId}/draft/lock`, {
                method: "DELETE",
                body: { lockToken }
            });
            setLockToken(null);
            setNotice("Edit lock released.");
        } catch {
            setLockToken(null);
        }
    };

    const handleSaveMetadata = async () => {
        if (!selectedLesson?.draft) return;
        const token = await ensureLock(selectedLesson.lessonId);
        if (!token) return;
        setError(null);
        try {
            await apiRequest(`/api/v1/teacher/lessons/${selectedLesson.lessonId}/draft/metadata`, {
                method: "PATCH",
                editLockToken: token,
                body: {
                    expectedRevision: selectedLesson.draft.revisionNumber,
                    title: metaTitle.trim(),
                    description: metaDescription.trim() || null
                }
            });
            setNotice("Draft metadata saved.");
            await loadLessonDetail(selectedLesson.lessonId);
            await loadLessons();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to save draft metadata");
        }
    };

    const handleAddBlock = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedLesson?.draft || !selectedStageId || !newBlockTitle.trim()) return;
        const token = await ensureLock(selectedLesson.lessonId);
        if (!token) return;
        setError(null);
        try {
            const contentData =
                newBlockType === "EXTERNAL_LINK"
                    ? { url: newBlockText.trim() || "https://example.org" }
                    : { text: newBlockText.trim() || newBlockTitle.trim() };

            await apiRequest(`/api/v1/teacher/lessons/${selectedLesson.lessonId}/draft/stages/${selectedStageId}/blocks`, {
                method: "POST",
                editLockToken: token,
                body: {
                    expectedRevision: selectedLesson.draft.revisionNumber,
                    blockType: newBlockType,
                    title: newBlockTitle.trim(),
                    visibility: "ALL",
                    durationMinutes: 5,
                    contentData
                }
            });
            setNewBlockTitle("");
            setNewBlockText("");
            setNotice("Content block added to stage.");
            await loadLessonDetail(selectedLesson.lessonId);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to add content block");
        }
    };

    const handleValidateAndPublish = async (publishNow: boolean) => {
        if (!selectedLesson) return;
        setError(null);
        setNotice(null);
        try {
            const val = await apiRequest<{ readyToPublish?: boolean; valid?: boolean; issues?: Array<{ message: string }> }>(
                `/api/v1/teacher/lessons/${selectedLesson.lessonId}/draft/validate`,
                { method: "POST", body: {} }
            );
            setValidationResult(val);
            if (!publishNow) return;

            if (val.valid === false || val.readyToPublish === false) {
                setError("Draft did not pass readiness checks. Resolve validation issues first.");
                return;
            }
            const tok = lockToken ?? (await ensureLock(selectedLesson.lessonId));
            await apiRequest(`/api/v1/teacher/lessons/${selectedLesson.lessonId}/draft/publish`, {
                method: "POST",
                editLockToken: tok ?? undefined,
                body: {
                    expectedRevision: selectedLesson.draft?.revisionNumber
                }
            });
            setLockToken(null);
            setNotice("Lesson published as an immutable version ready for scheduling & Live Classroom.");
            await loadLessonDetail(selectedLesson.lessonId);
            await loadLessons();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Publish action failed");
        }
    };

    const handlePreview = async (mode: "student" | "teacher") => {
        if (!selectedLesson) return;
        try {
            const res = await apiRequest<typeof previewData>(`/api/v1/teacher/lessons/${selectedLesson.lessonId}/preview`, {
                query: { mode }
            });
            setPreviewData(res);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Preview unavailable");
        }
    };

    const handleCloneLesson = async () => {
        if (!selectedLesson) return;
        try {
            const cloned = await apiRequest<{ lessonId: string }>(`/api/v1/teacher/lessons/${selectedLesson.lessonId}/clone`, {
                method: "POST",
                body: { title: `${selectedLesson.title} (Copy)`.slice(0, 255) }
            });
            setNotice("Cloned lesson into a new editable draft.");
            await loadLessons();
            navigate(`/teacher/studio/lessons/${cloned.lessonId}`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Clone failed");
        }
    };

    const handleCheckConflictAndSchedule = async (scheduleNow: boolean) => {
        if (!selectedLesson?.currentPublishedVersionId || !schedSectionId || !schedStart || !schedEnd) {
            setError("Publish the lesson first and enter section, start time, and end time.");
            return;
        }
        setError(null);
        const startIso = new Date(schedStart).toISOString();
        const endIso = new Date(schedEnd).toISOString();
        try {
            const check = await apiRequest<typeof conflictInfo>("/api/v1/teacher/scheduling/conflicts/check", {
                method: "POST",
                body: { sectionId: schedSectionId, startsAt: startIso, endsAt: endIso }
            });
            setConflictInfo(check);
            if (!scheduleNow) return;

            await apiRequest(`/api/v1/teacher/lessons/${selectedLesson.lessonId}/schedules`, {
                method: "POST",
                body: {
                    lessonVersionId: selectedLesson.currentPublishedVersionId,
                    sectionId: schedSectionId,
                    startsAt: startIso,
                    endsAt: endIso
                }
            });
            setScheduleModalOpen(false);
            setNotice("Lesson scheduled onto section timetable.");
            await loadLessonDetail(selectedLesson.lessonId);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Scheduling check failed");
        }
    };

    const uniqueClasses = Array.from(
        new Map((context?.sections ?? []).map((s) => [s.classId, { classId: s.classId, className: s.className }])).values()
    );
    const uniqueSubjects = Array.from(
        new Map((context?.subjects ?? []).map((s) => [s.subjectId, { subjectId: s.subjectId, subjectName: s.subjectName }])).values()
    );

    return (
        <div className="stack-lg">
            {error ? <ErrorBanner message={error} /> : null}
            {notice ? (
                <div role="status" className="card" style={{ backgroundColor: "var(--status-success-bg)", borderColor: "var(--status-success-border)", color: "var(--status-success-text)", padding: "12px 16px" }}>
                    {notice}
                </div>
            ) : null}

            {/* Top Search & Action Bar */}
            <section className="card">
                <div className="row-between" style={{ flexWrap: "wrap", gap: "10px" }}>
                    <div className="row-wrap" style={{ gap: "8px" }}>
                        <input
                            type="search"
                            aria-label="Search lessons"
                            className="input"
                            placeholder="Search lesson title..."
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            style={{ width: "240px" }}
                        />
                        <select
                            aria-label="Filter lessons by version status"
                            className="select"
                            value={versionStatusFilter}
                            onChange={(e) => {
                                setVersionStatusFilter(e.target.value);
                                setPage(1);
                            }}
                            style={{ width: "auto" }}
                        >
                            <option value="ALL">All Versions</option>
                            <option value="DRAFT">Has Draft</option>
                            <option value="PUBLISHED">Published</option>
                        </select>
                    </div>
                    <button type="button" className="btn btn-accent" onClick={() => setCreateOpen(true)}>
                        <Plus size={16} /> New Lesson
                    </button>
                </div>
            </section>

            <div className="dashboard-main-grid" style={{ gridTemplateColumns: "minmax(280px, 1fr) minmax(0, 1.85fr)" }}>
                {/* Lesson List */}
                <section className="card">
                    <div className="card-header">
                        <h2 className="card-title">My Lessons</h2>
                    </div>
                    {loadingList ? (
                        <LoadingSkeleton rows={4} height={24} />
                    ) : lessons.length === 0 ? (
                        <EmptyState
                            icon={<BookOpen size={18} />}
                            title="No lessons created yet"
                            description="Start authoring your first structured 5-stage lesson in Teaching Studio."
                            action={
                                <button type="button" className="btn btn-primary btn-sm" onClick={() => setCreateOpen(true)}>
                                    Create Lesson
                                </button>
                            }
                        />
                    ) : (
                        <div className="stack-sm">
                            {lessons.map((l) => {
                                const isSel = selectedLesson?.lessonId === l.lessonId;
                                return (
                                    <button
                                        key={l.lessonId}
                                        type="button"
                                        onClick={() => navigate(`/teacher/studio/lessons/${l.lessonId}`)}
                                        style={{
                                            textAlign: "left",
                                            padding: "12px",
                                            borderRadius: "var(--radius-sm)",
                                            border: isSel ? "2px solid var(--brand-navy)" : "1px solid var(--border-subtle)",
                                            backgroundColor: isSel ? "var(--brand-surface-elevated)" : "var(--brand-cream-soft)"
                                        }}
                                    >
                                        <div className="row-between">
                                            <strong style={{ fontSize: "0.93rem" }}>{l.title}</strong>
                                            <StatusBadge status={l.currentPublishedVersionId ? "PUBLISHED" : "DRAFT"} />
                                        </div>
                                        <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "3px" }}>
                                            {l.className} · {l.subjectName} · Updated {formatDate(l.updatedAt)}
                                        </div>
                                    </button>
                                );
                            })}
                            {pagination ? (
                                <PaginationControls page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} onPageChange={setPage} />
                            ) : null}
                        </div>
                    )}
                </section>

                {/* Lesson Detail & Builder */}
                <section className="card">
                    {loadingDetail ? (
                        <LoadingSkeleton rows={6} height={24} />
                    ) : !selectedLesson ? (
                        <EmptyState
                            title="Select or create a lesson"
                            description="Choose a lesson from the list to edit stages, validate readiness, preview Student Mode, publish, or schedule."
                        />
                    ) : (
                        <div className="stack-md">
                            <div className="row-between" style={{ flexWrap: "wrap", gap: "10px" }}>
                                <div>
                                    <div className="row-wrap" style={{ gap: "6px" }}>
                                        <StatusBadge status={selectedLesson.status} />
                                        <span className="badge badge-neutral">
                                            {selectedLesson.className} · {selectedLesson.subjectName}
                                        </span>
                                        {lockToken ? <span className="badge badge-success"><Lock size={11} /> Edit Lock Held</span> : null}
                                    </div>
                                    <h2 className="card-title" style={{ marginTop: "6px", fontSize: "1.2rem" }}>{selectedLesson.title}</h2>
                                </div>
                                <div className="row-wrap" style={{ gap: "6px" }}>
                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handlePreview("student")}>
                                        <Eye size={14} /> Student Preview
                                    </button>
                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleCloneLesson()}>
                                        <Copy size={14} /> Clone
                                    </button>
                                    {lockToken ? (
                                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void releaseLock()}>
                                            Unlock
                                        </button>
                                    ) : null}
                                    {selectedLesson.currentPublishedVersionId ? (
                                        <button type="button" className="btn btn-primary btn-sm" onClick={() => setScheduleModalOpen(true)}>
                                            <CalendarPlus size={14} /> Schedule Lesson
                                        </button>
                                    ) : null}
                                </div>
                            </div>

                            {selectedLesson.draft ? (
                                <>
                                    <div className="card-elevated stack-sm">
                                        <div className="row-between">
                                            <strong>Draft Metadata (Revision #{selectedLesson.draft.revisionNumber})</strong>
                                            <div className="row-wrap" style={{ gap: "6px" }}>
                                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleValidateAndPublish(false)}>
                                                    Validate
                                                </button>
                                                <button type="button" className="btn btn-accent btn-sm" onClick={() => void handleValidateAndPublish(true)}>
                                                    <Send size={13} /> Publish Version
                                                </button>
                                            </div>
                                        </div>
                                        <div className="grid-2">
                                            <input className="input" aria-label="Lesson title" value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} />
                                            <input className="input" aria-label="Lesson description" placeholder="Description" value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} />
                                        </div>
                                        <div>
                                            <button type="button" className="btn btn-primary btn-sm" onClick={() => void handleSaveMetadata()}>
                                                Save Metadata
                                            </button>
                                        </div>
                                    </div>

                                    {validationResult ? (
                                        <div className="card-elevated" style={{ borderColor: validationResult.issues?.length ? "var(--status-warning-border)" : "var(--status-success-border)" }}>
                                            <strong>Readiness Check:</strong>{" "}
                                            {validationResult.valid !== false && (!validationResult.issues || validationResult.issues.length === 0) ? (
                                                <span style={{ color: "var(--status-success-text)" }}><CheckCircle2 size={14} /> Ready to publish</span>
                                            ) : (
                                                <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "0.84rem" }}>
                                                    {(validationResult.issues ?? []).map((iss, i) => <li key={i}>{iss.message}</li>)}
                                                </ul>
                                            )}
                                        </div>
                                    ) : null}

                                    {/* Stages & Add Block */}
                                    <div className="stack-sm">
                                        <h3 style={{ margin: 0, fontSize: "0.98rem" }}>Instructional Stages</h3>
                                        {selectedLesson.draft.stages.map((st) => (
                                            <div key={st.id} className="card-elevated">
                                                <div className="row-between" style={{ marginBottom: "6px" }}>
                                                    <strong>{st.sortOrder}. {st.title}</strong>
                                                    <span className="badge badge-neutral">{st.blocks.length} blocks</span>
                                                </div>
                                                {st.blocks.length > 0 ? (
                                                    <div className="stack-sm">
                                                        {st.blocks.map((b) => (
                                                            <div key={b.id} style={{ padding: "8px 10px", backgroundColor: "var(--brand-cream-soft)", borderRadius: "var(--radius-xs)", fontSize: "0.84rem" }}>
                                                                <span className="badge badge-navy" style={{ marginRight: "8px" }}>{b.blockType}</span>
                                                                <strong>{b.title || "Untitled Block"}</strong>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>No blocks yet in this stage.</div>
                                                )}
                                            </div>
                                        ))}

                                        <form onSubmit={handleAddBlock} className="card-elevated stack-sm">
                                            <strong>Add Content Block</strong>
                                            <div className="grid-3">
                                                <select className="select" value={selectedStageId} onChange={(e) => setSelectedStageId(e.target.value)} aria-label="Target lesson stage">
                                                    {selectedLesson.draft.stages.map((st) => (
                                                        <option key={st.id} value={st.id}>{st.title}</option>
                                                    ))}
                                                </select>
                                                <select className="select" value={newBlockType} onChange={(e) => setNewBlockType(e.target.value)} aria-label="Block type">
                                                    <option value="TEXT">Text / Explanation</option>
                                                    <option value="EXTERNAL_LINK">Safe HTTPS Link</option>
                                                    <option value="DIAGRAM">Diagram</option>
                                                    <option value="KNOWLEDGE_CHECK">Knowledge Check</option>
                                                </select>
                                                <input className="input" placeholder="Block title" value={newBlockTitle} onChange={(e) => setNewBlockTitle(e.target.value)} required />
                                            </div>
                                            <textarea
                                                className="textarea"
                                                rows={2}
                                                placeholder={newBlockType === "EXTERNAL_LINK" ? "https://..." : "Block content or instructions..."}
                                                value={newBlockText}
                                                onChange={(e) => setNewBlockText(e.target.value)}
                                            />
                                            <div>
                                                <button type="submit" className="btn btn-primary btn-sm">Add Block to Stage</button>
                                            </div>
                                        </form>
                                    </div>
                                </>
                            ) : (
                                <div className="card-elevated">
                                    <strong>Published Version Active</strong>
                                    <p style={{ margin: "4px 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                                        Published versions are immutable (`v{selectedLesson.versions[0]?.versionNumber || 1}`). Restore a version or clone to create a new editable draft.
                                    </p>
                                </div>
                            )}

                            {schedulesList.length > 0 ? (
                                <div className="stack-sm">
                                    <h3 style={{ margin: 0, fontSize: "0.96rem" }}>Scheduled Sessions</h3>
                                    {schedulesList.map((s) => (
                                        <div key={s.scheduleId || s.id} className="row-between" style={{ padding: "8px 12px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)", fontSize: "0.84rem" }}>
                                            <span>{s.sectionName || "Section"} · {formatDate(s.startsAt)} {formatTime(s.startsAt)} – {formatTime(s.endsAt)}</span>
                                            <div className="row-wrap" style={{ gap: "6px" }}>
                                                <StatusBadge status={s.status || s.scheduleStatus || "SCHEDULED"} />
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-sm"
                                                    aria-label="Cancel schedule"
                                                    onClick={async () => {
                                                        await apiRequest(`/api/v1/teacher/lessons/${selectedLesson.lessonId}/schedules/${s.scheduleId || s.id}/cancel`, { method: "POST", body: {} });
                                                        await loadLessonDetail(selectedLesson.lessonId);
                                                    }}
                                                >
                                                    <Trash2 size={13} />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                    )}
                </section>
            </div>

            {/* Create Lesson Modal */}
            <ModalDialog open={createOpen} title="Create Teaching Studio Lesson" onClose={() => setCreateOpen(false)}>
                <form onSubmit={handleCreateLesson} className="stack-md">
                    <div className="grid-2">
                        <label className="field">
                            <span className="field-label">Academic Year</span>
                            <select className="select" value={newYearId} onChange={(e) => setNewYearId(e.target.value)} required>
                                {(context?.academicYears ?? []).map((ay) => (
                                    <option key={ay.id} value={ay.id}>{ay.name}</option>
                                ))}
                            </select>
                        </label>
                        <label className="field">
                            <span className="field-label">Class</span>
                            <select className="select" value={newClassId} onChange={(e) => setNewClassId(e.target.value)} required>
                                {uniqueClasses.map((c) => (
                                    <option key={c.classId} value={c.classId}>{c.className}</option>
                                ))}
                            </select>
                        </label>
                    </div>
                    <div className="grid-2">
                        <label className="field">
                            <span className="field-label">Subject</span>
                            <select className="select" value={newSubjectId} onChange={(e) => setNewSubjectId(e.target.value)} required>
                                {uniqueSubjects.map((s) => (
                                    <option key={s.subjectId} value={s.subjectId}>{s.subjectName}</option>
                                ))}
                            </select>
                        </label>
                        <label className="field">
                            <span className="field-label">Duration (Minutes)</span>
                            <input type="number" min={5} max={300} className="input" value={newDuration} onChange={(e) => setNewDuration(Number(e.target.value) || 45)} />
                        </label>
                    </div>
                    <label className="field">
                        <span className="field-label">Lesson Title</span>
                        <input className="input" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. Introduction to Fractions" required />
                    </label>
                    <label className="field">
                        <span className="field-label">Summary / Notes</span>
                        <textarea className="textarea" rows={2} value={newDescription} onChange={(e) => setNewDescription(e.target.value)} />
                    </label>
                    {uniqueSubjects.length === 0 ? (
                        <ErrorBanner title="Subject Assignment Required" message="Your teacher account does not have active subject assignments yet in teacher_subject_assignments." />
                    ) : null}
                    <div className="row-wrap" style={{ justifyContent: "flex-end" }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
                        <button type="submit" className="btn btn-primary" disabled={creating}>{creating ? "Creating..." : "Create Draft Lesson"}</button>
                    </div>
                </form>
            </ModalDialog>

            {/* Preview Modal */}
            <ModalDialog open={Boolean(previewData)} title={`Lesson Preview (${previewData?.mode || "student"} view)`} onClose={() => setPreviewData(null)} maxWidth="700px">
                {previewData ? (
                    <div className="stack-md">
                        {(previewData.stages ?? []).map((st) => (
                            <div key={st.id} className="card-elevated">
                                <strong style={{ fontSize: "0.98rem" }}>{st.title}</strong>
                                <div className="stack-sm" style={{ marginTop: "8px" }}>
                                    {(st.blocks ?? []).map((b) => (
                                        <div key={b.id} style={{ padding: "8px 10px", backgroundColor: "var(--brand-cream-soft)", borderRadius: "var(--radius-xs)" }}>
                                            <div style={{ fontWeight: 600 }}>{b.title} <StatusBadge status={b.blockType} /></div>
                                            {b.contentData?.text ? <p style={{ margin: "4px 0 0", fontSize: "0.86rem" }}>{String(b.contentData.text)}</p> : null}
                                            {b.contentData?.url ? <a href={String(b.contentData.url)} target="_blank" rel="noreferrer" style={{ color: "var(--brand-coral-text)", fontSize: "0.84rem" }}>{String(b.contentData.url)}</a> : null}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : null}
            </ModalDialog>

            {/* Schedule Modal */}
            <ModalDialog open={scheduleModalOpen} title="Schedule Published Lesson" onClose={() => setScheduleModalOpen(false)}>
                <div className="stack-md">
                    <label className="field">
                        <span className="field-label">Section</span>
                        <select className="select" value={schedSectionId} onChange={(e) => setSchedSectionId(e.target.value)}>
                            {(context?.sections ?? []).map((s) => (
                                <option key={s.sectionId} value={s.sectionId}>{s.className} {s.sectionName}</option>
                            ))}
                        </select>
                    </label>
                    <div className="grid-2">
                        <label className="field">
                            <span className="field-label">Starts At</span>
                            <input type="datetime-local" className="input" value={schedStart} onChange={(e) => setSchedStart(e.target.value)} />
                        </label>
                        <label className="field">
                            <span className="field-label">Ends At</span>
                            <input type="datetime-local" className="input" value={schedEnd} onChange={(e) => setSchedEnd(e.target.value)} />
                        </label>
                    </div>
                    {conflictInfo ? (
                        <div className="card-elevated" style={{ borderColor: conflictInfo.hasConflict ? "var(--status-danger-border)" : "var(--status-success-border)" }}>
                            {conflictInfo.hasConflict
                                ? `Schedule conflict detected (${conflictInfo.conflictingOccurrences.length} overlapping slots, ${conflictInfo.blockingCalendarEvents.length} blocking holidays).`
                                : "No conflicts or holidays detected for this slot."}
                        </div>
                    ) : null}
                    <div className="row-wrap" style={{ justifyContent: "flex-end" }}>
                        <button type="button" className="btn btn-secondary" onClick={() => void handleCheckConflictAndSchedule(false)}>Check Conflicts</button>
                        <button type="button" className="btn btn-primary" onClick={() => void handleCheckConflictAndSchedule(true)}>Confirm Schedule</button>
                    </div>
                </div>
            </ModalDialog>
        </div>
    );
}
