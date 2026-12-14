import { apiRequest } from "../../../shared/api/client";
import type { AnnouncementItem, NotificationItem, PaginationMeta } from "../../../shared/types/api";

export interface StudentNotificationPreferences {
    channels: Record<string, boolean>;
    categories: Record<string, boolean>;
}

export const studentNotificationsApi = {
    listNotifications(query?: {
        status?: "ALL" | "UNREAD" | "READ";
        unreadOnly?: boolean;
        category?: string;
        page?: number;
        limit?: number;
    }): Promise<{ items: NotificationItem[]; unreadCount: number; pagination: PaginationMeta }> {
        return apiRequest("/api/v1/student/notifications", { query });
    },

    getUnreadCount(): Promise<{ unreadCount: number }> {
        return apiRequest("/api/v1/student/notifications/unread-count");
    },

    getNotificationDetail(notificationId: string): Promise<NotificationItem> {
        return apiRequest(`/api/v1/student/notifications/${notificationId}`);
    },

    markRead(notificationId: string): Promise<{ notificationId: string; isRead: boolean; unreadCount: number }> {
        return apiRequest(`/api/v1/student/notifications/${notificationId}/read`, {
            method: "POST",
            body: {}
        });
    },

    markAllRead(category?: string): Promise<{ updatedCount: number; unreadCount: number }> {
        return apiRequest("/api/v1/student/notifications/read-all", {
            method: "POST",
            body: category ? { category } : {}
        });
    },

    listAnnouncements(query?: { page?: number; limit?: number }): Promise<{ items: AnnouncementItem[]; pagination: PaginationMeta }> {
        return apiRequest("/api/v1/student/announcements", { query });
    },

    getAnnouncementDetail(announcementId: string): Promise<AnnouncementItem> {
        return apiRequest(`/api/v1/student/announcements/${announcementId}`);
    },

    acknowledgeAnnouncement(announcementId: string): Promise<{ announcementId: string; isAcknowledged: boolean; acknowledgedAt: string }> {
        return apiRequest(`/api/v1/student/announcements/${announcementId}/acknowledge`, {
            method: "POST",
            body: {}
        });
    },

    getNotificationPreferences(): Promise<StudentNotificationPreferences> {
        return apiRequest("/api/v1/student/notification-preferences");
    },

    updateNotificationPreferences(body: Partial<StudentNotificationPreferences>): Promise<StudentNotificationPreferences> {
        return apiRequest("/api/v1/student/notification-preferences", {
            method: "PATCH",
            body
        });
    }
};
