import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertTriangle, BookOpen, Eye, Search, Users } from "lucide-react";
import { apiRequest } from "../../shared/api/client";
import { usePreferences } from "../preferences/preferencesContextDef";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    ModalDialog,
    PaginationControls,
    StatusBadge
} from "../../shared/components/StateViews";
import type {
    AssignedClassItem,
    ClassOverviewData,
    PaginationMeta,
    StudentAcademicSummaryData,
    StudentProfileData,
    StudentRosterItem
} from "../../shared/types/api";

export function MyClassesPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const { formatDate } = usePreferences();

    const initialGlobalSearch = searchParams.get("search") || "";
    const initialClassId = searchParams.get("classId") || "";

    const [classes, setClasses] = useState<AssignedClassItem[]>([]);
    const [selectedClassId, setSelectedClassId] = useState<string>(initialClassId);
    const [classOverview, setClassOverview] = useState<ClassOverviewData | null>(null);
    const [selectedSectionId, setSelectedSectionId] = useState<string>("");

    const [roster, setRoster] = useState<StudentRosterItem[]>([]);
    const [rosterPagination, setRosterPagination] = useState<PaginationMeta | null>(null);
    const [searchInput, setSearchInput] = useState(initialGlobalSearch);
    const [statusFilter, setStatusFilter] = useState("ACTIVE");
    const [sortBy, setSortBy] = useState<"rollNumber" | "name" | "admissionNumber">("rollNumber");
    const [page, setPage] = useState(1);

    const [loadingClasses, setLoadingClasses] = useState(true);
    const [loadingRoster, setLoadingRoster] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Student detail drawer/modal
    const [activeStudentId, setActiveStudentId] = useState<string | null>(null);
    const [studentProfile, setStudentProfile] = useState<StudentProfileData | null>(null);
    const [studentAcademic, setStudentAcademic] = useState<StudentAcademicSummaryData | null>(null);
    const [loadingStudent, setLoadingStudent] = useState(false);
    const [studentError, setStudentError] = useState<string | null>(null);

    const loadClasses = useCallback(async () => {
        setLoadingClasses(true);
        setError(null);
        try {
            const list = await apiRequest<AssignedClassItem[]>("/api/v1/teacher/classes");
            setClasses(list);
            if (!initialGlobalSearch && list.length > 0) {
                setSelectedClassId((prev) => (prev && list.some((c) => c.classId === prev) ? prev : list[0].classId));
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load classes");
        } finally {
            setLoadingClasses(false);
        }
    }, [initialGlobalSearch]);

    useEffect(() => {
        void loadClasses();
    }, [loadClasses]);

    useEffect(() => {
        if (!selectedClassId || initialGlobalSearch) {
            setClassOverview(null);
            return;
        }
        apiRequest<ClassOverviewData>(`/api/v1/teacher/classes/${selectedClassId}`)
            .then((ov) => {
                setClassOverview(ov);
                if (ov.assignedSections.length > 0) {
                    setSelectedSectionId((prev) => (ov.assignedSections.some((s) => s.sectionId === prev) ? prev : ov.assignedSections[0].sectionId));
                } else {
                    setSelectedSectionId("");
                }
            })
            .catch((err) => setError(err instanceof Error ? err.message : "Failed to load class details"));
    }, [selectedClassId, initialGlobalSearch]);

    const loadRoster = useCallback(async () => {
        if (!initialGlobalSearch && !selectedSectionId) {
            setRoster([]);
            return;
        }
        setLoadingRoster(true);
        setError(null);
        try {
            if (initialGlobalSearch) {
                const res = await apiRequest<{ students: StudentRosterItem[]; pagination: PaginationMeta }>("/api/v1/teacher/students", {
                    query: {
                        search: initialGlobalSearch,
                        status: statusFilter,
                        sortBy: sortBy === "rollNumber" ? "name" : sortBy,
                        page,
                        limit: 20
                    }
                });
                setRoster(res.students);
                setRosterPagination(res.pagination);
            } else {
                const res = await apiRequest<{ students: StudentRosterItem[]; pagination: PaginationMeta }>(`/api/v1/teacher/sections/${selectedSectionId}/students`, {
                    query: {
                        search: searchInput.trim() || undefined,
                        status: statusFilter,
                        sortBy,
                        page,
                        limit: 20
                    }
                });
                setRoster(res.students);
                setRosterPagination(res.pagination);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load student roster");
        } finally {
            setLoadingRoster(false);
        }
    }, [initialGlobalSearch, selectedSectionId, searchInput, statusFilter, sortBy, page]);

    useEffect(() => {
        void loadRoster();
    }, [loadRoster]);

    const openStudentModal = async (studentId: string) => {
        setActiveStudentId(studentId);
        setLoadingStudent(true);
        setStudentError(null);
        setStudentProfile(null);
        setStudentAcademic(null);
        try {
            const [prof, acad] = await Promise.all([
                apiRequest<StudentProfileData>(`/api/v1/teacher/students/${studentId}`),
                apiRequest<StudentAcademicSummaryData>(`/api/v1/teacher/students/${studentId}/academic-summary`)
            ]);
            setStudentProfile(prof);
            setStudentAcademic(acad);
        } catch (err) {
            setStudentError(err instanceof Error ? err.message : "Unable to load student details");
        } finally {
            setLoadingStudent(false);
        }
    };

    const handleGlobalSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setPage(1);
        if (searchInput.trim()) {
            setSearchParams({ search: searchInput.trim() });
        } else {
            setSearchParams(selectedClassId ? { classId: selectedClassId } : {});
            void loadRoster();
        }
    };

    return (
        <div className="stack-lg">
            {error ? <ErrorBanner message={error} onRetry={() => void loadRoster()} /> : null}

            {/* Global Student Search Bar + Mode Toggle */}
            <section className="card">
                <form onSubmit={handleGlobalSearchSubmit} className="row-between" style={{ flexWrap: "wrap", gap: "12px" }}>
                    <div className="row-wrap" style={{ flex: 1, minWidth: "240px" }}>
                        <label htmlFor="roster-search" className="sr-only">Search students</label>
                        <div style={{ position: "relative", flex: 1, maxWidth: "360px" }}>
                            <Search size={15} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                            <input
                                id="roster-search"
                                type="search"
                                className="input"
                                placeholder="Search student name or admission number..."
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                style={{ paddingLeft: "32px" }}
                            />
                        </div>
                        <button type="submit" className="btn btn-primary btn-sm">
                            Search Across Assigned Sections
                        </button>
                        {initialGlobalSearch ? (
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => {
                                    setSearchInput("");
                                    setSearchParams({});
                                }}
                            >
                                Clear Global Search
                            </button>
                        ) : null}
                    </div>

                    <div className="row-wrap" style={{ gap: "8px" }}>
                        <select
                            aria-label="Filter enrollment status"
                            className="select"
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setPage(1);
                            }}
                            style={{ width: "auto" }}
                        >
                            <option value="ACTIVE">Active Students</option>
                            <option value="WITHDRAWN">Withdrawn</option>
                            <option value="ALL">All Statuses</option>
                        </select>
                        <select
                            aria-label="Sort student roster"
                            className="select"
                            value={sortBy}
                            onChange={(e) => {
                                setSortBy(e.target.value as typeof sortBy);
                                setPage(1);
                            }}
                            style={{ width: "auto" }}
                        >
                            <option value="rollNumber">Sort: Roll Number</option>
                            <option value="name">Sort: Name</option>
                            <option value="admissionNumber">Sort: Admission #</option>
                        </select>
                    </div>
                </form>
            </section>

            {/* Assigned Classes & Sections */}
            {!initialGlobalSearch ? (
                <div className="dashboard-main-grid" style={{ gridTemplateColumns: "minmax(220px, 0.72fr) minmax(0, 2.28fr)" }}>
                    <section className="card" aria-label="Assigned Classes List">
                        <div className="card-header">
                            <div>
                                <h2 className="card-title">Assigned Classes</h2>
                                <p className="card-subtitle">Select a class to inspect sections & roster</p>
                            </div>
                        </div>
                        {loadingClasses ? (
                            <LoadingSkeleton rows={4} height={24} />
                        ) : classes.length === 0 ? (
                            <EmptyState
                                icon={<Users size={18} />}
                                title="No assigned classes"
                                description="No active teaching section assignments were found for your account."
                            />
                        ) : (
                            <div className="stack-sm">
                                {classes.map((c) => {
                                    const active = c.classId === selectedClassId;
                                    return (
                                        <button
                                            key={c.classId}
                                            type="button"
                                            onClick={() => {
                                                setSelectedClassId(c.classId);
                                                setPage(1);
                                            }}
                                            style={{
                                                textAlign: "left",
                                                padding: "12px 14px",
                                                borderRadius: "var(--radius-sm)",
                                                border: active ? "2px solid var(--brand-navy)" : "1px solid var(--border-subtle)",
                                                backgroundColor: active ? "var(--brand-surface-elevated)" : "var(--brand-cream-soft)"
                                            }}
                                        >
                                            <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--text-primary)" }}>{c.className}</div>
                                            <div style={{ fontSize: "0.79rem", color: "var(--text-muted)", marginTop: "2px" }}>
                                                {c.assignedSectionsCount} section{c.assignedSectionsCount === 1 ? "" : "s"} · AY {c.academicYear.name}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    <section className="card" aria-label="Class Sections and Student Roster">
                        {classOverview ? (
                            <div className="stack-md">
                                <div className="row-between" style={{ flexWrap: "wrap", gap: "10px" }}>
                                    <div>
                                        <h2 className="card-title">{classOverview.className} — Section Roster</h2>
                                        <p className="card-subtitle">
                                            Total enrolled students: <strong>{classOverview.totalAssignedStudents}</strong>
                                        </p>
                                    </div>
                                    <div className="row-wrap" style={{ gap: "6px" }}>
                                        {classOverview.assignedSubjects.map((sub) => (
                                            <span key={sub.subjectId} className="badge badge-neutral">
                                                <BookOpen size={12} /> {sub.subjectName}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="row-wrap" role="tablist" aria-label="Assigned sections">
                                    {classOverview.assignedSections.map((sec) => {
                                        const isSelected = sec.sectionId === selectedSectionId;
                                        return (
                                            <button
                                                key={sec.sectionId}
                                                type="button"
                                                role="tab"
                                                aria-selected={isSelected}
                                                className={isSelected ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"}
                                                onClick={() => {
                                                    setSelectedSectionId(sec.sectionId);
                                                    setPage(1);
                                                }}
                                            >
                                                Section {sec.sectionName} ({sec.enrolledStudentsCount})
                                            </button>
                                        );
                                    })}
                                </div>

                                {loadingRoster ? (
                                    <LoadingSkeleton rows={4} height={22} />
                                ) : roster.length === 0 ? (
                                    <EmptyState
                                        title="No students enrolled in this section"
                                        description="Enrolled students matching your filters will appear here automatically."
                                    />
                                ) : (
                                    <>
                                        <div className="table-wrap">
                                            <table className="data-table">
                                                <thead>
                                                    <tr>
                                                        <th>Roll #</th>
                                                        <th>Student Name</th>
                                                        <th>Admission #</th>
                                                        <th>Status</th>
                                                        <th>Action</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {roster.map((st) => (
                                                        <tr key={st.studentId}>
                                                            <td>{st.rollNumber || "—"}</td>
                                                            <td style={{ fontWeight: 600 }}>{st.name}</td>
                                                            <td>{st.admissionNumber || "—"}</td>
                                                            <td><StatusBadge status={st.enrollmentStatus} /></td>
                                                            <td>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-secondary btn-sm"
                                                                    onClick={() => void openStudentModal(st.studentId)}
                                                                >
                                                                    <Eye size={13} /> Profile
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                        {rosterPagination ? (
                                            <PaginationControls
                                                page={rosterPagination.page}
                                                totalPages={rosterPagination.totalPages}
                                                total={rosterPagination.total}
                                                onPageChange={setPage}
                                            />
                                        ) : null}
                                    </>
                                )}
                            </div>
                        ) : (
                            <EmptyState title="Select an assigned class" description="Choose a class on the left to inspect its sections and students." />
                        )}
                    </section>
                </div>
            ) : (
                <section className="card">
                    <div className="card-header">
                        <div>
                            <h2 className="card-title">Search Results for &ldquo;{initialGlobalSearch}&rdquo;</h2>
                            <p className="card-subtitle">Authorized students across your assigned sections only</p>
                        </div>
                    </div>
                    {loadingRoster ? (
                        <LoadingSkeleton rows={4} />
                    ) : roster.length === 0 ? (
                        <EmptyState title="No matching students" description="No authorized students match your query." />
                    ) : (
                        <>
                            <div className="table-wrap">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>Class / Section</th>
                                            <th>Admission #</th>
                                            <th>Status</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {roster.map((st) => (
                                            <tr key={st.studentId}>
                                                <td style={{ fontWeight: 600 }}>{st.name}</td>
                                                <td>{st.className} {st.sectionName}</td>
                                                <td>{st.admissionNumber || "—"}</td>
                                                <td><StatusBadge status={st.enrollmentStatus} /></td>
                                                <td>
                                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => void openStudentModal(st.studentId)}>
                                                        Inspect
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            {rosterPagination ? (
                                <PaginationControls
                                    page={rosterPagination.page}
                                    totalPages={rosterPagination.totalPages}
                                    total={rosterPagination.total}
                                    onPageChange={setPage}
                                />
                            ) : null}
                        </>
                    )}
                </section>
            )}

            <ModalDialog open={Boolean(activeStudentId)} title={studentProfile?.name || "Student Profile & Academic Summary"} onClose={() => setActiveStudentId(null)} maxWidth="680px">
                {loadingStudent ? (
                    <LoadingSkeleton rows={5} />
                ) : studentError ? (
                    <ErrorBanner message={studentError} />
                ) : studentProfile ? (
                    <div className="stack-md">
                        <div className="grid-2">
                            <div className="card-elevated">
                                <div className="field-label">Enrollment Identity</div>
                                <div style={{ fontWeight: 700, fontSize: "1rem", marginTop: "4px" }}>{studentProfile.name}</div>
                                <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginTop: "4px" }}>
                                    Class: {studentProfile.currentClass.className} {studentProfile.currentClass.sectionName} ({studentProfile.currentClass.academicYearName})
                                </div>
                                <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                                    Admission #: {studentProfile.admissionNumber || "—"} · Roll #: {studentProfile.rollNumber || "—"}
                                </div>
                                <div style={{ marginTop: "8px" }}><StatusBadge status={studentProfile.enrollmentStatus} /></div>
                            </div>

                            <div className="card-elevated">
                                <div className="field-label">Guardian Contact Directory</div>
                                <div style={{ fontWeight: 700, marginTop: "4px" }}>{studentProfile.guardian.name || "Not recorded"}</div>
                                <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginTop: "4px" }}>
                                    Relationship: {studentProfile.guardian.relationship || "—"}
                                </div>
                                <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>Phone: {studentProfile.guardian.phone || "—"}</div>
                                <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>Email: {studentProfile.guardian.email || "—"}</div>
                            </div>
                        </div>

                        {studentAcademic ? (
                            <div className="stack-sm">
                                <div className="row-between">
                                    <h3 style={{ margin: 0, fontSize: "0.96rem", fontWeight: 700 }}>Academic & Assessment Summary</h3>
                                    {studentAcademic.overallGrade ? (
                                        <span className="badge badge-navy">
                                            Avg {studentAcademic.overallGrade.averagePercentage}% ({studentAcademic.overallGrade.evaluatedCount} evaluated)
                                        </span>
                                    ) : null}
                                </div>

                                <div
                                    style={{
                                        padding: "9px 12px",
                                        borderRadius: "var(--radius-sm)",
                                        backgroundColor: "var(--status-warning-bg)",
                                        border: "1px solid var(--status-warning-border)",
                                        color: "var(--status-warning-text)",
                                        fontSize: "0.82rem",
                                        display: "flex",
                                        gap: "8px"
                                    }}
                                >
                                    <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: "2px" }} />
                                    <span>Official Attendance Summary: <strong>{studentAcademic.sourceStatus.attendance}</strong> (Attendance owner outside current platform scope).</span>
                                </div>

                                {studentAcademic.recentAssessments.length === 0 ? (
                                    <p style={{ fontSize: "0.86rem", color: "var(--text-muted)", margin: 0 }}>
                                        No graded or released assessments recorded for this student yet.
                                    </p>
                                ) : (
                                    <div className="table-wrap">
                                        <table className="data-table">
                                            <thead>
                                                <tr>
                                                    <th>Assessment</th>
                                                    <th>Subject</th>
                                                    <th>Score</th>
                                                    <th>Status</th>
                                                    <th>Submitted</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {studentAcademic.recentAssessments.map((a, i) => (
                                                    <tr key={`${a.assignmentId || i}`}>
                                                        <td style={{ fontWeight: 600 }}>{a.title || "Assessment"}</td>
                                                        <td>{a.subjectName || "—"}</td>
                                                        <td>{a.percentage !== null && a.percentage !== undefined ? `${a.percentage}% (${a.gradeLabel || ""})` : "Pending"}</td>
                                                        <td><StatusBadge status={a.resultStatus || "PENDING"} /></td>
                                                        <td>{formatDate(a.submittedAt)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        ) : null}
                    </div>
                ) : null}
            </ModalDialog>
        </div>
    );
}
