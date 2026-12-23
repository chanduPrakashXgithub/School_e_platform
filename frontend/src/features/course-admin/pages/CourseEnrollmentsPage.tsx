import React, { useCallback, useEffect, useState } from "react";
import { Plus, Search } from "lucide-react";
import { EmptyState, ErrorBanner, LoadingSkeleton, PaginationControls, StatusBadge } from "../../../shared/components/StateViews";
import { courseAdminApi, type EnrollmentItem, type PaginationMeta, type ReferenceData } from "../api/course-admin.api";

export function CourseEnrollmentsPage() {
    const [items, setItems] = useState<EnrollmentItem[]>([]);
    const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1, hasNextPage: false, hasPreviousPage: false });
    const [refs, setRefs] = useState<ReferenceData | null>(null);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [form, setForm] = useState({ studentId: "", sectionId: "", rollNumber: "" });

    const load = useCallback(async (page = 1) => {
        setLoading(true);
        setError(null);
        try {
            const [res, refRes] = await Promise.all([
                courseAdminApi.listEnrollments({
                    search: search.trim() || undefined,
                    status: statusFilter,
                    page,
                    limit: 15
                }),
                courseAdminApi.getReferenceData()
            ]);
            setItems(res.items);
            setPagination(res.pagination);
            setRefs(refRes);
            if (refRes.students[0]) setForm((p) => ({ ...p, studentId: p.studentId || refRes.students[0].id }));
            if (refRes.sections[0]) setForm((p) => ({ ...p, sectionId: p.sectionId || refRes.sections[0].id }));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load student enrollments.");
        } finally {
            setLoading(false);
        }
    }, [search, statusFilter]);

    useEffect(() => {
        void load(1);
    }, [load]);

    const handleEnroll = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setNotice(null);
        try {
            await courseAdminApi.createEnrollment({
                studentId: form.studentId,
                sectionId: form.sectionId,
                rollNumber: form.rollNumber.trim() || null
            });
            setForm((p) => ({ ...p, rollNumber: "" }));
            setNotice("Student enrolled successfully.");
            await load(1);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to enroll student.");
        }
    };

    const handleStatusChange = async (id: string, status: string) => {
        setError(null);
        try {
            await courseAdminApi.updateEnrollment(id, { status });
            setNotice("Enrollment status updated.");
            await load(pagination.page);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update enrollment status.");
        }
    };

    return (
        <div className="stack-lg">
            <form onSubmit={(e) => void handleEnroll(e)} className="card row-wrap" style={{ gap: "10px", alignItems: "flex-end" }}>
                <label className="field" style={{ flex: 1, minWidth: "200px" }}>
                    <span className="field-label">Student</span>
                    <select className="input" required value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })}>
                        {(refs?.students ?? []).map((s) => <option key={s.id} value={s.id}>{s.name} ({s.admissionNumber || s.email})</option>)}
                    </select>
                </label>
                <label className="field" style={{ flex: 1, minWidth: "200px" }}>
                    <span className="field-label">Section</span>
                    <select className="input" required value={form.sectionId} onChange={(e) => setForm({ ...form, sectionId: e.target.value })}>
                        {(refs?.sections ?? []).map((s) => <option key={s.id} value={s.id}>{s.className} - Sec {s.name} ({s.academicYearName})</option>)}
                    </select>
                </label>
                <label className="field" style={{ width: "120px" }}>
                    <span className="field-label">Roll No.</span>
                    <input className="input" value={form.rollNumber} onChange={(e) => setForm({ ...form, rollNumber: e.target.value })} placeholder="e.g. 12" />
                </label>
                <button type="submit" className="btn btn-primary"><Plus size={15} /> Enroll Student</button>
            </form>

            <div className="card row-wrap" style={{ gap: "10px" }}>
                <div style={{ position: "relative", minWidth: "220px", maxWidth: "320px", flex: 1 }}>
                    <Search size={15} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                    <input className="input" style={{ paddingLeft: "32px" }} placeholder="Search student name, email, or admission..." value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <select className="input" style={{ width: "auto" }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                    <option value="ALL">All Statuses</option>
                    <option value="ACTIVE">Active</option>
                    <option value="TRANSFERRED">Transferred</option>
                    <option value="GRADUATED">Graduated</option>
                    <option value="WITHDRAWN">Withdrawn</option>
                    <option value="INACTIVE">Inactive</option>
                </select>
            </div>

            {notice ? <div className="card" style={{ borderLeft: "4px solid var(--status-success-text)", padding: "12px 16px" }} role="status">{notice}</div> : null}
            {error ? <ErrorBanner message={error} onRetry={() => void load(pagination.page)} /> : null}

            <div className="card stack-md">
                {loading ? (
                    <LoadingSkeleton rows={6} height={26} />
                ) : items.length === 0 ? (
                    <EmptyState title="No enrollment records found" description="Enroll students above or adjust your search filter." />
                ) : (
                    <>
                        <div className="table-wrap">
                            <table className="data-table">
                                <thead>
                                    <tr><th>Student</th><th>Admission #</th><th>Section</th><th>Roll #</th><th>Completed Lessons</th><th>Status</th><th>Update</th></tr>
                                </thead>
                                <tbody>
                                    {items.map((enr) => (
                                        <tr key={enr.id}>
                                            <td><strong>{enr.studentName}</strong><div className="text-muted" style={{ fontSize: "0.78rem" }}>{enr.studentEmail}</div></td>
                                            <td>{enr.admissionNumber || "—"}</td>
                                            <td>{enr.className} - {enr.sectionName}</td>
                                            <td>{enr.rollNumber || "—"}</td>
                                            <td>{enr.completedLessons}</td>
                                            <td><StatusBadge status={enr.status} /></td>
                                            <td>
                                                <select
                                                    className="input"
                                                    style={{ padding: "5px 8px", fontSize: "0.82rem", width: "auto" }}
                                                    value={enr.status}
                                                    onChange={(e) => void handleStatusChange(enr.id, e.target.value)}
                                                    aria-label={`Status for ${enr.studentName}`}
                                                >
                                                    {["ACTIVE", "TRANSFERRED", "GRADUATED", "WITHDRAWN", "INACTIVE"].map((st) => (
                                                        <option key={st} value={st}>{st}</option>
                                                    ))}
                                                </select>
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
        </div>
    );
}
