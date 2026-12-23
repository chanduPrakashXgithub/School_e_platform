import React, { useCallback, useEffect, useState } from "react";
import { Archive, Plus, Search, Upload } from "lucide-react";
import { EmptyState, ErrorBanner, LoadingSkeleton, ModalDialog, PaginationControls, StatusBadge } from "../../../shared/components/StateViews";
import { courseAdminApi, type CourseItem, type CourseLessonItem, type PaginationMeta, type ReferenceData } from "../api/course-admin.api";

export function CourseLessonsPage() {
    const [items, setItems] = useState<CourseLessonItem[]>([]);
    const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1, hasNextPage: false, hasPreviousPage: false });
    const [courses, setCourses] = useState<CourseItem[]>([]);
    const [refs, setRefs] = useState<ReferenceData | null>(null);
    const [search, setSearch] = useState("");
    const [courseFilter, setCourseFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const [createOpen, setCreateOpen] = useState(false);
    const [form, setForm] = useState({ courseId: "", classId: "", title: "", description: "", durationMinutes: 45, initialStageTitle: "Introduction & Overview" });
    const [activeLesson, setActiveLesson] = useState<CourseLessonItem | null>(null);
    const [stageTitle, setStageTitle] = useState("");

    const load = useCallback(async (page = 1) => {
        setLoading(true);
        setError(null);
        try {
            const [res, courseRes, refRes] = await Promise.all([
                courseAdminApi.listLessons({
                    courseId: courseFilter || undefined,
                    status: statusFilter,
                    search: search.trim() || undefined,
                    page,
                    limit: 15
                }),
                courseAdminApi.listCourses({ limit: 100 }),
                courseAdminApi.getReferenceData()
            ]);
            setItems(res.items);
            setPagination(res.pagination);
            setCourses(courseRes.items);
            setRefs(refRes);
            if (courseRes.items[0]) setForm((p) => ({ ...p, courseId: p.courseId || courseRes.items[0].id }));
            if (refRes.classes[0]) setForm((p) => ({ ...p, classId: p.classId || refRes.classes[0].id }));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load lessons.");
        } finally {
            setLoading(false);
        }
    }, [courseFilter, statusFilter, search]);

    useEffect(() => {
        void load(1);
    }, [load]);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        try {
            await courseAdminApi.createLesson({
                courseId: form.courseId,
                classId: form.classId,
                title: form.title.trim(),
                description: form.description.trim() || null,
                durationMinutes: Number(form.durationMinutes),
                initialStageTitle: form.initialStageTitle.trim() || "Introduction"
            });
            setCreateOpen(false);
            setForm((p) => ({ ...p, title: "", description: "" }));
            setNotice("Draft lesson created.");
            await load(1);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create lesson.");
        }
    };

    const openDetail = async (lessonId: string) => {
        setError(null);
        try {
            setActiveLesson(await courseAdminApi.getLessonDetail(lessonId));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load lesson details.");
        }
    };

    const handleAddStage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeLesson || !stageTitle.trim()) return;
        setError(null);
        try {
            const updated = await courseAdminApi.addLessonStage(activeLesson.id, { title: stageTitle.trim() });
            setActiveLesson(updated);
            setStageTitle("");
            setNotice("Stage added to draft.");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to add stage.");
        }
    };

    return (
        <div className="stack-lg">
            <div className="card row-wrap" style={{ justifyContent: "space-between", gap: "10px" }}>
                <div className="row-wrap" style={{ gap: "10px", flex: 1 }}>
                    <div style={{ position: "relative", minWidth: "200px", maxWidth: "300px", flex: 1 }}>
                        <Search size={15} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                        <input className="input" style={{ paddingLeft: "32px" }} placeholder="Search lessons..." value={search} onChange={(e) => setSearch(e.target.value)} />
                    </div>
                    <select className="input" style={{ width: "auto" }} value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
                        <option value="">All Courses</option>
                        {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <select className="input" style={{ width: "auto" }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                        <option value="ALL">All Statuses</option>
                        <option value="PUBLISHED">Published</option>
                        <option value="DRAFT">Draft</option>
                        <option value="ARCHIVED">Archived</option>
                    </select>
                </div>
                <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
                    <Plus size={16} /> New Lesson
                </button>
            </div>

            {notice ? <div className="card" style={{ borderLeft: "4px solid var(--status-success-text)", padding: "12px 16px" }} role="status">{notice}</div> : null}
            {error ? <ErrorBanner message={error} onRetry={() => void load(pagination.page)} /> : null}

            <div className="card stack-md">
                {loading ? (
                    <LoadingSkeleton rows={6} height={28} />
                ) : items.length === 0 ? (
                    <EmptyState title="No lessons found" description="Create a lesson to begin authoring structured learning content." />
                ) : (
                    <>
                        <div className="table-wrap">
                            <table className="data-table">
                                <thead>
                                    <tr><th>Lesson</th><th>Course</th><th>Class</th><th>Status</th><th>Author</th><th>Completions</th><th>Actions</th></tr>
                                </thead>
                                <tbody>
                                    {items.map((l) => (
                                        <tr key={l.id}>
                                            <td><strong>{l.title}</strong></td>
                                            <td>{l.courseName}</td>
                                            <td>{l.className}</td>
                                            <td><StatusBadge status={l.status === "ARCHIVED" ? "ARCHIVED" : l.isPublished ? "PUBLISHED" : "DRAFT"} /></td>
                                            <td>{l.createdByName || "—"}</td>
                                            <td>{l.studentCompletions ?? 0}</td>
                                            <td>
                                                <div className="row-wrap" style={{ gap: "6px" }}>
                                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => void openDetail(l.id)}>Inspect</button>
                                                    {!l.isPublished && l.currentDraftVersionId ? (
                                                        <button
                                                            type="button"
                                                            className="btn btn-primary btn-sm"
                                                            onClick={() => void courseAdminApi.publishLesson(l.id).then(() => { setNotice("Lesson published."); void load(pagination.page); }).catch((e) => setError(e.message))}
                                                        >
                                                            <Upload size={13} /> Publish
                                                        </button>
                                                    ) : null}
                                                    {l.status !== "ARCHIVED" ? (
                                                        <button
                                                            type="button"
                                                            className="btn btn-ghost btn-sm"
                                                            onClick={() => void courseAdminApi.archiveLesson(l.id).then(() => { setNotice("Lesson archived."); void load(pagination.page); }).catch((e) => setError(e.message))}
                                                            title="Archive lesson"
                                                        >
                                                            <Archive size={14} />
                                                        </button>
                                                    ) : null}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <PaginationControls page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} onPageChange={(p) => void load(p)} />
                    </>
                )}
            </div>

            <ModalDialog open={createOpen} title="Create Course Lesson" onClose={() => setCreateOpen(false)}>
                    <form onSubmit={(e) => void handleCreate(e)} className="stack-md">
                        <div className="grid-2">
                            <label className="field">
                                <span className="field-label">Course</span>
                                <select className="input" required value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
                                    {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </label>
                            <label className="field">
                                <span className="field-label">Class</span>
                                <select className="input" required value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
                                    {(refs?.classes ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </label>
                        </div>
                        <label className="field">
                            <span className="field-label">Lesson Title</span>
                            <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                        </label>
                        <label className="field">
                            <span className="field-label">Description</span>
                            <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                        </label>
                        <div className="grid-2">
                            <label className="field">
                                <span className="field-label">Duration (minutes)</span>
                                <input className="input" type="number" min={5} max={300} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
                            </label>
                            <label className="field">
                                <span className="field-label">Initial Stage</span>
                                <input className="input" value={form.initialStageTitle} onChange={(e) => setForm({ ...form, initialStageTitle: e.target.value })} />
                            </label>
                        </div>
                        <div className="row-wrap" style={{ justifyContent: "flex-end", gap: "8px" }}>
                            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
                            <button type="submit" className="btn btn-primary">Create Lesson</button>
                        </div>
                    </form>
                </ModalDialog>

            <ModalDialog open={Boolean(activeLesson)} title={activeLesson ? `Lesson: ${activeLesson.title}` : "Lesson"} onClose={() => setActiveLesson(null)}>
                {activeLesson ? (
                    <div className="stack-md">
                        <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                            <span className="text-muted">{activeLesson.courseName} · {activeLesson.className}</span>
                            <StatusBadge status={activeLesson.isPublished ? "PUBLISHED" : "DRAFT"} />
                        </div>
                        <div className="stack-sm">
                            {(activeLesson.stages ?? []).map((st) => (
                                <div key={st.id} style={{ padding: "10px 12px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)" }}>
                                    <strong>{st.sortOrder}. {st.title}</strong>
                                    <div className="text-muted" style={{ fontSize: "0.78rem" }}>{st.stageType} · {st.estimatedDurationMinutes} min · {st.blocks.length} block(s)</div>
                                </div>
                            ))}
                        </div>
                        {activeLesson.currentDraftVersionId ? (
                            <form onSubmit={(e) => void handleAddStage(e)} className="row-wrap" style={{ gap: "8px" }}>
                                <input className="input" style={{ flex: 1 }} placeholder="New stage title..." value={stageTitle} onChange={(e) => setStageTitle(e.target.value)} />
                                <button type="submit" className="btn btn-secondary btn-sm">Add Stage</button>
                                <button type="button" className="btn btn-primary btn-sm" onClick={() => void courseAdminApi.publishLesson(activeLesson.id).then((u) => { setActiveLesson(u); setNotice("Lesson published."); void load(pagination.page); }).catch((e) => setError(e.message))}>
                                    Publish
                                </button>
                            </form>
                        ) : (
                            <div className="text-muted" style={{ fontSize: "0.85rem" }}>This lesson is published and immutable for student delivery.</div>
                        )}
                    </div>
                ) : null}
            </ModalDialog>
        </div>
    );
}
