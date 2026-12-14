import { createContext, useContext } from "react";
import type { TeacherPreferencesMap } from "../../shared/types/api";

export interface PreferencesContextValue {
    preferences: TeacherPreferencesMap;
    schoolTimezone: string;
    loading: boolean;
    reloadPreferences: () => Promise<void>;
    patchPreferences: (patch: Partial<TeacherPreferencesMap>) => Promise<TeacherPreferencesMap>;
    formatTime: (isoOrTime: string | null | undefined, tzOverride?: string) => string;
    formatDate: (isoOrDate: string | null | undefined, tzOverride?: string) => string;
}

export const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function usePreferences(): PreferencesContextValue {
    const ctx = useContext(PreferencesContext);
    if (!ctx) throw new Error("usePreferences must be used within PreferencesProvider");
    return ctx;
}
