import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./features/auth/AuthContext";
import { LoginPage } from "./features/auth/LoginPage";
import { RequireRole, RoleHomeRedirect } from "./features/auth/RoleRoutes";
import { PreferencesProvider } from "./features/preferences/PreferencesContext";
import { LoadingSkeleton } from "./shared/components/StateViews";

// Code-split Teacher and Student portals cleanly into separate bundles
const TeacherDashboardLayout = lazy(() => import("./shared/components/TeacherDashboardLayout").then((m) => ({ default: m.TeacherDashboardLayout })));
const TeacherDashboardPage = lazy(() => import("./features/teacher-dashboard/TeacherDashboardPage").then((m) => ({ default: m.TeacherDashboardPage })));
const MyClassesPage = lazy(() => import("./features/classes/MyClassesPage").then((m) => ({ default: m.MyClassesPage })));
const TimetablePage = lazy(() => import("./features/timetable/TimetablePage").then((m) => ({ default: m.TimetablePage })));
const TeachingStudioPage = lazy(() => import("./features/studio/TeachingStudioPage").then((m) => ({ default: m.TeachingStudioPage })));
const LiveClassroomPage = lazy(() => import("./features/live-classroom/LiveClassroomPage").then((m) => ({ default: m.LiveClassroomPage })));
const AssessmentsPage = lazy(() => import("./features/assessments/AssessmentsPage").then((m) => ({ default: m.AssessmentsPage })));
const AnalyticsPage = lazy(() => import("./features/analytics/AnalyticsPage").then((m) => ({ default: m.AnalyticsPage })));
const CommunicationPage = lazy(() => import("./features/communication/CommunicationPage").then((m) => ({ default: m.CommunicationPage })));
const ResourcesPage = lazy(() => import("./features/resources/ResourcesPage").then((m) => ({ default: m.ResourcesPage })));
const ProfileSettingsPage = lazy(() => import("./features/profile/ProfileSettingsPage").then((m) => ({ default: m.ProfileSettingsPage })));

const StudentLayout = lazy(() => import("./features/student/layout/StudentLayout").then((m) => ({ default: m.StudentLayout })));
const StudentDashboardPage = lazy(() => import("./features/student/dashboard/StudentDashboardPage").then((m) => ({ default: m.StudentDashboardPage })));
const MyLearningPage = lazy(() => import("./features/student/learning/MyLearningPage").then((m) => ({ default: m.MyLearningPage })));
const SubjectDetailPage = lazy(() => import("./features/student/learning/SubjectDetailPage").then((m) => ({ default: m.SubjectDetailPage })));
const LessonPlayerPage = lazy(() => import("./features/student/learning/LessonPlayerPage").then((m) => ({ default: m.LessonPlayerPage })));
const StudentAssessmentsPage = lazy(() => import("./features/student/assessments/StudentAssessmentsPage").then((m) => ({ default: m.StudentAssessmentsPage })));
const StudentAssessmentDetailPage = lazy(() => import("./features/student/assessments/StudentAssessmentDetailPage").then((m) => ({ default: m.StudentAssessmentDetailPage })));
const StudentAttemptPage = lazy(() => import("./features/student/assessments/StudentAttemptPage").then((m) => ({ default: m.StudentAttemptPage })));
const StudentTimetablePage = lazy(() => import("./features/student/timetable/StudentTimetablePage").then((m) => ({ default: m.StudentTimetablePage })));
const StudentLiveClassroomPage = lazy(() => import("./features/student/live-classes/StudentLiveClassroomPage").then((m) => ({ default: m.StudentLiveClassroomPage })));
const StudentProgressPage = lazy(() => import("./features/student/progress/StudentProgressPage").then((m) => ({ default: m.StudentProgressPage })));
const StudentNotificationsPage = lazy(() => import("./features/student/notifications/StudentNotificationsPage").then((m) => ({ default: m.StudentNotificationsPage })));
const StudentProfilePage = lazy(() => import("./features/student/profile/StudentProfilePage").then((m) => ({ default: m.StudentProfilePage })));

function RouteSuspenseFallback() {
    return (
        <div style={{ maxWidth: "1100px", margin: "32px auto", padding: "0 20px" }}>
            <div className="card">
                <LoadingSkeleton rows={5} height={24} />
            </div>
        </div>
    );
}

export function App() {
    return (
        <AuthProvider>
            <PreferencesProvider>
                <BrowserRouter>
                    <Suspense fallback={<RouteSuspenseFallback />}>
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
                    </Suspense>
                </BrowserRouter>
            </PreferencesProvider>
        </AuthProvider>
    );
}
