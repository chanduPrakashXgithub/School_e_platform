import React, { useCallback, useEffect, useState } from "react";
import { Archive, CheckCircle2, Plus, XCircle } from "lucide-react";
import { EmptyState, ErrorBanner, LoadingSkeleton, ModalDialog, StatusBadge } from "../../../shared/components/StateViews";
import { courseAdminApi, type CourseItem, type CourseResourceItem, type ResourceReviewItem } from "../api/course-admin.api";

export function CourseResourcesPage() {
    const [tab, setTab] = useState<"library" | "reviews">("library");
    const [resources, setResources] = useState<CourseResourceItem[]>([]);
    const [reviews, setReviews] = useState<ResourceReviewItem[]>([]);
    const [courses, setCourses] = useState<CourseItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [createOpen, setCreateOpen] = useState(false);
    const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});

    const [form, setForm] = useState({
        courseId: "",
        title: "",
        description: "",
        resourceType: "PDF",
        visibility: "SCHOOL",
        externalUrl: "",
        approvalStatus: "APPROVED" as "DRAFT" | "APPROVED"
    });

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [resList, revList, cList] = await Promise.all([
                courseAdminApi.listResources({ limit: 50 }),
                courseAdminApi.listResourceReviews({ status: "ALL", limit: 50 }),
                courseAdminApi.listCourses({ limit: 100 })
            ]);
            setResources(resList.items);
            setReviews(revList.items);
            setCourses(cList.items);
            if (cList.items[0]) setForm((p) => ({ ...p, courseId: p.courseId || cList.items[0].id }));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load resources.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        try {
            await courseAdminApi.createResource({
                courseId: form.courseId,
                title: form.title.trim(),
                description: form.description.trim() || null,
                resourceType: form.resourceType,
                visibility: form.visibility,
                externalUrl: form.externalUrl.trim() || null,
                approvalStatus: form.approvalStatus
            });
            setCreateOpen(false);
            setForm((p) => ({ ...p, title: "", description: "", externalUrl: "" }));
            setNotice("Course resource created.");
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create resource.");
        }
    };

    const handleDecision = async (reviewId: string, action: "approve" | "reject") => {
        setError(null);
        try {
            const fb = feedbackMap[reviewId]?.trim();
            if (action === "approve") await courseAdminApi.approveReview(reviewId, fb);
            else await courseAdminApi.rejectReview(reviewId, fb);
            setNotice(`Resource submission ${action === "approve" ? "approved" : "rejected"}.`);
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to submit review decision.");
        }
    };

    const pendingCount = reviews.filter((r) => r.reviewStatus === "PENDING_REVIEW").length;

    return (
        <div className="stack-lg">
            <div className="card row-wrap" style={{ justifyContent: "space-between", gap: "10px" }}>
                <div className="row-wrap" style={{ gap: "8px" }}>
                    <button type="button" className={`btn btn-sm ${tab === "library" ? "btn-primary" : "btn-secondary"}`} onClick={() => setTab("library")}>
                        Resource Library ({resources.length})
                    </button>
                    <button type="button" className={`btn btn-sm ${tab === "reviews" ? "btn-primary" : "btn-secondary"}`} onClick={() => setTab("reviews")}>
                        Review Queue ({pendingCount} pending)
                    </button>
                </div>
                <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
                    <Plus size={16} /> Add Resource
                </button>
            </div>

            {notice ? <div className="card" style={{ borderLeft: "4px solid var(--status-success-text)", padding: "12px 16px" }} role="status">{notice}</div> : null}
            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

            <div className="card">
                {loading ? (
                    <LoadingSkeleton rows={5} height={26} />
                ) : tab === "library" ? (
                    resources.length === 0 ? (
                        <EmptyState title="No resources yet" description="Add curriculum worksheets, PDFs, diagrams, or links." />
                    ) : (
                        <div className="table-wrap">
                            <table className="data-table">
                                <thead>
                                    <tr><th>Title</th><th>Course</th><th>Type</th><th>Visibility</th><th>Status</th><th>Author</th><th>Action</th></tr>
                                </thead>
                                <tbody>
                                    {resources.map((r) => (
                                        <tr key={r.id}>
                                            <td><strong>{r.title}</strong></td>
                                            <td>{r.courseName}</td>
                                            <td>{r.resourceType}</td>
                                            <td>{r.visibility}</td>
                                            <td><StatusBadge status={r.approvalStatus} /></td>
                                            <td>{r.createdByName}</td>
                                            <td>
                                                <button type="button" className="btn btn-ghost btn-sm" onClick={() => void courseAdminApi.archiveResource(r.id).then(() => { setNotice("Resource archived."); void load(); }).catch((e) => setError(e.message))} title="Archive">
                                                    <Archive size={14} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )
                ) : reviews.length === 0 ? (
                    <EmptyState title="Review queue is empty" description="Teacher-submitted resources awaiting approval will appear here." />
                ) : (
                    <div className="stack-md">
                        {reviews.map((rev) => (
                            <div key={rev.id} style={{ padding: "14px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)" }}>
                                <div className="row-wrap" style={{ justifyContent: "space-between", marginBottom: "8px" }}>
                                    <div>
                                        <strong>{rev.resourceTitle}</strong>
                                        <div className="text-muted" style={{ fontSize: "0.82rem" }}>{rev.courseName} · {rev.resourceType} · Submitted by {rev.submittedByName}</div>
                                    </div>
                                    <StatusBadge status={rev.reviewStatus} />
                                </div>
                                {rev.reviewStatus === "PENDING_REVIEW" ? (
                                    <div className="row-wrap" style={{ gap: "8px" }}>
                                        <input
                                            className="input"
                                            style={{ flex: 1, minWidth: "200px" }}
                                            placeholder="Optional reviewer feedback..."
                                            value={feedbackMap[rev.id] || ""}
                                            onChange={(e) => setFeedbackMap((p) => ({ ...p, [rev.id]: e.target.value }))}
                                        />
                                        <button type="button" className="btn btn-primary btn-sm" onClick={() => void handleDecision(rev.id, "approve")}>
                                            <CheckCircle2 size={14} /> Approve
                                        </button>
                                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleDecision(rev.id, "reject")}>
                                            <XCircle size={14} /> Reject
                                        </button>
                                    </div>
                                ) : (
                                    <div className="text-muted" style={{ fontSize: "0.84rem" }}>
                                        Reviewed by {rev.reviewerName || "Course Admin"}{rev.feedback ? ` — "${rev.feedback}"` : ""}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <ModalDialog open={createOpen} title="Add Learning Resource" onClose={() => setCreateOpen(false)}>
                    <form onSubmit={(e) => void handleCreate(e)} className="stack-md">
                        <label className="field">
                            <span className="field-label">Course</span>
                            <select className="input" required value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
                                {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </label>
                        <label className="field">
                            <span className="field-label">Title</span>
                            <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                        </label>
                        <div className="grid-2">
                            <label className="field">
                                <span className="field-label">Type</span>
                                <select className="input" value={form.resourceType} onChange={(e) => setForm({ ...form, resourceType: e.target.value })}>
                                    {["PDF", "DOCUMENT", "WORKSHEET", "VIDEO", "AUDIO", "IMAGE", "PRESENTATION", "EXTERNAL_LINK", "REFERENCE"].map((t) => (
                                        <option key={t} value={t}>{t}</option>
                                    ))}
                                </select>
                            </label>
                            <label className="field">
                                <span className="field-label">Visibility</span>
                                <select className="input" value={form.visibility} onChange={(e) => setForm({ ...form, visibility: e.target.value })}>
                                    <option value="SCHOOL">School</option>
                                    <option value="SUBJECT">Subject</option>
                                    <option value="PRIVATE">Private</option>
                                </select>
                            </label>
                        </div>
                        <label className="field">
                            <span className="field-label">External URL (optional)</span>
                            <input className="input" type="url" value={form.externalUrl} onChange={(e) => setForm({ ...form, externalUrl: e.target.value })} placeholder="https://..." />
                        </label>
                        <label className="field">
                            <span className="field-label">Description</span>
                            <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                        </label>
                        <div className="row-wrap" style={{ justifyContent: "flex-end", gap: "8px" }}>
                            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
                            <button type="submit" className="btn btn-primary">Save Resource</button>
                        </div>
                    </form>
                </ModalDialog>
        </div>
    );
}
