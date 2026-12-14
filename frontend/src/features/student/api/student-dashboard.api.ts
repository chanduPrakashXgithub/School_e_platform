import { apiRequest } from "../../../shared/api/client";
import type { StudentDashboardData, StudentEnrollmentResponse } from "../../../shared/types/api";

export const studentDashboardApi = {
    getEnrollment(): Promise<StudentEnrollmentResponse> {
        return apiRequest<StudentEnrollmentResponse>("/api/v1/student/enrollment");
    },

    getDashboard(query?: { date?: string; upcomingDays?: number }): Promise<StudentDashboardData> {
        return apiRequest<StudentDashboardData>("/api/v1/student/dashboard", { query });
    }
};
