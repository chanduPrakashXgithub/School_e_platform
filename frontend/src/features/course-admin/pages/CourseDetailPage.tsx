import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { EmptyState, ErrorBanner, LoadingSkeleton, StatusBadge } from "../../../shared/components/StateViews";
import {
    courseAdminApi,
    type CourseItem,
    type CourseLessonItem,
    type CurriculumUnit,
    type ReferenceData,
    type TeacherCourseAssignment
} from "../api/course-admin.api";

export function CourseDetailPage() {
    const { courseId = "" } = useParams();
    const [course, setCourse] = useState<CourseItem | null>(null);
    const [curriculum, setCurriculum] = useState<CurriculumUnit[]>([]);
    const [assignments, setAssignments] = useState<TeacherCourseAssignment[]>([]);
    const [lessons, setLessons] = useState<CourseLessonItem[]>([]);
    const [refs, setRefs] = useState<ReferenceData | null>(null);
    const [tab, setTab] = useState<"curriculum" | "lessons" | "teachers" | "settings">("curriculum");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const [editForm, setEditForm] = useState({ name: "", code: "", category: "", description: "", visibility: "SCHOOL" as "PRIVATE" | "SCHOOL" | "ALL_CLASSES" });
    const [unitForm, setUnitForm] = useState({ classId: "", title: "", code: "" });
    const [chapterDrafts, setChapterDrafts] = useState<Record<string, string>>({});
    const [topicDrafts, setTopicDrafts] = useState<Record<string, string>>({});
    const [lessonForm, setLessonForm] = useState({ classId: "", title: "", description: "" });
    const [assignForm, setAssignForm] = useState({ teacherId: "", sectionId: "" });

    const load = useCallback(async () => {
        if (!courseId) return;
        setLoading(true);
        setError(null);
        try {
            const [detail, refData] = await Promise.all([
                courseAdminApi.getCourseDetail(courseId),
                courseAdminApi.getReferenceData()
            ]);
            setCourse(detail.course);
            setCurriculum(detail.curriculum);
            setAssignments(detail.teacherAssignments);
            setLessons(detail.lessons);
            setRefs(refData);
            setEditForm({
                name: detail.course.name,
                code: detail.course.code,
                category: detail.course.category || "",
                description: detail.course.description || "",
                visibility: detail.course.visibility
            });
            if (refData.classes[0]) {
                setUnitForm((p) => ({ ...p, classId: p.classId || refData.classes[0].id }));
                setLessonForm((p) => ({ ...p, classId: p.classId || refData.classes[0].id }));
            }
            if (refData.teachers[0]) {
                setAssignForm((p) => ({ ...p, teacherId: p.teacherId || refData.teachers[0].id }));
            }
            if (refData.sections[0]) {
                setAssignForm((p) => ({ ...p, sectionId: p.sectionId || refData.sections[0].id }));
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load course details.");
        } finally {
            setLoading(false);
        }
    }, [courseId]);

    useEffect(() => {
        void load();
    }, [load]);

    const handleSaveMetadata = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        try {
            await courseAdminApi.updateCourse(courseId, {
                name: editForm.name.trim(),
                code: editForm.code.trim().toUpperCase(),
                category: editForm.category.trim() || null,
                description: editForm.description.trim() || null,
                visibility: editForm.visibility
            });
            setNotice("Course settings updated.");
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update course.");
        }
    };

    const handleAddUnit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!unitForm.title.trim() || !unitForm.classId) return;
        setError(null);
        try {
            await courseAdminApi.createUnit(courseId, {
                classId: unitForm.classId,
                title: unitForm.title.trim(),
                code: unitForm.code.trim() || null,
                displayOrder: curriculum.length + 1
            });
            setUnitForm((p) => ({ ...p, title: "", code: "" }));
            setNotice("Module/Unit added.");
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create module.");
        }
    };

    const handleAddChapter = async (unitId: string) => {
        const title = (chapterDrafts[unitId] || "").trim();
        if (!title) return;
        setError(null);
        try {
            await courseAdminApi.createChapter(unitId, { title });
            setChapterDrafts((p) => ({ ...p, [unitId]: "" }));
            setNotice("Chapter added.");
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to add chapter.");
        }
    };

    const handleAddTopic = async (chapterId: string) => {
        const title = (topicDrafts[chapterId] || "").trim();
        if (!title) return;
        setError(null);
        try {
            await courseAdminApi.createTopic(chapterId, { title });
            setTopicDrafts((p) => ({ ...p, [chapterId]: "" }));
            setNotice("Topic added.");
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to add topic.");
        }
    };

    const handleCreateLesson = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!lessonForm.title.trim() || !lessonForm.classId) return;
        setError(null);
        try {
            await courseAdminApi.createLesson({
                courseId,
                classId: lessonForm.classId,
                title: lessonForm.title.trim(),
                description: lessonForm.description.trim() || null
            });
            setLessonForm((p) => ({ ...p, title: "", description: "" }));
            setNotice("Draft lesson created.");
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create lesson.");
        }
    };

    const handleAssignTeacher = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!assignForm.teacherId || !assignForm.sectionId) return;
        setError(null);
        try {
            await courseAdminApi.createTeacherAssignment({
                courseId,
                teacherId: assignForm.teacherId,
                sectionId: assignForm.sectionId
            });
            setNotice("Teacher assigned to course section.");
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to assign teacher.");
        }
    };

    if (loading) {
        return <div className="card"><LoadingSkeleton rows={6} height={26} /></div>;
    }

    if (!course) {
        return <ErrorBanner message={error || "Course not found"} onRetry={() => void load()} />;
    }

    return (
        <div className="stack-lg">
            <div className="card row-wrap" style={{ justifyContent: "space-between", gap: "12px" }}>
                <div>
                    <Link to="/course-admin/courses" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0, marginBottom: "6px" }}>
                        <ArrowLeft size={14} /> Back to Courses
                    </Link>
                    <h1 className="page-title" style={{ margin: 0 }}>{course.name} <span className="text-muted" style={{ fontSize: "1rem", fontWeight: 500 }}>({course.code})</span></h1>
                    <p className="text-muted" style={{ margin: "4px 0 0" }}>{course.description || "No description provided."}</p>
                </div>
                <div className="row-wrap" style={{ gap: "8px" }}>
                    <StatusBadge status={course.status} />
                    {course.status !== "PUBLISHED" ? (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => void courseAdminApi.publishCourse(courseId).then(load)}>
                            Publish Course
                        </button>
                    ) : (
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void courseAdminApi.unpublishCourse(courseId).then(load)}>
                            Unpublish
                        </button>
                    )}
                </div>
            </div>

            {notice ? <div className="card" style={{ borderLeft: "4px solid var(--status-success-text)", padding: "12px 16px" }} role="status">{notice}</div> : null}
            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

            <div className="row-wrap" style={{ gap: "8px" }}>
                {(["curriculum", "lessons", "teachers", "settings"] as const).map((t) => (
                    <button
                        key={t}
                        type="button"
                        className={`btn ${tab === t ? "btn-primary" : "btn-secondary"} btn-sm`}
                        onClick={() => setTab(t)}
                    >
                        {t === "curriculum" ? `Curriculum (${curriculum.length})` : t === "lessons" ? `Lessons (${lessons.length})` : t === "teachers" ? `Teachers (${assignments.length})` : "Course Settings"}
                    </button>
                ))}
            </div>

            {tab === "curriculum" ? (
                <div className="stack-md">
                    <form onSubmit={(e) => void handleAddUnit(e)} className="card row-wrap" style={{ gap: "10px", alignItems: "flex-end" }}>
                        <label className="field" style={{ minWidth: "160px" }}>
                            <span className="field-label">Class</span>
                            <select className="input" value={unitForm.classId} onChange={(e) => setUnitForm({ ...unitForm, classId: e.target.value })}>
                                {(refs?.classes ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </label>
                        <label className="field" style={{ flex: 1, minWidth: "200px" }}>
                            <span className="field-label">New Module / Unit Title</span>
                            <input className="input" required value={unitForm.title} onChange={(e) => setUnitForm({ ...unitForm, title: e.target.value })} placeholder="e.g. Unit 1: Foundations" />
                        </label>
                        <label className="field" style={{ width: "130px" }}>
                            <span className="field-label">Code</span>
                            <input className="input" value={unitForm.code} onChange={(e) => setUnitForm({ ...unitForm, code: e.target.value })} placeholder="U1" />
                        </label>
                        <button type="submit" className="btn btn-primary"><Plus size={15} /> Add Module</button>
                    </form>

                    {curriculum.length === 0 ? (
                        <div className="card"><EmptyState title="No curriculum modules yet" description="Add a module above to structure chapters and topics." /></div>
                    ) : (
                        curriculum.map((unit) => (
                            <div key={unit.id} className="card stack-md">
                                <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                                    <div>
                                        <h3 style={{ margin: 0 }}>{unit.title} {unit.code ? <span className="text-muted">({unit.code})</span> : null}</h3>
                                        <div className="text-muted" style={{ fontSize: "0.8rem" }}>{unit.className} · {unit.chapters.length} chapter(s)</div>
                                    </div>
                                    <button
                                        type="button"
                                        className="btn btn-ghost btn-sm"
                                        onClick={() => void courseAdminApi.deleteUnit(unit.id).then(() => { setNotice("Module deleted."); void load(); }).catch((e) => setError(e.message))}
                                        aria-label={`Delete unit ${unit.title}`}
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>

                                <div className="stack-sm" style={{ paddingLeft: "14px", borderLeft: "2px solid var(--border-subtle)" }}>
                                    {unit.chapters.map((ch) => (
                                        <div key={ch.id} className="stack-xs" style={{ padding: "8px 12px", background: "var(--surface-muted)", borderRadius: "var(--radius-sm)" }}>
                                            <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                                                <strong>{ch.title}</strong>
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-sm"
                                                    onClick={() => void courseAdminApi.deleteChapter(ch.id).then(() => { setNotice("Chapter deleted."); void load(); }).catch((e) => setError(e.message))}
                                                >
                                                    <Trash2 size={13} />
                                                </button>
                                            </div>
                                            <div className="stack-xs" style={{ paddingLeft: "12px" }}>
                                                {ch.topics.map((tp) => (
                                                    <div key={tp.id} className="row-wrap" style={{ justifyContent: "space-between", fontSize: "0.86rem" }}>
                                                        <span>• {tp.title} <span className="text-muted">({tp.estimatedMinutes} min)</span></span>
                                                        <button
                                                            type="button"
                                                            className="btn btn-ghost btn-sm"
                                                            onClick={() => void courseAdminApi.deleteTopic(tp.id).then(() => { setNotice("Topic deleted."); void load(); }).catch((e) => setError(e.message))}
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    </div>
                                                ))}
                                                <div className="row-wrap" style={{ gap: "6px", marginTop: "4px" }}>
                                                    <input
                                                        className="input"
                                                        style={{ maxWidth: "260px", padding: "6px 10px", fontSize: "0.84rem" }}
                                                        placeholder="Add topic..."
                                                        value={topicDrafts[ch.id] || ""}
                                                        onChange={(e) => setTopicDrafts((p) => ({ ...p, [ch.id]: e.target.value }))}
                                                    />
                                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleAddTopic(ch.id)}>+ Topic</button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    <div className="row-wrap" style={{ gap: "6px" }}>
                                        <input
                                            className="input"
                                            style={{ maxWidth: "280px", padding: "7px 10px", fontSize: "0.86rem" }}
                                            placeholder="Add chapter to this module..."
                                            value={chapterDrafts[unit.id] || ""}
                                            onChange={(e) => setChapterDrafts((p) => ({ ...p, [unit.id]: e.target.value }))}
                                        />
                                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleAddChapter(unit.id)}>+ Chapter</button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            ) : null}

            {tab === "lessons" ? (
                <div className="stack-md">
                    <form onSubmit={(e) => void handleCreateLesson(e)} className="card row-wrap" style={{ gap: "10px", alignItems: "flex-end" }}>
                        <label className="field" style={{ minWidth: "150px" }}>
                            <span className="field-label">Class</span>
                            <select className="input" value={lessonForm.classId} onChange={(e) => setLessonForm({ ...lessonForm, classId: e.target.value })}>
                                {(refs?.classes ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </label>
                        <label className="field" style={{ flex: 1, minWidth: "200px" }}>
                            <span className="field-label">Lesson Title</span>
                            <input className="input" required value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} placeholder="New lesson title" />
                        </label>
                        <button type="submit" className="btn btn-primary"><Plus size={15} /> Create Draft Lesson</button>
                    </form>

                    <div className="card">
                        {lessons.length === 0 ? (
                            <EmptyState title="No lessons in this course" description="Create a lesson above or manage all lessons in Lessons & Content." />
                        ) : (
                            <div className="table-wrap">
                                <table className="data-table">
                                    <thead>
                                        <tr><th>Title</th><th>Class</th><th>Status</th><th>Completions</th><th>Action</th></tr>
                                    </thead>
                                    <tbody>
                                        {lessons.map((l) => (
                                            <tr key={l.id}>
                                                <td><strong>{l.title}</strong></td>
                                                <td>{l.className}</td>
                                                <td><StatusBadge status={l.status === "ARCHIVED" ? "ARCHIVED" : l.isPublished ? "PUBLISHED" : "DRAFT"} /></td>
                                                <td>{l.studentCompletions ?? 0}</td>
                                                <td>
                                                    {!l.isPublished && l.currentDraftVersionId ? (
                                                        <button type="button" className="btn btn-primary btn-sm" onClick={() => void courseAdminApi.publishLesson(l.id).then(() => { setNotice("Lesson published."); void load(); }).catch((e) => setError(e.message))}>
                                                            Publish
                                                        </button>
                                                    ) : (
                                                        <Link to="/course-admin/lessons" className="btn btn-secondary btn-sm">Open Studio</Link>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            ) : null}

            {tab === "teachers" ? (
                <div className="stack-md">
                    <form onSubmit={(e) => void handleAssignTeacher(e)} className="card row-wrap" style={{ gap: "10px", alignItems: "flex-end" }}>
                        <label className="field" style={{ flex: 1, minWidth: "200px" }}>
                            <span className="field-label">Teacher</span>
                            <select className="input" value={assignForm.teacherId} onChange={(e) => setAssignForm({ ...assignForm, teacherId: e.target.value })}>
                                {(refs?.teachers ?? []).map((t) => <option key={t.id} value={t.id}>{t.name} ({t.email})</option>)}
                            </select>
                        </label>
                        <label className="field" style={{ flex: 1, minWidth: "200px" }}>
                            <span className="field-label">Class & Section</span>
                            <select className="input" value={assignForm.sectionId} onChange={(e) => setAssignForm({ ...assignForm, sectionId: e.target.value })}>
                                {(refs?.sections ?? []).map((s) => <option key={s.id} value={s.id}>{s.className} - Section {s.name} ({s.academicYearName})</option>)}
                            </select>
                        </label>
                        <button type="submit" className="btn btn-primary"><Plus size={15} /> Assign Teacher</button>
                    </form>

                    <div className="card">
                        {assignments.length === 0 ? (
                            <EmptyState title="No teachers assigned" description="Assign a teacher above so they can teach this course." />
                        ) : (
                            <div className="table-wrap">
                                <table className="data-table">
                                    <thead>
                                        <tr><th>Teacher</th><th>Section</th><th>Academic Year</th><th>Status</th><th>Action</th></tr>
                                    </thead>
                                    <tbody>
                                        {assignments.map((a) => (
                                            <tr key={a.id}>
                                                <td><strong>{a.teacherName}</strong><div className="text-muted" style={{ fontSize: "0.78rem" }}>{a.teacherEmail}</div></td>
                                                <td>{a.className} - {a.sectionName}</td>
                                                <td>{a.academicYearName}</td>
                                                <td><StatusBadge status={a.isActive ? "ACTIVE" : "INACTIVE"} /></td>
                                                <td>
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-sm"
                                                        onClick={() => void courseAdminApi.deleteTeacherAssignment(a.id).then(() => { setNotice("Assignment removed."); void load(); }).catch((e) => setError(e.message))}
                                                    >
                                                        Remove
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            ) : null}

            {tab === "settings" ? (
                <form onSubmit={(e) => void handleSaveMetadata(e)} className="card stack-md" style={{ maxWidth: "680px" }}>
                    <h2 className="section-title" style={{ margin: 0 }}>Edit Course Settings</h2>
                    <div className="grid-2">
                        <label className="field">
                            <span className="field-label">Course Name</span>
                            <input className="input" required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                        </label>
                        <label className="field">
                            <span className="field-label">Course Code</span>
                            <input className="input" required value={editForm.code} onChange={(e) => setEditForm({ ...editForm, code: e.target.value })} />
                        </label>
                    </div>
                    <div className="grid-2">
                        <label className="field">
                            <span className="field-label">Category</span>
                            <input className="input" value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })} />
                        </label>
                        <label className="field">
                            <span className="field-label">Visibility</span>
                            <select className="input" value={editForm.visibility} onChange={(e) => setEditForm({ ...editForm, visibility: e.target.value as "PRIVATE" | "SCHOOL" | "ALL_CLASSES" })}>
                                <option value="SCHOOL">School</option>
                                <option value="ALL_CLASSES">All Classes</option>
                                <option value="PRIVATE">Private</option>
                            </select>
                        </label>
                    </div>
                    <label className="field">
                        <span className="field-label">Description</span>
                        <textarea className="input" rows={4} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
                    </label>
                    <div>
                        <button type="submit" className="btn btn-primary">Save Changes</button>
                    </div>
                </form>
            ) : null}
        </div>
    );
}
