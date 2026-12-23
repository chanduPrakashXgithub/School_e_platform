import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import { EmptyState, ErrorBanner, LoadingSkeleton, StatusBadge } from "../../../shared/components/StateViews";
import { courseAdminApi, type CourseItem } from "../api/course-admin.api";
import {
    courseAdminPlatformApi,
    type AcademicYearItem,
    type ClassSubjectMapping,
    type ClassWithSections
} from "../api/course-admin-platform.api";

export function AcademicManagementPage() {
    const [years, setYears] = useState<AcademicYearItem[]>([]);
    const [classes, setClasses] = useState<ClassWithSections[]>([]);
    const [mappings, setMappings] = useState<ClassSubjectMapping[]>([]);
    const [subjects, setSubjects] = useState<CourseItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const [yearForm, setYearForm] = useState({ name: "", startDate: "2027-06-01", endDate: "2028-05-31", isCurrent: false });
    const [classForm, setClassForm] = useState({ name: "", displayOrder: 11 });
    const [secForm, setSecForm] = useState({ classId: "", academicYearId: "", name: "" });
    const [mapForm, setMapForm] = useState({ academicYearId: "", classId: "", subjectId: "" });

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [y, c, m, s] = await Promise.all([
                courseAdminPlatformApi.listAcademicYears(),
                courseAdminPlatformApi.listClasses(),
                courseAdminPlatformApi.listClassSubjectMappings(),
                courseAdminApi.listCourses({ limit: 100 })
            ]);
            setYears(y.items);
            setClasses(c.items);
            setMappings(m.items);
            setSubjects(s.items);
            const activeYear = y.items.find((yr) => yr.isCurrent) || y.items[0];
            if (activeYear) {
                setSecForm((p) => ({ ...p, academicYearId: p.academicYearId || activeYear.id }));
                setMapForm((p) => ({ ...p, academicYearId: p.academicYearId || activeYear.id }));
            }
            if (c.items[0]) {
                setSecForm((p) => ({ ...p, classId: p.classId || c.items[0].id }));
                setMapForm((p) => ({ ...p, classId: p.classId || c.items[0].id }));
            }
            if (s.items[0]) {
                setMapForm((p) => ({ ...p, subjectId: p.subjectId || s.items[0].id }));
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load academic structure.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const runAction = async (fn: () => Promise<unknown>, okMsg: string) => {
        setError(null);
        setNotice(null);
        try {
            await fn();
            setNotice(okMsg);
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Operation failed.");
        }
    };

    if (loading) return <div className="card"><LoadingSkeleton rows={6} height={26} /></div>;

    return (
        <div className="stack-lg">
            {notice ? <div className="card" style={{ borderLeft: "4px solid var(--status-success-text)", padding: "12px 16px" }} role="status">{notice}</div> : null}
            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

            <div className="grid-2">
                <section className="card stack-md">
                    <h2 className="section-title" style={{ margin: 0 }}>Academic Years</h2>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            void runAction(() => courseAdminPlatformApi.createAcademicYear(yearForm), "Academic year created.");
                            setYearForm({ name: "", startDate: "2027-06-01", endDate: "2028-05-31", isCurrent: false });
                        }}
                        className="stack-sm"
                    >
                        <div className="grid-2">
                            <input className="input" required placeholder="e.g. 2027-2028" value={yearForm.name} onChange={(e) => setYearForm({ ...yearForm, name: e.target.value })} />
                            <div className="row-wrap" style={{ gap: "6px" }}>
                                <input className="input" type="date" required value={yearForm.startDate} onChange={(e) => setYearForm({ ...yearForm, startDate: e.target.value })} />
                                <input className="input" type="date" required value={yearForm.endDate} onChange={(e) => setYearForm({ ...yearForm, endDate: e.target.value })} />
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary btn-sm" style={{ width: "fit-content" }}><Plus size={14} /> Add Academic Year</button>
                    </form>
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead><tr><th>Name</th><th>Period</th><th>Status</th><th>Action</th></tr></thead>
                            <tbody>
                                {years.map((y) => (
                                    <tr key={y.id}>
                                        <td><strong>{y.name}</strong></td>
                                        <td>{y.startDate} → {y.endDate}</td>
                                        <td><StatusBadge status={y.isCurrent ? "ACTIVE" : "INACTIVE"} /></td>
                                        <td>
                                            {!y.isCurrent ? (
                                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => void runAction(() => courseAdminPlatformApi.activateAcademicYear(y.id), `${y.name} activated.`)}>
                                                    <CheckCircle2 size={13} /> Set Current
                                                </button>
                                            ) : "Current"}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                <section className="card stack-md">
                    <h2 className="section-title" style={{ margin: 0 }}>Create Class / Section</h2>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            void runAction(() => courseAdminPlatformApi.createClass({ name: classForm.name.trim(), displayOrder: Number(classForm.displayOrder) }), "Class created.");
                            setClassForm((p) => ({ name: "", displayOrder: p.displayOrder + 1 }));
                        }}
                        className="row-wrap"
                        style={{ gap: "8px" }}
                    >
                        <input className="input" style={{ flex: 1 }} required placeholder="e.g. Class 11" value={classForm.name} onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} />
                        <input className="input" style={{ width: "90px" }} type="number" min={1} value={classForm.displayOrder} onChange={(e) => setClassForm({ ...classForm, displayOrder: Number(e.target.value) })} />
                        <button type="submit" className="btn btn-primary btn-sm">+ Class</button>
                    </form>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            void runAction(() => courseAdminPlatformApi.createSection(secForm), "Section added.");
                            setSecForm((p) => ({ ...p, name: "" }));
                        }}
                        className="row-wrap"
                        style={{ gap: "8px" }}
                    >
                        <select className="input" style={{ width: "auto" }} value={secForm.classId} onChange={(e) => setSecForm({ ...secForm, classId: e.target.value })}>
                            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                        <select className="input" style={{ width: "auto" }} value={secForm.academicYearId} onChange={(e) => setSecForm({ ...secForm, academicYearId: e.target.value })}>
                            {years.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
                        </select>
                        <input className="input" style={{ width: "90px" }} required placeholder="Sec C" value={secForm.name} onChange={(e) => setSecForm({ ...secForm, name: e.target.value })} />
                        <button type="submit" className="btn btn-secondary btn-sm">+ Section</button>
                    </form>

                    <div className="stack-xs" style={{ maxHeight: "220px", overflowY: "auto" }}>
                        {classes.map((c) => (
                            <div key={c.id} style={{ padding: "8px 10px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)", fontSize: "0.86rem" }}>
                                <strong>{c.name}</strong>: {c.sections.length === 0 ? <span className="text-muted">No sections</span> : c.sections.map((s) => `${s.name} (${s.activeStudents} students)`).join(" · ")}
                            </div>
                        ))}
                    </div>
                </section>
            </div>

            <section className="card stack-md">
                <h2 className="section-title" style={{ margin: 0 }}>Class–Subject Mappings</h2>
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        void runAction(() => courseAdminPlatformApi.createClassSubjectMapping(mapForm), "Subject mapped to class.");
                    }}
                    className="row-wrap"
                    style={{ gap: "10px", alignItems: "flex-end" }}
                >
                    <select className="input" style={{ width: "auto" }} value={mapForm.academicYearId} onChange={(e) => setMapForm({ ...mapForm, academicYearId: e.target.value })}>
                        {years.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
                    </select>
                    <select className="input" style={{ width: "auto" }} value={mapForm.classId} onChange={(e) => setMapForm({ ...mapForm, classId: e.target.value })}>
                        {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <select className="input" style={{ width: "auto" }} value={mapForm.subjectId} onChange={(e) => setMapForm({ ...mapForm, subjectId: e.target.value })}>
                        {subjects.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                    </select>
                    <button type="submit" className="btn btn-primary btn-sm"><Plus size={14} /> Map Subject</button>
                </form>
                {mappings.length === 0 ? (
                    <EmptyState title="No explicit class-subject mappings yet" description="Map subjects to specific classes and academic years above." />
                ) : (
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead><tr><th>Academic Year</th><th>Class</th><th>Subject</th><th>Remove</th></tr></thead>
                            <tbody>
                                {mappings.map((m) => (
                                    <tr key={m.id}>
                                        <td>{m.academicYearName}</td>
                                        <td>{m.className}</td>
                                        <td><strong>{m.subjectName}</strong> ({m.subjectCode})</td>
                                        <td>
                                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void runAction(() => courseAdminPlatformApi.deleteClassSubjectMapping(m.id), "Mapping removed.")}>
                                                <Trash2 size={14} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}
