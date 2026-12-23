import React, { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../shared/api/client";
import { useAuth } from "../auth/authContextDef";
import type { CombinedPreferencesMap } from "./preferencesContextDef";
import { PreferencesContext } from "./preferencesContextDef";

const DEFAULT_PREFERENCES: CombinedPreferencesMap = {
    "ui.theme": "light",
    "ui.language": "en",
    "ui.dateFormat": "YYYY-MM-DD",
    "ui.timeFormat": "12h",
    "ui.displayTimezone": "Asia/Kolkata",
    "accessibility.highContrast": false,
    "accessibility.reducedMotion": false,
    "dashboard.widgets": {
        layoutMode: "STANDARD",
        visibleWidgets: [
            "SUMMARY",
            "TODAY_CLASSES",
            "UPCOMING_CLASSES",
            "PENDING_WORK",
            "ALERTS",
            "QUICK_ACTIONS"
        ],
        defaultUpcomingDays: 7,
        compactMode: false
    },
    "student.dashboard.widgets": {
        layoutMode: "STANDARD",
        visibleWidgets: [
            "ENROLLED_SUBJECTS",
            "CONTINUE_LEARNING",
            "TODAY_CLASSES",
            "UPCOMING_CLASSES",
            "UPCOMING_ASSESSMENTS",
            "LIVE_SESSIONS",
            "RECENT_NOTIFICATIONS",
            "PROGRESS_SUMMARY"
        ],
        compactMode: false
    }
};

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
    const { user, token } = useAuth();
    const [preferences, setPreferences] = useState<CombinedPreferencesMap>(DEFAULT_PREFERENCES);
    const [schoolTimezone, setSchoolTimezone] = useState<string>("Asia/Kolkata");
    const [loading, setLoading] = useState<boolean>(false);

    const resolveEndpointForRole = (role: string | undefined): string | null => {
        if (role === "TEACHER") return "/api/v1/teacher/preferences";
        if (role === "STUDENT") return "/api/v1/student/preferences";
        if (role === "CONTENT_ADMIN") return "/api/v1/course-admin/preferences";
        return null;
    };

    const reloadPreferences = useCallback(async () => {
        const endpoint = resolveEndpointForRole(user?.role);
        if (!token || !endpoint) return;
        setLoading(true);
        try {
            const data = await apiRequest<{ preferences: Partial<CombinedPreferencesMap>; schoolTimezone: string }>(endpoint);
            setPreferences({
                ...DEFAULT_PREFERENCES,
                ...data.preferences
            });
            setSchoolTimezone(data.schoolTimezone || "Asia/Kolkata");
        } catch {
            // Keep safe defaults if preferences fail to load
        } finally {
            setLoading(false);
        }
    }, [token, user?.role]);

    useEffect(() => {
        if (!token || !resolveEndpointForRole(user?.role)) {
            setPreferences(DEFAULT_PREFERENCES);
            setSchoolTimezone("Asia/Kolkata");
            setLoading(false);
            return;
        }
        void reloadPreferences();
    }, [token, user?.role, reloadPreferences]);

    useEffect(() => {
        const root = document.documentElement;
        const themeSetting = preferences["ui.theme"];
        const resolvedTheme: "light" | "dark" = themeSetting === "dark" ? "dark" : "light";
        root.setAttribute("data-theme", resolvedTheme);
        root.setAttribute("data-contrast", preferences["accessibility.highContrast"] ? "high" : "normal");
        root.setAttribute("data-reduced-motion", preferences["accessibility.reducedMotion"] ? "true" : "false");
    }, [preferences]);

    const patchPreferences = useCallback(async (patch: Partial<CombinedPreferencesMap>) => {
        const endpoint = resolveEndpointForRole(user?.role);
        if (!endpoint) {
            throw new Error("Preferences are not available for this portal role.");
        }
        const updated = await apiRequest<{ preferences: Partial<CombinedPreferencesMap>; schoolTimezone: string }>(endpoint, {
            method: "PATCH",
            body: patch
        });
        const merged = { ...DEFAULT_PREFERENCES, ...updated.preferences };
        setPreferences(merged);
        setSchoolTimezone(updated.schoolTimezone || schoolTimezone);
        return merged;
    }, [schoolTimezone, user?.role]);

    const formatTime = useCallback((isoOrTime: string | null | undefined, tzOverride?: string) => {
        if (!isoOrTime) return "—";
        if (/^\d{2}:\d{2}(:\d{2})?$/.test(isoOrTime)) {
            const [hStr, mStr] = isoOrTime.split(":");
            const h = Number(hStr);
            if (preferences["ui.timeFormat"] === "24h") {
                return `${String(h).padStart(2, "0")}:${mStr}`;
            }
            const suffix = h >= 12 ? "PM" : "AM";
            const hour12 = h % 12 === 0 ? 12 : h % 12;
            return `${hour12}:${mStr} ${suffix}`;
        }
        const dt = new Date(isoOrTime);
        if (Number.isNaN(dt.getTime())) return String(isoOrTime);
        try {
            return new Intl.DateTimeFormat("en-US", {
                timeZone: tzOverride || schoolTimezone || preferences["ui.displayTimezone"],
                hour: "numeric",
                minute: "2-digit",
                hour12: preferences["ui.timeFormat"] !== "24h"
            }).format(dt);
        } catch {
            return dt.toLocaleTimeString();
        }
    }, [preferences, schoolTimezone]);

    const formatDate = useCallback((isoOrDate: string | null | undefined, tzOverride?: string) => {
        if (!isoOrDate) return "—";
        const isoMatch = String(isoOrDate).match(/^(\d{4})-(\d{2})-(\d{2})$/);
        let year: string;
        let month: string;
        let day: string;
        if (isoMatch) {
            [, year, month, day] = isoMatch;
        } else {
            const dt = new Date(isoOrDate);
            if (Number.isNaN(dt.getTime())) return String(isoOrDate);
            try {
                const parts = new Intl.DateTimeFormat("en-CA", {
                    timeZone: tzOverride || schoolTimezone || preferences["ui.displayTimezone"],
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit"
                }).formatToParts(dt);
                const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
                year = map.year;
                month = map.month;
                day = map.day;
            } catch {
                return isoOrDate.slice(0, 10);
            }
        }
        const fmt = preferences["ui.dateFormat"];
        if (fmt === "DD/MM/YYYY") return `${day}/${month}/${year}`;
        if (fmt === "MM/DD/YYYY") return `${month}/${day}/${year}`;
        return `${year}-${month}-${day}`;
    }, [preferences, schoolTimezone]);

    return (
        <PreferencesContext.Provider
            value={{
                preferences,
                schoolTimezone,
                loading,
                reloadPreferences,
                patchPreferences,
                formatTime,
                formatDate
            }}
        >
            {children}
        </PreferencesContext.Provider>
    );
}
