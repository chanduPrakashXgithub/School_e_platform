import { useRef } from "react";
import { ChevronLeft, ChevronRight, Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import type { LiveClassroomStudioSection, StudioDraftStage } from "../../../shared/types/api";

interface LessonPresentationStageProps {
    lessonTitle: string | null;
    studioSections: LiveClassroomStudioSection[];
    classicStages?: StudioDraftStage[];
    activeSectionIndex: number;
    zoomLevel: number;
    isPresenter: boolean;
    onNavigateIndex?: (idx: number) => void;
    onZoomChange?: (zoom: number) => void;
    onSwitchLesson?: () => void;
}

export function LessonPresentationStage({
    lessonTitle,
    studioSections,
    classicStages = [],
    activeSectionIndex,
    zoomLevel,
    isPresenter,
    onNavigateIndex,
    onZoomChange,
    onSwitchLesson
}: LessonPresentationStageProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);

    // Unify Teaching Studio sections & Classic Studio stages into a single navigable deck
    const items: Array<{ label: string; title: string; body: string; badge: string; ref?: string | null }> =
        studioSections.length > 0
            ? studioSections.map((s) => ({
                label: s.sectionType.replaceAll("_", " "),
                title: s.title,
                body: s.contentText || "(Empty lesson section)",
                badge: s.origin,
                ref: s.sourceLocator
            }))
            : classicStages.flatMap((st) =>
                (st.blocks || []).map((b) => ({
                    label: st.title,
                    title: b.title || st.title,
                    body: String((b.contentData as { text?: string; body?: string } | undefined)?.text || (b.contentData as { body?: string } | undefined)?.body || "Slide content"),
                    badge: b.blockType
                }))
            );

    const safeIdx = items.length === 0 ? 0 : Math.min(Math.max(0, activeSectionIndex), items.length - 1);
    const current = items[safeIdx];

    const toggleFullscreen = () => {
        if (!containerRef.current) return;
        if (document.fullscreenElement) {
            void document.exitFullscreen().catch(() => {});
        } else {
            void containerRef.current.requestFullscreen?.().catch(() => {});
        }
    };

    return (
        <div
            ref={containerRef}
            style={{
                background: "#FFFFFF",
                borderRadius: "var(--radius-md)",
                border: "2px solid #14213D",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                minHeight: "340px"
            }}
        >
            {/* Presenter header */}
            <div style={{ background: "#14213D", color: "#FFFFFF", padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
                <div>
                    <div style={{ fontSize: "0.7rem", color: "#FF6B5B", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                        {isPresenter ? "Presenting Teaching Studio Lesson" : "Live Lesson Presentation (Synced)"}
                    </div>
                    <strong style={{ fontSize: "0.95rem" }}>{lessonTitle || "No lesson attached"}</strong>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    {onZoomChange && isPresenter ? (
                        <>
                            <button type="button" className="btn btn-sm" style={{ background: "rgba(255,255,255,0.12)", color: "#fff" }} onClick={() => onZoomChange(Math.max(75, zoomLevel - 15))} aria-label="Zoom out"><ZoomOut size={13} /></button>
                            <span style={{ fontSize: "0.75rem", minWidth: "38px", textAlign: "center" }}>{zoomLevel}%</span>
                            <button type="button" className="btn btn-sm" style={{ background: "rgba(255,255,255,0.12)", color: "#fff" }} onClick={() => onZoomChange(Math.min(160, zoomLevel + 15))} aria-label="Zoom in"><ZoomIn size={13} /></button>
                        </>
                    ) : null}
                    <button type="button" className="btn btn-sm" style={{ background: "rgba(255,255,255,0.12)", color: "#fff" }} onClick={toggleFullscreen} aria-label="Toggle fullscreen"><Maximize2 size={13} /></button>
                    {isPresenter && onSwitchLesson ? (
                        <button type="button" className="btn btn-sm" style={{ background: "#FF6B5B", color: "#fff" }} onClick={onSwitchLesson}>Switch Lesson</button>
                    ) : null}
                </div>
            </div>

            {/* Slide Canvas */}
            <div style={{ flex: 1, padding: "24px 28px", background: "#F4EDE0", overflowY: "auto" }}>
                {!current ? (
                    <div style={{ textAlign: "center", padding: "40px 16px", color: "#14213D" }}>
                        <p style={{ fontWeight: 600, margin: 0 }}>No Teaching Studio lesson attached yet.</p>
                        {isPresenter ? (
                            <p style={{ fontSize: "0.85rem", color: "#475569", marginTop: "6px" }}>
                                Click <strong>Switch Lesson</strong> to present one of your prepared lessons directly to students.
                            </p>
                        ) : (
                            <p style={{ fontSize: "0.85rem", color: "#475569", marginTop: "6px" }}>
                                Waiting for your teacher to start presenting a lesson.
                            </p>
                        )}
                    </div>
                ) : (
                    <div style={{ background: "#FFFFFF", borderRadius: "var(--radius-md)", padding: "22px 26px", boxShadow: "0 4px 16px rgba(20,33,61,0.08)", fontSize: `${Math.max(75, Math.min(160, zoomLevel))}%` }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "8px" }}>
                            <span style={{ fontSize: "0.72em", fontWeight: 700, color: "#FF6B5B", letterSpacing: "0.04em" }}>{current.label}</span>
                            <span style={{ fontSize: "0.68em", fontWeight: 700, padding: "2px 8px", borderRadius: "999px", background: "#F4EDE0", color: "#14213D" }}>{current.badge}</span>
                        </div>
                        <h3 style={{ margin: "0 0 12px", color: "#14213D", fontSize: "1.45em" }}>{current.title}</h3>
                        <pre style={{ margin: 0, whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: "1em", lineHeight: 1.6, color: "#1E293B" }}>
                            {current.body}
                        </pre>
                        {current.ref ? (
                            <div style={{ marginTop: "14px", fontSize: "0.78em", color: "#64748B", fontStyle: "italic" }}>
                                Source Reference: {current.ref}
                            </div>
                        ) : null}
                    </div>
                )}
            </div>

            {/* Footer nav */}
            <div style={{ background: "#14213D", color: "#F4EDE0", padding: "8px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "0.78rem" }}>
                    Slide {items.length === 0 ? 0 : safeIdx + 1} of {items.length}
                </span>
                {isPresenter && onNavigateIndex && items.length > 0 ? (
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <button type="button" className="btn btn-sm" style={{ background: "rgba(255,255,255,0.14)", color: "#fff" }} disabled={safeIdx <= 0} onClick={() => onNavigateIndex(safeIdx - 1)}>
                            <ChevronLeft size={14} /> Previous
                        </button>
                        <button type="button" className="btn btn-sm" style={{ background: "#FF6B5B", color: "#fff" }} disabled={safeIdx >= items.length - 1} onClick={() => onNavigateIndex(safeIdx + 1)}>
                            Next <ChevronRight size={14} />
                        </button>
                    </div>
                ) : (
                    <span style={{ fontSize: "0.74rem", opacity: 0.8 }}>Following presenter in real time</span>
                )}
            </div>
        </div>
    );
}
