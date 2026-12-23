import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { EmptyState, ErrorBanner, LoadingSkeleton, StatusBadge } from "../../../shared/components/StateViews";
import { courseAdminApi, type CourseItem, type ReferenceData, type TeacherCourseAssignment } from "../api/course-admin.api";
import { courseAdminPlatformApi } from "../api/course-admin-platform.api";

export function CourseTeacherAssignmentsPage() {
    const [items, setItems] = useState<TeacherCourseAssignment[]>([]);
    const [courses, setCourses] = useState<CourseItem[]>([]);
    const [refs, setRefs] = useState<ReferenceData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [form, setForm] = useState({ teacherId: "", courseId: "" });
    const [selectedSectionIds, setSelectedSectionIds] = useState<string[]>([]);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [list, courseRes, refRes] = await Promise.all([
                courseAdminApi.listTeacherAssignments({ limit: 100 }),
                courseAdminApi.listCourses({ limit: 100 }),
                courseAdminApi.getReferenceData()
            ]);
            setItems(list.items);
            setCourses(courseRes.items);
            setRefs(refRes);
            if (refRes.teachers[0]) setForm((p) => ({ ...p, teacherId: p.teacherId || refRes.teachers[0].id }));
            if (courseRes.items[0]) setForm((p) => ({ ...p, courseId: p.courseId || courseRes.items[0].id }));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load teacher assignments.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const handleAssign = async (e: React.FormEvent) => {
        e.preventDefault();
        if (selectedSectionIds.length === 0) {
            setError("Select at least one section to assign.");
            return;
        }
        setError(null);
        setNotice(null);
        try {
            const res = await courseAdminPlatformApi.bulkAssignTeacher({
                teacherId: form.teacherId,
                courseId: form.courseId,
                sectionIds: selectedSectionIds
            });
            setNotice(`Assigned ${res.created.length} section(s)${res.skipped.length > 0 ? ` (${res.skipped.length} reactivated/existing)` : ""}.`);
            setSelectedSectionIds([]);
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to assign teacher.");
        }
    };

    const toggleSection = (id: string) => {
        setSelectedSectionIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
    };

    const toggleActive = async (a: TeacherCourseAssignment) => {
        setError(null);
        try {
            await courseAdminApi.updateTeacherAssignment(a.id, { isActive: !a.isActive });
            setNotice(`Assignment ${a.isActive ? "deactivated" : "activated"}.`);
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update assignment.");
        }
    };

    return (
        <div className="stack-lg">
            <form onSubmit={(e) => void handleAssign(e)} className="card stack-md">
                <div className="row-wrap" style={{ gap: "10px", alignItems: "flex-end" }}>
                    <label className="field" style={{ flex: 1, minWidth: "200px" }}>
                        <span className="field-label">Teacher</span>
                        <select className="input" required value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })}>
                            {(refs?.teachers ?? []).map((t) => <option key={t.id} value={t.id}>{t.name} ({t.email})</option>)}
                        </select>
                    </label>
                    <label className="field" style={{ flex: 1, minWidth: "180px" }}>
                        <span className="field-label">Subject / Course</span>
                        <select className="input" required value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
                            {courses.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
                        </select>
                    </label>
                    <button type="submit" className="btn btn-primary"><Plus size={15} /> Assign Selected Sections ({selectedSectionIds.length})</button>
                </div>
                <div className="stack-xs">
                    <span className="field-label">Select One or More Sections</span>
                    <div className="row-wrap" style={{ gap: "8px", maxHeight: "140px", overflowY: "auto" }}>
                        {(refs?.sections ?? []).map((s) => (
                            <label key={s.id} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "6px 10px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)", fontSize: "0.84rem", cursor: "pointer", background: selectedSectionIds.includes(s.id) ? "var(--brand-cream)" : "var(--surface-card)" }}>
                                <input type="checkbox" checked={selectedSectionIds.includes(s.id)} onChange={() => toggleSection(s.id)} />
                                {s.className} - Sec {s.name}
                            </label>
                        ))}
                    </div>
                </div>
            </form>

            {notice ? <div className="card" style={{ borderLeft: "4px solid var(--status-success-text)", padding: "12px 16px" }} role="status">{notice}</div> : null}
            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

            <div className="card">
                {loading ? (
                    <LoadingSkeleton rows={6} height={26} />
                ) : items.length === 0 ? (
                    <EmptyState title="No teacher course assignments yet" description="Use the form above to assign teachers to courses and sections." />
                ) : (
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead>
                                <tr><th>Teacher</th><th>Course</th><th>Section</th><th>Academic Year</th><th>Status</th><th>Actions</th></tr>
                            </thead>
                            <tbody>
                                {items.map((a) => (
                                    <tr key={a.id}>
                                        <td><strong>{a.teacherName}</strong><div className="text-muted" style={{ fontSize: "0.78rem" }}>{a.teacherEmail}</div></td>
                                        <td>{a.courseName} <span className="text-muted">({a.courseCode})</span></td>
                                        <td>{a.className} - {a.sectionName}</td>
                                        <td>{a.academicYearName}</td>
                                        <td><StatusBadge status={a.isActive ? "ACTIVE" : "INACTIVE"} /></td>
                                        <td>
                                            <div className="row-wrap" style={{ gap: "6px" }}>
                                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => void toggleActive(a)}>
                                                    {a.isActive ? "Deactivate" : "Activate"}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-sm"
                                                    onClick={() => void courseAdminApi.deleteTeacherAssignment(a.id).then(() => { setNotice("Assignment removed."); void load(); }).catch((e) => setError(e.message))}
                                                    aria-label={`Remove ${a.teacherName} from ${a.courseName}`}
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
