import React, { useEffect } from "react";
import { AlertCircle, AlertTriangle, ChevronLeft, ChevronRight, Inbox, RefreshCw, ShieldAlert } from "lucide-react";

export function LoadingSkeleton({ rows = 3, height = 18 }: { rows?: number; height?: number }) {
    return (
        <div className="stack-sm" role="status" aria-label="Loading content">
            {Array.from({ length: rows }).map((_, i) => (
                <div
                    key={i}
                    className="skeleton"
                    style={{
                        height: `${height}px`,
                        width: i === rows - 1 ? "72%" : "100%"
                    }}
                />
            ))}
            <span className="sr-only">Loading...</span>
        </div>
    );
}

export function EmptyState({
    title,
    description,
    action,
    icon
}: {
    title: string;
    description: string;
    action?: React.ReactNode;
    icon?: React.ReactNode;
}) {
    return (
        <div
            style={{
                padding: "28px 18px",
                textAlign: "center",
                border: "1px dashed var(--border-strong)",
                borderRadius: "var(--radius-md)",
                backgroundColor: "var(--brand-cream-soft)"
            }}
        >
            <div style={{ display: "inline-flex", padding: "10px", borderRadius: "999px", backgroundColor: "var(--brand-surface-elevated)", color: "var(--brand-navy)", marginBottom: "10px" }}>
                {icon ?? <Inbox size={20} aria-hidden="true" />}
            </div>
            <div style={{ fontWeight: 700, fontSize: "0.96rem", color: "var(--text-primary)" }}>{title}</div>
            <p style={{ margin: "6px auto 0", maxWidth: "420px", fontSize: "0.86rem", color: "var(--text-secondary)" }}>{description}</p>
            {action ? <div style={{ marginTop: "14px" }}>{action}</div> : null}
        </div>
    );
}

export function ErrorBanner({
    title = "Unable to load data",
    message,
    code,
    onRetry
}: {
    title?: string;
    message: string;
    code?: string;
    onRetry?: () => void;
}) {
    return (
        <div
            role="alert"
            style={{
                padding: "12px 14px",
                borderRadius: "var(--radius-sm)",
                backgroundColor: "var(--status-danger-bg)",
                border: "1px solid var(--status-danger-border)",
                color: "var(--status-danger-text)",
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: "12px"
            }}
        >
            <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
                <div>
                    <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{title}</div>
                    <div style={{ fontSize: "0.85rem", marginTop: "2px" }}>
                        {message}
                        {code ? <span style={{ opacity: 0.78 }}> ({code})</span> : null}
                    </div>
                </div>
            </div>
            {onRetry ? (
                <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
                    <RefreshCw size={14} aria-hidden="true" /> Retry
                </button>
            ) : null}
        </div>
    );
}

export function UnavailableNotice({
    label,
    reason,
    onRetry
}: {
    label: string;
    reason: string;
    onRetry?: () => void;
}) {
    return (
        <div
            role="status"
            style={{
                padding: "14px 16px",
                borderRadius: "var(--radius-sm)",
                backgroundColor: "var(--status-warning-bg)",
                border: "1px solid var(--status-warning-border)",
                color: "var(--status-warning-text)",
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: "12px"
            }}
        >
            <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
                <div>
                    <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{label} — Unavailable</div>
                    <div style={{ fontSize: "0.84rem", marginTop: "2px" }}>{reason}</div>
                </div>
            </div>
            {onRetry ? (
                <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
                    <RefreshCw size={14} aria-hidden="true" /> Retry
                </button>
            ) : null}
        </div>
    );
}

export function StatusBadge({
    status,
    tone
}: {
    status: string;
    tone?: "navy" | "coral" | "success" | "warning" | "danger" | "neutral";
}) {
    const upper = String(status || "").toUpperCase();
    const resolvedTone =
        tone ??
        (["LIVE", "ACTIVE", "PUBLISHED", "READY", "AVAILABLE", "SUCCESS", "DEMONSTRATED", "GRADED", "RELEASED", "APPROVED", "COMPLETED"].includes(upper)
            ? "success"
            : ["HIGH", "OVERDUE", "CANCELLED", "REJECTED", "WITHDRAWN", "NEEDS REVIEW", "NEEDS_REVIEW", "UNAVAILABLE"].includes(upper)
                ? "danger"
                : ["DRAFT", "WAITING", "PENDING", "PENDING_MANUAL_GRADING", "PENDING_REVIEW", "DEVELOPING", "PARTIAL", "SCHEDULED", "INSUFFICIENT_DATA"].includes(upper)
                    ? "warning"
                    : ["PRIORITY", "URGENT"].includes(upper)
                        ? "coral"
                        : "neutral");

    return <span className={`badge badge-${resolvedTone}`}>{status.replace(/_/g, " ")}</span>;
}

export function PaginationControls({
    page,
    totalPages,
    total,
    onPageChange
}: {
    page: number;
    totalPages: number;
    total: number;
    onPageChange: (nextPage: number) => void;
}) {
    if (total === 0) return null;
    const safeTotalPages = Math.max(1, totalPages);
    return (
        <div className="row-between" style={{ paddingTop: "10px", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
            <span>
                Page {page} of {safeTotalPages} ({total} total)
            </span>
            <div className="row-wrap" style={{ gap: "6px" }}>
                <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                    aria-label="Previous page"
                >
                    <ChevronLeft size={14} aria-hidden="true" /> Prev
                </button>
                <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page >= safeTotalPages}
                    onClick={() => onPageChange(page + 1)}
                    aria-label="Next page"
                >
                    Next <ChevronRight size={14} aria-hidden="true" />
                </button>
            </div>
        </div>
    );
}

export function ModalDialog({
    open,
    title,
    onClose,
    children,
    maxWidth = "640px"
}: {
    open: boolean;
    title: string;
    onClose: () => void;
    children: React.ReactNode;
    maxWidth?: string;
}) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    if (!open) return null;
    return (
        <div
            className="backdrop"
            role="presentation"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="modal-card" role="dialog" aria-modal="true" aria-label={title} style={{ width: `min(${maxWidth}, 100%)` }}>
                <div className="row-between" style={{ marginBottom: "14px", borderBottom: "1px solid var(--border-subtle)", paddingBottom: "10px" }}>
                    <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700 }}>{title}</h2>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close dialog">
                        Close
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}

export function ConfirmDialog({
    open,
    title,
    message,
    confirmLabel = "Confirm",
    destructive = false,
    busy = false,
    onConfirm,
    onCancel
}: {
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    destructive?: boolean;
    busy?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    return (
        <ModalDialog open={open} title={title} onClose={onCancel} maxWidth="460px">
            <div className="stack-md">
                <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                    <AlertTriangle size={20} style={{ color: destructive ? "var(--brand-coral-text)" : "var(--brand-navy)", flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
                    <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--text-secondary)" }}>{message}</p>
                </div>
                <div className="row-wrap" style={{ justifyContent: "flex-end" }}>
                    <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
                        Cancel
                    </button>
                    <button type="button" className={destructive ? "btn btn-accent" : "btn btn-primary"} onClick={onConfirm} disabled={busy}>
                        {busy ? "Working..." : confirmLabel}
                    </button>
                </div>
            </div>
        </ModalDialog>
    );
}
