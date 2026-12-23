import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { EmptyState, ErrorBanner, LoadingSkeleton, StatusBadge } from "../../../shared/components/StateViews";
import { courseAdminPlatformApi, type ProcessingJobItem } from "../api/course-admin-platform.api";

export function ProcessingQueuePage() {
    const [items, setItems] = useState<ProcessingJobItem[]>([]);
    const [filter, setFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true); setError(null);
        try {
            const res = await courseAdminPlatformApi.listProcessingQueue(filter);
            setItems(res.items);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load processing queue.");
        } finally {
            setLoading(false);
        }
    }, [filter]);

    useEffect(() => { void load(); }, [load]);

    const handleRetry = async (jobId: string) => {
        setError(null); setNotice(null);
        try {
            await courseAdminPlatformApi.retryProcessingJob(jobId);
            setNotice("Processing job re-executed.");
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Retry failed.");
        }
    };

    return (
        <div className="stack-lg">
            <div className="card row-wrap" style={{ justifyContent: "space-between" }}>
                <select className="input" style={{ width: "auto" }} value={filter} onChange={(e) => setFilter(e.target.value)}>
                    <option value="ALL">All Jobs</option>
                    <option value="QUEUED">Queued</option>
                    <option value="PROCESSING">Processing</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="FAILED">Failed</option>
                </select>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => void load()}><RefreshCw size={14} /> Refresh</button>
            </div>
            {notice ? <div className="card" style={{ borderLeft: "4px solid var(--status-success-text)", padding: "12px 16px" }}>{notice}</div> : null}
            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
            <div className="card">
                {loading ? (
                    <LoadingSkeleton rows={5} height={26} />
                ) : items.length === 0 ? (
                    <EmptyState title="Processing queue is empty" description="File extraction jobs appear here when resources are uploaded." />
                ) : (
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead><tr><th>Resource</th><th>Job Type</th><th>Attempts</th><th>Status</th><th>Result / Error</th><th>Action</th></tr></thead>
                            <tbody>
                                {items.map((j) => (
                                    <tr key={j.id}>
                                        <td><strong>{j.resourceTitle}</strong><div className="text-muted" style={{ fontSize: "0.76rem" }}>{j.sourceMethod}</div></td>
                                        <td>{j.jobType}</td>
                                        <td>{j.attemptCount} / {j.maxAttempts}</td>
                                        <td><StatusBadge status={j.status} /></td>
                                        <td style={{ fontSize: "0.82rem" }}>{j.errorMessage || j.resourceProcessingStatus}</td>
                                        <td>
                                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleRetry(j.id)}>
                                                <RefreshCw size={13} /> Retry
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
    );
}
