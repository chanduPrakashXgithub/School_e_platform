import { createContext, useContext } from "react";
import type { StudentDashboardPreferences, TeacherPreferencesMap } from "../../shared/types/api";

export type CombinedPreferencesMap = Omit<TeacherPreferencesMap, "dashboard.widgets"> & {
    "dashboard.widgets": TeacherPreferencesMap["dashboard.widgets"];
    "student.dashboard.widgets"?: StudentDashboardPreferences;
};

export interface PreferencesContextValue {
    preferences: CombinedPreferencesMap;
    schoolTimezone: string;
    loading: boolean;
    reloadPreferences: () => Promise<void>;
    patchPreferences: (patch: Partial<CombinedPreferencesMap>) => Promise<CombinedPreferencesMap>;
    formatTime: (isoOrTime: string | null | undefined, tzOverride?: string) => string;
    formatDate: (isoOrDate: string | null | undefined, tzOverride?: string) => string;
}

export const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function usePreferences(): PreferencesContextValue {
    const ctx = useContext(PreferencesContext);
    if (!ctx) throw new Error("usePreferences must be used within PreferencesProvider");
    return ctx;
}
