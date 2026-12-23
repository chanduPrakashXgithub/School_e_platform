import React, { useCallback, useEffect, useState } from "react";
import { Archive, Send } from "lucide-react";
import { EmptyState, ErrorBanner, LoadingSkeleton, StatusBadge } from "../../../shared/components/StateViews";
import { courseAdminApi, type CourseAnnouncementItem, type ReferenceData } from "../api/course-admin.api";

export function CourseAnnouncementsPage() {
    const [items, setItems] = useState<CourseAnnouncementItem[]>([]);
    const [refs, setRefs] = useState<ReferenceData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [form, setForm] = useState({
        title: "",
        body: "",
        audienceScope: "SCHOOL_WIDE",
        sectionId: "",
        priority: "NORMAL",
        publishNow: true
    });

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [res, refRes] = await Promise.all([
                courseAdminApi.listAnnouncements({ limit: 50 }),
                courseAdminApi.getReferenceData()
            ]);
            setItems(res.items);
            setRefs(refRes);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load announcements.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setNotice(null);
        try {
            await courseAdminApi.createAnnouncement({
                title: form.title.trim(),
                body: form.body.trim(),
                audienceScope: form.audienceScope,
                sectionId: form.audienceScope === "SECTION" ? form.sectionId : null,
                priority: form.priority,
                publishNow: form.publishNow
            });
            setForm({ title: "", body: "", audienceScope: "SCHOOL_WIDE", sectionId: "", priority: "NORMAL", publishNow: true });
            setNotice(form.publishNow ? "Announcement published and notifications dispatched." : "Announcement saved as draft.");
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to publish announcement.");
        }
    };

    return (
        <div className="stack-lg">
            <form onSubmit={(e) => void handleSubmit(e)} className="card stack-md">
                <h2 className="section-title" style={{ margin: 0 }}>Create Course Announcement</h2>
                <div className="grid-2">
                    <label className="field">
                        <span className="field-label">Title</span>
                        <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Term 2 Curriculum Materials Live" />
                    </label>
                    <div className="grid-2">
                        <label className="field">
                            <span className="field-label">Audience</span>
                            <select className="input" value={form.audienceScope} onChange={(e) => setForm({ ...form, audienceScope: e.target.value })}>
                                <option value="SCHOOL_WIDE">School-Wide</option>
                                <option value="TEACHERS">Teachers</option>
                                <option value="SECTION">Specific Section</option>
                            </select>
                        </label>
                        <label className="field">
                            <span className="field-label">Priority</span>
                            <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                                <option value="LOW">Low</option>
                                <option value="NORMAL">Normal</option>
                                <option value="HIGH">High</option>
                                <option value="URGENT">Urgent</option>
                            </select>
                        </label>
                    </div>
                </div>
                {form.audienceScope === "SECTION" ? (
                    <label className="field" style={{ maxWidth: "360px" }}>
                        <span className="field-label">Target Section</span>
                        <select className="input" required value={form.sectionId} onChange={(e) => setForm({ ...form, sectionId: e.target.value })}>
                            <option value="">Select section...</option>
                            {(refs?.sections ?? []).map((s) => <option key={s.id} value={s.id}>{s.className} - Sec {s.name}</option>)}
                        </select>
                    </label>
                ) : null}
                <label className="field">
                    <span className="field-label">Message</span>
                    <textarea className="input" rows={3} required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Share curriculum updates, release dates, or instructions..." />
                </label>
                <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                    <label className="row-wrap" style={{ gap: "8px", fontSize: "0.88rem" }}>
                        <input type="checkbox" checked={form.publishNow} onChange={(e) => setForm({ ...form, publishNow: e.target.checked })} />
                        Publish immediately and notify recipients
                    </label>
                    <button type="submit" className="btn btn-primary"><Send size={15} /> {form.publishNow ? "Publish Announcement" : "Save Draft"}</button>
                </div>
            </form>

            {notice ? <div className="card" style={{ borderLeft: "4px solid var(--status-success-text)", padding: "12px 16px" }} role="status">{notice}</div> : null}
            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

            <div className="card stack-md">
                <h2 className="section-title" style={{ margin: 0 }}>Announcement History</h2>
                {loading ? (
                    <LoadingSkeleton rows={4} height={26} />
                ) : items.length === 0 ? (
                    <EmptyState title="No announcements yet" description="Publish your first course announcement above." />
                ) : (
                    <div className="stack-sm">
                        {items.map((a) => (
                            <div key={a.id} style={{ padding: "14px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)" }}>
                                <div className="row-wrap" style={{ justifyContent: "space-between", marginBottom: "6px" }}>
                                    <div>
                                        <strong>{a.title}</strong>
                                        <div className="text-muted" style={{ fontSize: "0.8rem" }}>
                                            {a.audienceScope}{a.className ? ` (${a.className} - ${a.sectionName})` : ""} · {a.priority} · by {a.authorName}
                                        </div>
                                    </div>
                                    <div className="row-wrap" style={{ gap: "6px" }}>
                                        <StatusBadge status={a.status} />
                                        {a.status === "PUBLISHED" ? (
                                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void courseAdminApi.archiveAnnouncement(a.id).then(() => { setNotice("Announcement unpublished."); void load(); }).catch((e) => setError(e.message))} title="Unpublish">
                                                <Archive size={14} />
                                            </button>
                                        ) : null}
                                    </div>
                                </div>
                                <p style={{ margin: 0, fontSize: "0.9rem" }}>{a.body}</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
