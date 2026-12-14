import { ApiClientError } from "../../../shared/api/client";

export function getTimeGreeting(timezone: string): string {
    try {
        const hourStr = new Intl.DateTimeFormat("en-GB", {
            timeZone: timezone || "Asia/Kolkata",
            hour: "2-digit",
            hour12: false
        }).format(new Date());
        const hour = Number(hourStr);
        if (hour < 12) return "Good morning";
        if (hour < 17) return "Good afternoon";
        return "Good evening";
    } catch {
        return "Welcome back";
    }
}

export function getTodayIsoInTimezone(timezone: string): string {
    try {
        return new Intl.DateTimeFormat("en-CA", {
            timeZone: timezone || "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).format(new Date());
    } catch {
        return new Date().toISOString().slice(0, 10);
    }
}

export function formatErrorMessage(err: unknown, fallback = "Something went wrong. Please try again."): {
    message: string;
    code?: string;
} {
    if (err instanceof ApiClientError) {
        return { message: err.message, code: err.code };
    }
    if (err instanceof Error && err.message) {
        return { message: err.message };
    }
    return { message: fallback };
}

/**
 * Ensures any actionPath stored on backend notifications/records navigates strictly
 * within the Student Portal (`/student/...`). Rejects teacher/external paths cleanly.
 */
export function resolveSafeStudentActionPath(
    actionPath: string | null | undefined,
    sourceType?: string | null,
    sourceId?: string | null
): string | null {
    if (actionPath && actionPath.startsWith("/student/")) {
        return actionPath;
    }
    const upperType = String(sourceType || "").toUpperCase();
    if (upperType.includes("ASSESSMENT") && sourceId) {
        return `/student/assessments/${sourceId}`;
    }
    if (upperType.includes("CLASSROOM") || upperType.includes("SESSION")) {
        return "/student/live-classroom";
    }
    if (upperType.includes("ANNOUNCEMENT")) {
        return "/student/notifications?tab=announcements";
    }
    if (upperType.includes("LESSON") && sourceId) {
        return `/student/lessons/${sourceId}`;
    }
    return null;
}

export function formatCountdownSeconds(totalSeconds: number): string {
    if (totalSeconds <= 0) return "00:00";
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = Math.floor(totalSeconds % 60);
    const mm = String(mins).padStart(2, "0");
    const ss = String(secs).padStart(2, "0");
    return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function getStudentInitials(name: string | undefined | null): string {
    return (name || "S")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || "")
        .join("") || "S";
}
