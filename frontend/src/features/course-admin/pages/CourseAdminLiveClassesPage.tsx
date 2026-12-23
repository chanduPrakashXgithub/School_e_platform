import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { EmptyState, ErrorBanner, LoadingSkeleton, StatusBadge } from "../../../shared/components/StateViews";
import { courseAdminPlatformApi, type AdminLiveClassItem } from "../api/course-admin-platform.api";

export function CourseAdminLiveClassesPage() {
    const [items, setItems] = useState<AdminLiveClassItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true); setError(null);
        try {
            const res = await courseAdminPlatformApi.listLiveClasses();
            setItems(res.items);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load live classes.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { void load(); }, [load]);

    return (
        <div className="stack-lg">
            <div className="card row-wrap" style={{ justifyContent: "space-between" }}>
                <div>
                    <h2 className="section-title" style={{ margin: 0 }}>School-Wide Live Classroom Oversight</h2>
                    <p className="text-muted" style={{ margin: "2px 0 0", fontSize: "0.85rem" }}>Monitor scheduled, active, and completed live teaching sessions and recording status.</p>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => void load()}><RefreshCw size={14} /> Refresh</button>
            </div>
            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
            <div className="card">
                {loading ? (
                    <LoadingSkeleton rows={5} height={26} />
                ) : items.length === 0 ? (
                    <EmptyState title="No live classes scheduled yet" description="Sessions scheduled by teachers will appear here." />
                ) : (
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead><tr><th>Session</th><th>Teacher</th><th>Class / Section</th><th>Subject</th><th>Status</th><th>Participants</th><th>Recordings</th></tr></thead>
                            <tbody>
                                {items.map((s) => (
                                    <tr key={s.id}>
                                        <td><strong>{s.sessionTitle}</strong></td>
                                        <td>{s.teacherName}</td>
                                        <td>{s.className} - {s.sectionName}</td>
                                        <td>{s.subjectName}</td>
                                        <td><StatusBadge status={s.sessionStatus} /></td>
                                        <td>{s.studentParticipants}</td>
                                        <td>{s.recordingsCount}</td>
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
