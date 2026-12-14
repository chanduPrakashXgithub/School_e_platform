import React, { useCallback, useEffect, useState } from "react";
import { Bookmark, Eye, FolderPlus, Plus, Send, Star, Trash2 } from "lucide-react";
import { apiRequest, resolveApiUrl, uploadBinaryWithTicket } from "../../shared/api/client";
import { usePreferences } from "../preferences/preferencesContextDef";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    ModalDialog,
    PaginationControls,
    StatusBadge
} from "../../shared/components/StateViews";
import type { PaginationMeta, StudioContextData, TeachingResourceItem } from "../../shared/types/api";

export function ResourcesPage() {
    const { formatDate } = usePreferences();

    const [viewMode, setViewMode] = useState<"catalog" | "mine" | "favorites">("catalog");
    const [resources, setResources] = useState<TeachingResourceItem[]>([]);
    const [pagination, setPagination] = useState<PaginationMeta | null>(null);
    const [search, setSearch] = useState("");
    const [resourceType, setResourceType] = useState("");
    const [page, setPage] = useState(1);

    const [collections, setCollections] = useState<Array<{ collectionId: string; title: string; description: string | null; itemCount: number }>>([]);
    const [favoritesIds, setFavoritesIds] = useState<Set<string>>(new Set());
    const [studioCtx, setStudioCtx] = useState<StudioContextData | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    // Create Resource Modal
    const [createOpen, setCreateOpen] = useState(false);
    const [resTitle, setResTitle] = useState("");
    const [resType, setResType] = useState("EXTERNAL_LINK");
    const [resSubjectId, setResSubjectId] = useState("");
    const [resUrl, setResUrl] = useState("");
    const [resFile, setResFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);

    // Create Collection Modal
    const [collOpen, setCollOpen] = useState(false);
    const [collTitle, setCollTitle] = useState("");

    // Preview Modal
    const [previewInfo, setPreviewInfo] = useState<{ title: string; previewType: string; signedUrl?: string; contentData?: Record<string, unknown> } | null>(null);

    useEffect(() => {
        apiRequest<StudioContextData>("/api/v1/teacher/teaching-context")
            .then((ctx) => {
                setStudioCtx(ctx);
                if (ctx.subjects.length > 0 && !resSubjectId) setResSubjectId(ctx.subjects[0].subjectId);
            })
            .catch(() => {});
    }, [resSubjectId]);

    const loadResources = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [collList, favList] = await Promise.all([
                apiRequest<typeof collections>("/api/v1/teacher/resource-collections"),
                apiRequest<TeachingResourceItem[]>("/api/v1/teacher/resource-favorites")
            ]);
            setCollections(collList ?? []);
            setFavoritesIds(new Set((favList ?? []).map((f) => f.contentItemId)));

            if (viewMode === "favorites") {
                setResources(favList ?? []);
                setPagination(null);
            } else if (viewMode === "mine") {
                const res = await apiRequest<{ resources: TeachingResourceItem[]; pagination: PaginationMeta }>("/api/v1/teacher/my-resources", {
                    query: { search: search.trim() || undefined, resourceType: resourceType || undefined, page, limit: 12 }
                });
                setResources(res.resources ?? []);
                setPagination(res.pagination);
            } else {
                const res = await apiRequest<{ resources: TeachingResourceItem[]; pagination: PaginationMeta }>("/api/v1/teacher/resources", {
                    query: { search: search.trim() || undefined, resourceType: resourceType || undefined, page, limit: 12 }
                });
                setResources(res.resources ?? []);
                setPagination(res.pagination);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load teaching resources");
        } finally {
            setLoading(false);
        }
    }, [viewMode, search, resourceType, page]);

    useEffect(() => {
        void loadResources();
    }, [loadResources]);

    const handleCreateResource = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setNotice(null);
        if (!resSubjectId || !resTitle.trim()) return;
        setUploading(true);
        try {
            let mediaAssetId: string | null = null;
            if (resFile) {
                const assetType = resFile.type === "application/pdf" ? "PDF" : resFile.type.startsWith("image/") ? "IMAGE" : "DOCUMENT";
                const reqTicket = await apiRequest<{ mediaAssetId: string; uploadUrl: string }>("/api/v1/teacher/media/upload-requests", {
                    method: "POST",
                    body: {
                        assetType,
                        originalFilename: resFile.name,
                        mimeType: resFile.type,
                        expectedByteSize: resFile.size
                    }
                });
                await uploadBinaryWithTicket(reqTicket.uploadUrl, resFile);
                await apiRequest(`/api/v1/teacher/media/${reqTicket.mediaAssetId}/complete`, { method: "POST", body: {} });
                mediaAssetId = reqTicket.mediaAssetId;
            }

            await apiRequest("/api/v1/teacher/my-resources", {
                method: "POST",
                body: {
                    subjectId: resSubjectId,
                    resourceType: resType,
                    title: resTitle.trim(),
                    mediaAssetId,
                    externalUrl: resType === "EXTERNAL_LINK" && resUrl.trim() ? resUrl.trim() : undefined
                }
            });
            setCreateOpen(false);
            setResTitle("");
            setResUrl("");
            setResFile(null);
            setNotice("Personal resource registered.");
            setViewMode("mine");
            await loadResources();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create resource");
        } finally {
            setUploading(false);
        }
    };

    const toggleFavorite = async (itemId: string) => {
        try {
            if (favoritesIds.has(itemId)) {
                await apiRequest(`/api/v1/teacher/resource-favorites/${itemId}`, { method: "DELETE" });
            } else {
                await apiRequest("/api/v1/teacher/resource-favorites", { method: "POST", body: { contentItemId: itemId } });
            }
            await loadResources();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Favorite update failed");
        }
    };

    const handlePreview = async (item: TeachingResourceItem) => {
        if (!item.currentPublishedVersionId) {
            setError("Resource has no published version yet.");
            return;
        }
        try {
            const p = await apiRequest<{ previewType: string; signedUrl?: string; contentData?: Record<string, unknown> }>(
                `/api/v1/teacher/resources/${item.contentItemId}/versions/${item.currentPublishedVersionId}/preview`,
                { method: "POST", body: {} }
            );
            setPreviewInfo({ title: item.title, ...p });
        } catch (err) {
            setError(err instanceof Error ? err.message : "Preview unavailable");
        }
    };

    const uniqueSubjects = Array.from(
        new Map((studioCtx?.subjects ?? []).map((s) => [s.subjectId, { subjectId: s.subjectId, subjectName: s.subjectName }])).values()
    );

    return (
        <div className="stack-lg">
            {error ? <ErrorBanner message={error} /> : null}
            {notice ? (
                <div role="status" className="card" style={{ backgroundColor: "var(--status-success-bg)", borderColor: "var(--status-success-border)", color: "var(--status-success-text)", padding: "12px 16px" }}>
                    {notice}
                </div>
            ) : null}

            <section className="card">
                <div className="row-between" style={{ flexWrap: "wrap", gap: "10px" }}>
                    <div className="row-wrap" role="tablist">
                        <button type="button" role="tab" aria-selected={viewMode === "catalog"} className={viewMode === "catalog" ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"} onClick={() => { setViewMode("catalog"); setPage(1); }}>
                            Library Catalog
                        </button>
                        <button type="button" role="tab" aria-selected={viewMode === "mine"} className={viewMode === "mine" ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"} onClick={() => { setViewMode("mine"); setPage(1); }}>
                            My Resources
                        </button>
                        <button type="button" role="tab" aria-selected={viewMode === "favorites"} className={viewMode === "favorites" ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"} onClick={() => { setViewMode("favorites"); setPage(1); }}>
                            <Star size={14} /> Favorites ({favoritesIds.size})
                        </button>
                    </div>

                    <div className="row-wrap" style={{ gap: "8px" }}>
                        <input
                            type="search"
                            aria-label="Search teaching resources"
                            className="input"
                            placeholder="Search resources..."
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                            style={{ width: "210px" }}
                        />
                        <select aria-label="Filter resource type" className="select" value={resourceType} onChange={(e) => { setResourceType(e.target.value); setPage(1); }} style={{ width: "auto" }}>
                            <option value="">All Types</option>
                            <option value="PDF">PDF</option>
                            <option value="IMAGE">Image</option>
                            <option value="DOCUMENT">Document</option>
                            <option value="EXTERNAL_LINK">External Link</option>
                        </select>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCollOpen(true)}>
                            <FolderPlus size={14} /> New Collection
                        </button>
                        <button type="button" className="btn btn-accent btn-sm" onClick={() => setCreateOpen(true)}>
                            <Plus size={14} /> Upload Resource
                        </button>
                    </div>
                </div>
            </section>

            <div className="dashboard-main-grid" style={{ gridTemplateColumns: "minmax(0, 1.9fr) minmax(240px, 0.85fr)" }}>
                <section className="card">
                    {loading ? (
                        <LoadingSkeleton rows={5} />
                    ) : resources.length === 0 ? (
                        <EmptyState title="No resources found" description="Upload teaching files, add safe HTTPS references, or inspect approved library items." />
                    ) : (
                        <div className="stack-sm">
                            {resources.map((r) => (
                                <div key={r.contentItemId} className="card-elevated">
                                    <div className="row-between">
                                        <div className="row-wrap" style={{ gap: "6px" }}>
                                            <StatusBadge status={r.resourceType} tone="navy" />
                                            <StatusBadge status={r.approvalStatus} />
                                            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{r.subjectName}</span>
                                        </div>
                                        <span style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>{formatDate(r.updatedAt)}</span>
                                    </div>
                                    <div style={{ fontWeight: 700, marginTop: "6px" }}>{r.title}</div>
                                    <div className="row-wrap" style={{ marginTop: "8px", gap: "6px" }}>
                                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handlePreview(r)}>
                                            <Eye size={13} /> Preview
                                        </button>
                                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void toggleFavorite(r.contentItemId)}>
                                            <Bookmark size={13} /> {favoritesIds.has(r.contentItemId) ? "Unfavorite" : "Favorite"}
                                        </button>
                                        {r.ownershipType === "TEACHER_PRIVATE" && r.approvalStatus !== "PENDING_REVIEW" && r.approvalStatus !== "APPROVED" ? (
                                            <button
                                                type="button"
                                                className="btn btn-primary btn-sm"
                                                onClick={async () => {
                                                    await apiRequest(`/api/v1/teacher/resources/${r.contentItemId}/submit-for-review`, { method: "POST", body: {} });
                                                    setNotice("Submitted for editorial school approval.");
                                                    await loadResources();
                                                }}
                                            >
                                                <Send size={13} /> Submit for Review
                                            </button>
                                        ) : null}
                                    </div>
                                </div>
                            ))}
                            {pagination ? (
                                <PaginationControls page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} onPageChange={setPage} />
                            ) : null}
                        </div>
                    )}
                </section>

                <section className="card">
                    <div className="card-header">
                        <h2 className="card-title">Personal Collections</h2>
                    </div>
                    {collections.length === 0 ? (
                        <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", margin: 0 }}>Create personal folders to organize reference material.</p>
                    ) : (
                        <div className="stack-sm">
                            {collections.map((c) => (
                                <div key={c.collectionId} className="row-between card-elevated" style={{ padding: "10px 12px" }}>
                                    <div>
                                        <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{c.title}</div>
                                        <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{c.itemCount} items</div>
                                    </div>
                                    <button
                                        type="button"
                                        className="btn btn-ghost btn-sm"
                                        aria-label={`Delete collection ${c.title}`}
                                        onClick={async () => {
                                            await apiRequest(`/api/v1/teacher/resource-collections/${c.collectionId}`, { method: "DELETE" });
                                            await loadResources();
                                        }}
                                    >
                                        <Trash2 size={13} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            <ModalDialog open={createOpen} title="Register Personal Teaching Resource" onClose={() => setCreateOpen(false)}>
                <form onSubmit={handleCreateResource} className="stack-md">
                    <label className="field">
                        <span className="field-label">Resource Title</span>
                        <input className="input" value={resTitle} onChange={(e) => setResTitle(e.target.value)} required />
                    </label>
                    <div className="grid-2">
                        <label className="field">
                            <span className="field-label">Subject</span>
                            <select className="select" value={resSubjectId} onChange={(e) => setResSubjectId(e.target.value)} required>
                                {uniqueSubjects.map((s) => <option key={s.subjectId} value={s.subjectId}>{s.subjectName}</option>)}
                            </select>
                        </label>
                        <label className="field">
                            <span className="field-label">Resource Type</span>
                            <select className="select" value={resType} onChange={(e) => setResType(e.target.value)}>
                                <option value="EXTERNAL_LINK">External HTTPS Link</option>
                                <option value="PDF">PDF Document</option>
                                <option value="IMAGE">Image / Diagram</option>
                                <option value="DOCUMENT">Document</option>
                            </select>
                        </label>
                    </div>
                    {resType === "EXTERNAL_LINK" ? (
                        <label className="field">
                            <span className="field-label">Public HTTPS URL</span>
                            <input type="url" className="input" value={resUrl} onChange={(e) => setResUrl(e.target.value)} placeholder="https://..." required />
                        </label>
                    ) : (
                        <label className="field">
                            <span className="field-label">Attach File (PDF / Image)</span>
                            <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(e) => setResFile(e.target.files?.[0] || null)} />
                        </label>
                    )}
                    <div className="row-wrap" style={{ justifyContent: "flex-end" }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
                        <button type="submit" className="btn btn-primary" disabled={uploading}>{uploading ? "Saving..." : "Save Resource"}</button>
                    </div>
                </form>
            </ModalDialog>

            <ModalDialog open={collOpen} title="Create Resource Collection" onClose={() => setCollOpen(false)} maxWidth="420px">
                <form
                    onSubmit={async (e) => {
                        e.preventDefault();
                        if (!collTitle.trim()) return;
                        await apiRequest("/api/v1/teacher/resource-collections", { method: "POST", body: { title: collTitle.trim() } });
                        setCollTitle("");
                        setCollOpen(false);
                        await loadResources();
                    }}
                    className="stack-md"
                >
                    <label className="field">
                        <span className="field-label">Collection Name</span>
                        <input className="input" value={collTitle} onChange={(e) => setCollTitle(e.target.value)} required />
                    </label>
                    <div className="row-wrap" style={{ justifyContent: "flex-end" }}>
                        <button type="submit" className="btn btn-primary">Create Collection</button>
                    </div>
                </form>
            </ModalDialog>

            <ModalDialog open={Boolean(previewInfo)} title={previewInfo?.title || "Resource Preview"} onClose={() => setPreviewInfo(null)}>
                {previewInfo ? (
                    <div className="stack-sm">
                        <StatusBadge status={previewInfo.previewType} />
                        {previewInfo.signedUrl ? (
                            <a href={resolveApiUrl(previewInfo.signedUrl)} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm" style={{ width: "fit-content" }}>
                                Open Signed Resource File
                            </a>
                        ) : null}
                        {previewInfo.contentData?.url ? (
                            <a href={String(previewInfo.contentData.url)} target="_blank" rel="noreferrer" style={{ color: "var(--brand-coral-text)" }}>
                                {String(previewInfo.contentData.url)}
                            </a>
                        ) : null}
                    </div>
                ) : null}
            </ModalDialog>
        </div>
    );
}
