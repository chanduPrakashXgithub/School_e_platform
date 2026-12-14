import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./features/auth/AuthContext";
import { LoginPage } from "./features/auth/LoginPage";
import { PreferencesProvider } from "./features/preferences/PreferencesContext";
import { TeacherDashboardLayout } from "./shared/components/TeacherDashboardLayout";
import { StudentLayout } from "./features/student/layout/StudentLayout";
import { StudentDashboardPage } from "./features/student/dashboard/StudentDashboardPage";
import { StudentSectionPage } from "./features/student/shared/StudentSectionPage";
import { RequireRole, RoleHomeRedirect } from "./features/auth/RoleRoutes";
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

export function App() {
    return (
        <AuthProvider>
            <PreferencesProvider>
                <BrowserRouter>
                    <Routes>
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/" element={<RoleHomeRedirect />} />

                        <Route
                            path="/teacher"
                            element={
                                <RequireRole role="TEACHER">
                                    <TeacherDashboardLayout />
                                </RequireRole>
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

                        <Route
                            path="/student"
                            element={
                                <RequireRole role="STUDENT">
                                    <StudentLayout />
                                </RequireRole>
                            }
                        >
                            <Route index element={<Navigate to="dashboard" replace />} />
                            <Route path="dashboard" element={<StudentDashboardPage />} />
                            <Route
                                path="learning"
                                element={
                                    <StudentSectionPage
                                        title="My Learning"
                                        description="Your enrolled subjects, topics and published lessons will be available here."
                                    />
                                }
                            />
                            <Route
                                path="assessments"
                                element={
                                    <StudentSectionPage
                                        title="Assessments"
                                        description="Your assigned assessments, attempts and released results will be available here."
                                    />
                                }
                            />
                            <Route
                                path="timetable"
                                element={
                                    <StudentSectionPage
                                        title="Timetable"
                                        description="Your class schedule and school calendar will be available here."
                                    />
                                }
                            />
                            <Route
                                path="live-classroom"
                                element={
                                    <StudentSectionPage
                                        title="Live Classes"
                                        description="Your eligible live classroom sessions will be available here."
                                    />
                                }
                            />
                            <Route
                                path="progress"
                                element={
                                    <StudentSectionPage
                                        title="My Progress"
                                        description="Your own learning evidence and concept progress will be available here."
                                    />
                                }
                            />
                            <Route
                                path="notifications"
                                element={
                                    <StudentSectionPage
                                        title="Notifications"
                                        description="School announcements and learning alerts will be available here."
                                    />
                                }
                            />
                            <Route
                                path="profile"
                                element={
                                    <StudentSectionPage
                                        title="Profile & Settings"
                                        description="Your student profile and preferences will be available here."
                                    />
                                }
                            />
                        </Route>

                        <Route path="*" element={<RoleHomeRedirect />} />
                    </Routes>
                </BrowserRouter>
            </PreferencesProvider>
        </AuthProvider>
    );
}

export default App;
