import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./features/auth/AuthContext";
import { LoginPage } from "./features/auth/LoginPage";
import { PreferencesProvider } from "./features/preferences/PreferencesContext";
import { TeacherDashboardLayout } from "./shared/components/TeacherDashboardLayout";
import { StudentLayout } from "./features/student/layout/StudentLayout";
import { StudentDashboardPage } from "./features/student/dashboard/StudentDashboardPage";
import { MyLearningPage } from "./features/student/learning/MyLearningPage";
import { SubjectDetailPage } from "./features/student/learning/SubjectDetailPage";
import { LessonPlayerPage } from "./features/student/learning/LessonPlayerPage";
import { StudentAssessmentsPage } from "./features/student/assessments/StudentAssessmentsPage";
import { StudentAssessmentDetailPage } from "./features/student/assessments/StudentAssessmentDetailPage";
import { StudentAttemptPage } from "./features/student/assessments/StudentAttemptPage";
import { StudentTimetablePage } from "./features/student/timetable/StudentTimetablePage";
import { StudentLiveClassroomPage } from "./features/student/live-classes/StudentLiveClassroomPage";
import { StudentProgressPage } from "./features/student/progress/StudentProgressPage";
import { StudentNotificationsPage } from "./features/student/notifications/StudentNotificationsPage";
import { StudentProfilePage } from "./features/student/profile/StudentProfilePage";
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
                            <Route path="learning" element={<MyLearningPage />} />
                            <Route path="learning/subjects/:subjectId" element={<SubjectDetailPage />} />
                            <Route path="lessons/:lessonId" element={<LessonPlayerPage />} />
                            <Route path="assessments" element={<StudentAssessmentsPage />} />
                            <Route path="assessments/:assignmentId" element={<StudentAssessmentDetailPage />} />
                            <Route path="attempts/:attemptId" element={<StudentAttemptPage />} />
                            <Route path="timetable" element={<StudentTimetablePage />} />
                            <Route path="live-classroom" element={<StudentLiveClassroomPage />} />
                            <Route path="progress" element={<StudentProgressPage />} />
                            <Route path="notifications" element={<StudentNotificationsPage />} />
                            <Route path="profile" element={<StudentProfilePage />} />
                        </Route>

                        <Route path="*" element={<RoleHomeRedirect />} />
                    </Routes>
                </BrowserRouter>
            </PreferencesProvider>
        </AuthProvider>
    );
}

export default App;
