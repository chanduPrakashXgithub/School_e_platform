import { apiRequest } from "../../../shared/api/client";
import type {
    StudentAccessStatus,
    StudentCalendarEvent,
    StudentTimetableOccurrence
} from "../../../shared/types/api";

export interface StudentSectionMeta {
    classId: string;
    className: string;
    sectionId: string;
    sectionName: string;
    academicYearId: string;
    academicYearName: string;
}

export const studentTimetableApi = {
    getDay(query?: { date?: string; subjectId?: string }): Promise<{
        date: string;
        timezone: string;
        accessStatus: StudentAccessStatus;
        section: StudentSectionMeta | null;
        occurrences: StudentTimetableOccurrence[];
        calendarEvents: StudentCalendarEvent[];
        overlayStatus: string;
    }> {
        return apiRequest("/api/v1/student/timetable/day", { query });
    },

    getWeek(query?: { date?: string; fromDate?: string; days?: number; subjectId?: string }): Promise<{
        fromDate: string;
        toDate: string;
        timezone: string;
        accessStatus: StudentAccessStatus;
        section: StudentSectionMeta | null;
        days: Array<{
            date: string;
            dayOfWeek: number;
            occurrences: StudentTimetableOccurrence[];
            calendarEvents: StudentCalendarEvent[];
        }>;
        calendarEvents: StudentCalendarEvent[];
        overlayStatus: string;
    }> {
        return apiRequest("/api/v1/student/timetable/week", { query });
    },

    getMonth(query?: { year?: string; month?: string; date?: string; subjectId?: string }): Promise<{
        month: string;
        fromDate: string;
        toDate: string;
        timezone: string;
        accessStatus: StudentAccessStatus;
        section: StudentSectionMeta | null;
        days: Array<{ date: string; classesCount: number; cancelledCount: number; eventsCount: number }>;
        calendarEvents: StudentCalendarEvent[];
        overlayStatus: string;
    }> {
        return apiRequest("/api/v1/student/timetable/month", { query });
    },

    getOccurrenceDetail(occurrenceId: string, date?: string): Promise<StudentTimetableOccurrence> {
        return apiRequest(`/api/v1/student/timetable/occurrences/${occurrenceId}`, { query: date ? { date } : undefined });
    },

    getEventDetail(eventId: string): Promise<StudentCalendarEvent> {
        return apiRequest(`/api/v1/student/timetable/events/${eventId}`);
    }
};
