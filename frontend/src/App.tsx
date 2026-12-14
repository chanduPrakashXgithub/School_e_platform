import React from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "./features/auth/AuthContext";
import { useAuth } from "./features/auth/authContextDef";
import { LoginPage } from "./features/auth/LoginPage";
import { PreferencesProvider } from "./features/preferences/PreferencesContext";
import { TeacherDashboardLayout } from "./shared/components/TeacherDashboardLayout";
import { LoadingSkeleton } from "./shared/components/StateViews";
import { TeacherDashboardPage } from "./features/teacher-dashboard/TeacherDashboardPage";
import { MyClassesPage } from "./features/classes/MyClassesPage";
import { TimetablePage } from "./features/timetable/TimetablePage";
import { TeachingStudioPage } from "./features/studio/TeachingStudioPage";
import { LiveClassroomPage } from "./features/live-classroom/LiveClassroomPage";
import { AssessmentsPage } from "./features/assessments/AssessmentsPage";
import { AnalyticsPage } from "./features/analytics/AnalyticsPage";
import { CommunicationPage } from "./features/communication/CommunicationPage";
import { ResourcesPage } from "./features/resources/ResourcesPage";
import { ProfileSettingsPage } from "./features/profile/ProfileSettingsPage";

function RequireTeacher({ children }: { children: React.ReactNode }) {
    const { user, initializing } = useAuth();
    const location = useLocation();

    if (initializing) {
        return (
            <div style={{ maxWidth: "680px", margin: "64px auto", padding: "24px" }}>
                <LoadingSkeleton rows={4} height={26} />
            </div>
        );
    }

    if (!user || user.role !== "TEACHER") {
        return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
    }

    return <>{children}</>;
}

export function App() {
    return (
        <AuthProvider>
            <PreferencesProvider>
                <BrowserRouter>
                    <Routes>
                        <Route path="/login" element={<LoginPage />} />
                        <Route
                            path="/teacher"
                            element={
                                <RequireTeacher>
                                    <TeacherDashboardLayout />
                                </RequireTeacher>
                            }
                        >
                            <Route index element={<Navigate to="dashboard" replace />} />
                            <Route path="dashboard" element={<TeacherDashboardPage />} />
                            <Route path="classes" element={<MyClassesPage />} />
                            <Route path="timetable" element={<TimetablePage />} />
                            <Route path="studio" element={<TeachingStudioPage />} />
                            <Route path="studio/create" element={<TeachingStudioPage />} />
                            <Route path="studio/lessons/:lessonId" element={<TeachingStudioPage />} />
                            <Route path="live-classroom" element={<LiveClassroomPage />} />
                            <Route path="classroom/start" element={<LiveClassroomPage />} />
                            <Route path="assessments" element={<AssessmentsPage />} />
                            <Route path="assessments/grading" element={<AssessmentsPage />} />
                            <Route path="analytics" element={<AnalyticsPage />} />
                            <Route path="analytics/students/:studentId" element={<AnalyticsPage />} />
                            <Route path="analytics/topics/:topicId" element={<AnalyticsPage />} />
                            <Route path="communication" element={<CommunicationPage />} />
                            <Route path="announcements/:announcementId" element={<CommunicationPage />} />
                            <Route path="resources" element={<ResourcesPage />} />
                            <Route path="profile" element={<ProfileSettingsPage />} />
                        </Route>
                        <Route path="*" element={<Navigate to="/teacher/dashboard" replace />} />
                    </Routes>
                </BrowserRouter>
            </PreferencesProvider>
        </AuthProvider>
    );
}

export default App;
