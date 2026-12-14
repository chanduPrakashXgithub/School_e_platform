import { apiRequest } from "../../../shared/api/client";
import type { StudentPreferencesMap, StudentProfileResponse } from "../../../shared/types/api";

export interface StudentPrivacySummary {
    readOnlyInstitutionalFields: Array<{ field: string; owner: string; reason: string }>;
    restrictedFieldsExcludedFromSelfProfile: string[];
    selfEditableFields: Array<{ field: string; maxLength?: number; maxBytes?: number; allowedMimeTypes?: string[] }>;
    selfEditablePreferences: string[];
}

export interface StudentSessionItem {
    sessionId: string;
    userAgent: string | null;
    ipAddress: string | null;
    createdAt: string;
    expiresAt: string;
    lastSeenAt: string | null;
    isCurrentSession: boolean;
}

export const studentProfileApi = {
    getProfile(): Promise<StudentProfileResponse> {
        return apiRequest("/api/v1/student/profile");
    },

    updateProfile(body: {
        preferredName?: string | null;
        bio?: string | null;
        expectedVersion?: number;
    }): Promise<StudentProfileResponse> {
        return apiRequest("/api/v1/student/profile", {
            method: "PATCH",
            body
        });
    },

    getPrivacySummary(): Promise<StudentPrivacySummary> {
        return apiRequest("/api/v1/student/profile/privacy-summary");
    },

    requestAvatarUpload(body: {
        originalFilename: string;
        mimeType: string;
        fileSizeBytes: number;
    }): Promise<{ mediaAssetId: string; uploadUrl: string; expiresInSeconds: number }> {
        return apiRequest("/api/v1/student/profile/image/upload-request", {
            method: "POST",
            body
        });
    },

    completeAvatarUpload(mediaAssetId: string): Promise<{ avatar: StudentProfileResponse["profile"]["avatar"] }> {
        return apiRequest("/api/v1/student/profile/image/complete", {
            method: "POST",
            body: { mediaAssetId }
        });
    },

    deleteAvatar(): Promise<{ deleted: boolean }> {
        return apiRequest("/api/v1/student/profile/image", { method: "DELETE" });
    },

    getPreferences(): Promise<{ preferences: StudentPreferencesMap; schoolTimezone: string }> {
        return apiRequest("/api/v1/student/preferences");
    },

    updatePreferences(body: Partial<StudentPreferencesMap>): Promise<{ preferences: StudentPreferencesMap; schoolTimezone: string }> {
        return apiRequest("/api/v1/student/preferences", {
            method: "PATCH",
            body
        });
    },

    getSecuritySummary(): Promise<{
        passwordUpdatedAt: string | null;
        activeSessionsCount: number;
        lastLoginAt: string | null;
    }> {
        return apiRequest("/api/v1/student/account/security-summary");
    },

    changePassword(body: { currentPassword: string; newPassword: string }): Promise<{ changed: boolean }> {
        return apiRequest("/api/v1/student/account/security/change-password", {
            method: "POST",
            body
        });
    },

    listSessions(): Promise<{ sessions: StudentSessionItem[] }> {
        return apiRequest("/api/v1/student/account/sessions");
    }
};
