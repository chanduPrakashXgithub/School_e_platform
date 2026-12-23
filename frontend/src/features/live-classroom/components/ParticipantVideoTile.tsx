import { useEffect, useRef } from "react";
import { Hand, Mic, MicOff, MonitorUp, VideoOff } from "lucide-react";

export interface ParticipantVideoTileProps {
    name: string;
    role: string;
    stream: MediaStream | null;
    streamVersion?: number;
    muted?: boolean;
    isMicMuted?: boolean;
    isCameraOff?: boolean;
    isHandRaised?: boolean;
    isActiveSpeaker?: boolean;
    isScreenShare?: boolean;
    outputDeviceId?: string;
    compact?: boolean;
    onAutoplayBlocked?: () => void;
}

export function ParticipantVideoTile({
    name,
    role,
    stream,
    streamVersion = 0,
    muted = false,
    isMicMuted = true,
    isCameraOff = true,
    isHandRaised = false,
    isActiveSpeaker = false,
    isScreenShare = false,
    outputDeviceId,
    compact = false,
    onAutoplayBlocked
}: ParticipantVideoTileProps) {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    const hasLiveVideo = Boolean(
        stream &&
        stream.getVideoTracks().some((t) => t.readyState === "live" && t.enabled) &&
        !isCameraOff
    );
    const hasLiveAudio = Boolean(
        stream && stream.getAudioTracks().some((t) => t.readyState === "live")
    );

    useEffect(() => {
        const videoEl = videoRef.current;
        if (videoEl) {
            if (videoEl.srcObject !== stream) {
                videoEl.srcObject = stream;
            }
            if (stream && hasLiveVideo) {
                void videoEl.play().catch((err: unknown) => {
                    const nameErr = (err as DOMException)?.name;
                    if (nameErr === "NotAllowedError" && !muted) {
                        onAutoplayBlocked?.();
                    }
                });
            }
        }

        // Dedicated always-mounted <audio> element for remote streams so audio NEVER stops when camera is off!
        const audioEl = audioRef.current;
        if (audioEl && !muted) {
            if (audioEl.srcObject !== stream) {
                audioEl.srcObject = stream;
            }
            if (outputDeviceId && "setSinkId" in audioEl && typeof (audioEl as HTMLMediaElement & { setSinkId?: (id: string) => Promise<void> }).setSinkId === "function") {
                void (audioEl as HTMLMediaElement & { setSinkId: (id: string) => Promise<void> }).setSinkId(outputDeviceId).catch(() => {});
            }
            if (stream && hasLiveAudio) {
                void audioEl.play().catch((err: unknown) => {
                    const nameErr = (err as DOMException)?.name;
                    if (nameErr === "NotAllowedError") {
                        onAutoplayBlocked?.();
                    }
                });
            }
        }
    }, [stream, streamVersion, hasLiveVideo, hasLiveAudio, muted, outputDeviceId, onAutoplayBlocked]);

    const initials = name
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || "")
        .join("") || "?";

    return (
        <div
            style={{
                position: "relative",
                backgroundColor: "#14213D",
                borderRadius: "var(--radius-md)",
                overflow: "hidden",
                aspectRatio: isScreenShare ? "16 / 9" : compact ? "16 / 9" : "16 / 10",
                minHeight: isScreenShare ? "320px" : compact ? "110px" : "160px",
                border: isActiveSpeaker ? "3px solid #FF6B5B" : "1px solid rgba(244, 237, 224, 0.16)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
            }}
        >
            {/* Keep video element mounted & visible to decoder; overlay avatar when camera off */}
            <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{
                    width: "100%",
                    height: "100%",
                    objectFit: isScreenShare ? "contain" : "cover",
                    opacity: hasLiveVideo ? 1 : 0,
                    transition: "opacity 150ms ease"
                }}
            />

            {!muted ? <audio ref={audioRef} autoPlay playsInline style={{ display: "none" }} /> : null}

            {!hasLiveVideo ? (
                <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "6px", color: "#F4EDE0" }}>
                    <div
                        style={{
                            width: compact ? "40px" : "56px",
                            height: compact ? "40px" : "56px",
                            borderRadius: "999px",
                            backgroundColor: role === "TEACHER" ? "#FF6B5B" : "rgba(244, 237, 224, 0.18)",
                            color: "#FFFFFF",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 700,
                            fontSize: compact ? "0.95rem" : "1.2rem"
                        }}
                    >
                        {initials}
                    </div>
                    <span style={{ fontSize: "0.75rem", opacity: 0.85, display: "inline-flex", alignItems: "center", gap: "4px" }}>
                        <VideoOff size={12} /> {isCameraOff ? "Camera off" : isScreenShare ? "Waiting for shared screen..." : "Connecting video..."}
                    </span>
                </div>
            ) : null}

            {/* Top badges */}
            <div style={{ position: "absolute", top: "8px", left: "8px", right: "8px", display: "flex", justifyContent: "space-between", pointerEvents: "none" }}>
                {isScreenShare ? (
                    <span style={{ background: "#FF6B5B", color: "#fff", fontSize: "0.7rem", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                        <MonitorUp size={11} /> Shared Screen
                    </span>
                ) : <span />}
                {isHandRaised ? (
                    <span style={{ background: "#F59E0B", color: "#14213D", fontSize: "0.7rem", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", display: "inline-flex", alignItems: "center", gap: "3px" }}>
                        <Hand size={11} /> Hand Raised
                    </span>
                ) : null}
            </div>

            {/* Bottom identity bar */}
            <div
                style={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    padding: "5px 9px",
                    background: "linear-gradient(transparent, rgba(20,33,61,0.88))",
                    color: "#FFFFFF",
                    fontSize: "0.76rem",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "6px"
                }}
            >
                <span style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {name} {role === "TEACHER" ? "(Teacher)" : ""}
                </span>
                {isMicMuted ? <MicOff size={13} style={{ color: "#FCA5A5", flexShrink: 0 }} /> : <Mic size={13} style={{ color: "#86EFAC", flexShrink: 0 }} />}
            </div>
        </div>
    );
}
