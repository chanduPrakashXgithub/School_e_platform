import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Archive, Eye, Plus, Search } from "lucide-react";
import { EmptyState, ErrorBanner, LoadingSkeleton, ModalDialog, PaginationControls, StatusBadge } from "../../../shared/components/StateViews";
import { courseAdminApi, type CourseItem, type PaginationMeta } from "../api/course-admin.api";

export function CourseManagementPage() {
    const [items, setItems] = useState<CourseItem[]>([]);
    const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1, hasNextPage: false, hasPreviousPage: false });
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const [modalOpen, setModalOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({
        name: "",
        code: "",
        category: "STEM",
        description: "",
        status: "DRAFT" as "DRAFT" | "PUBLISHED",
        visibility: "SCHOOL" as "PRIVATE" | "SCHOOL" | "ALL_CLASSES"
    });

    const load = useCallback(async (page = 1) => {
        setLoading(true);
        setError(null);
        try {
            const res = await courseAdminApi.listCourses({
                search: search.trim() || undefined,
                status: statusFilter,
                page,
                limit: 15
            });
            setItems(res.items);
            setPagination(res.pagination);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load courses.");
        } finally {
            setLoading(false);
        }
    }, [search, statusFilter]);

    useEffect(() => {
        void load(1);
    }, [load]);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.name.trim() || !form.code.trim()) {
            setError("Course name and code are required.");
            return;
        }
        setSaving(true);
        setError(null);
        try {
            await courseAdminApi.createCourse({
                name: form.name.trim(),
                code: form.code.trim().toUpperCase(),
                category: form.category.trim() || null,
                description: form.description.trim() || null,
                status: form.status,
                visibility: form.visibility
            });
            setModalOpen(false);
            setForm({ name: "", code: "", category: "STEM", description: "", status: "DRAFT", visibility: "SCHOOL" });
            setNotice("Course created successfully.");
            await load(1);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create course.");
        } finally {
            setSaving(false);
        }
    };

    const runStatusAction = async (courseId: string, action: "publish" | "unpublish" | "archive") => {
        setError(null);
        setNotice(null);
        try {
            if (action === "publish") await courseAdminApi.publishCourse(courseId);
            if (action === "unpublish") await courseAdminApi.unpublishCourse(courseId);
            if (action === "archive") await courseAdminApi.archiveCourse(courseId);
            setNotice(`Course ${action === "publish" ? "published" : action === "unpublish" ? "moved to draft" : "archived"}.`);
            await load(pagination.page);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update course status.");
        }
    };

    return (
        <div className="stack-lg">
            <div className="card row-wrap" style={{ justifyContent: "space-between", gap: "12px" }}>
                <div className="row-wrap" style={{ gap: "10px", flex: 1 }}>
                    <div style={{ position: "relative", minWidth: "220px", flex: "1 1 240px", maxWidth: "340px" }}>
                        <Search size={15} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                        <input
                            className="input"
                            style={{ paddingLeft: "32px" }}
                            placeholder="Search courses by name or code..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <select className="input" style={{ width: "auto" }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
                        <option value="ALL">All Statuses</option>
                        <option value="PUBLISHED">Published</option>
                        <option value="DRAFT">Draft</option>
                        <option value="ARCHIVED">Archived</option>
                    </select>
                </div>
                <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
                    <Plus size={16} /> Create Course
                </button>
            </div>

            {notice ? <div className="card" style={{ borderLeft: "4px solid var(--status-success-text)", padding: "12px 16px" }} role="status">{notice}</div> : null}
            {error ? <ErrorBanner message={error} onRetry={() => void load(pagination.page)} /> : null}

            <div className="card stack-md">
                {loading ? (
                    <LoadingSkeleton rows={6} height={28} />
                ) : items.length === 0 ? (
                    <EmptyState title="No courses match your filters" description="Create a new course or clear your search criteria." />
                ) : (
                    <>
                        <div className="table-wrap">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Course</th>
                                        <th>Category</th>
                                        <th>Visibility</th>
                                        <th>Status</th>
                                        <th>Modules / Chapters</th>
                                        <th>Lessons (Pub.)</th>
                                        <th>Teachers</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((course) => (
                                        <tr key={course.id}>
                                            <td>
                                                <Link to={`/course-admin/courses/${course.id}`} style={{ fontWeight: 600, color: "var(--brand-navy)" }}>
                                                    {course.name}
                                                </Link>
                                                <div className="text-muted" style={{ fontSize: "0.78rem" }}>{course.code}</div>
                                            </td>
                                            <td>{course.category || "—"}</td>
                                            <td>{course.visibility}</td>
                                            <td><StatusBadge status={course.status} /></td>
                                            <td>{course.unitCount ?? 0} / {course.chapterCount ?? 0}</td>
                                            <td>{course.lessonCount ?? 0} ({course.publishedLessonCount ?? 0})</td>
                                            <td>{course.teacherCount ?? 0}</td>
                                            <td>
                                                <div className="row-wrap" style={{ gap: "6px" }}>
                                                    <Link to={`/course-admin/courses/${course.id}`} className="btn btn-secondary btn-sm">
                                                        <Eye size={13} /> Manage
                                                    </Link>
                                                    {course.status !== "PUBLISHED" ? (
                                                        <button type="button" className="btn btn-primary btn-sm" onClick={() => void runStatusAction(course.id, "publish")}>
                                                            Publish
                                                        </button>
                                                    ) : (
                                                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void runStatusAction(course.id, "unpublish")}>
                                                            Unpublish
                                                        </button>
                                                    )}
                                                    {course.status !== "ARCHIVED" ? (
                                                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void runStatusAction(course.id, "archive")} title="Archive course">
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
                        <PaginationControls
                            page={pagination.page}
                            totalPages={pagination.totalPages}
                            total={pagination.total}
                            onPageChange={(p) => void load(p)}
                        />
                    </>
                )}
            </div>

            <ModalDialog open={modalOpen} title="Create New Course" onClose={() => setModalOpen(false)}>
                    <form onSubmit={(e) => void handleCreate(e)} className="stack-md">
                        <label className="field">
                            <span className="field-label">Course Name</span>
                            <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Environmental Science" />
                        </label>
                        <div className="grid-2">
                            <label className="field">
                                <span className="field-label">Course Code</span>
                                <input className="input" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="e.g. EVS-101" />
                            </label>
                            <label className="field">
                                <span className="field-label">Category</span>
                                <input className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="STEM, Languages, Humanities..." />
                            </label>
                        </div>
                        <label className="field">
                            <span className="field-label">Description</span>
                            <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Course scope and learning goals..." />
                        </label>
                        <div className="grid-2">
                            <label className="field">
                                <span className="field-label">Initial Status</span>
                                <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as "DRAFT" | "PUBLISHED" })}>
                                    <option value="DRAFT">Draft</option>
                                    <option value="PUBLISHED">Published</option>
                                </select>
                            </label>
                            <label className="field">
                                <span className="field-label">Visibility</span>
                                <select className="input" value={form.visibility} onChange={(e) => setForm({ ...form, visibility: e.target.value as "PRIVATE" | "SCHOOL" | "ALL_CLASSES" })}>
                                    <option value="SCHOOL">School</option>
                                    <option value="ALL_CLASSES">All Classes</option>
                                    <option value="PRIVATE">Private (Draft)</option>
                                </select>
                            </label>
                        </div>
                        <div className="row-wrap" style={{ justifyContent: "flex-end", gap: "8px" }}>
                            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Creating..." : "Create Course"}</button>
                        </div>
                    </form>
                </ModalDialog>
        </div>
    );
}
