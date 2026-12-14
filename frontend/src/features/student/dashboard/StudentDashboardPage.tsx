import React from "react";
import { ArrowRight, BookOpen, CalendarDays, ClipboardCheck, Radio, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/authContextDef";

const NEXT_STEPS = [
    {
        title: "My Learning",
        description: "Find your subjects, topics and published lessons.",
        to: "/student/learning",
        icon: <BookOpen size={20} />
    },
    {
        title: "Assessments",
        description: "View assigned work and continue an assessment.",
        to: "/student/assessments",
        icon: <ClipboardCheck size={20} />
    },
    {
        title: "Live Classes",
        description: "Find a classroom session and join when it is open.",
        to: "/student/live-classroom",
        icon: <Radio size={20} />
    },
    {
        title: "Timetable",
        description: "Check your daily and weekly class schedule.",
        to: "/student/timetable",
        icon: <CalendarDays size={20} />
    }
];

export function StudentDashboardPage() {
    const { user } = useAuth();

    return (
        <div className="student-dashboard">
            <section className="student-welcome-card">
                <div className="student-welcome-copy">
                    <span className="student-welcome-kicker"><Sparkles size={15} /> YOUR LEARNING SPACE</span>
                    <h2>Welcome back, {user?.name?.split(" ")[0] || "Student"}!</h2>
                    <p>
                        Your student workspace is ready. Your lessons, assessments and class information
                        will appear here as the learning modules are connected.
                    </p>
                </div>
                <div className="student-welcome-art" aria-hidden="true">
                    <div className="student-art-book"><BookOpen size={42} /></div>
                    <span className="student-art-dot dot-one" />
                    <span className="student-art-dot dot-two" />
                    <span className="student-art-dot dot-three" />
                </div>
            </section>

            <section className="student-dashboard-section" aria-labelledby="student-next-steps">
                <div className="student-section-heading">
                    <div>
                        <span className="student-eyebrow">GETTING STARTED</span>
                        <h2 id="student-next-steps">Your learning tools</h2>
                    </div>
                    <span className="student-phase-label">Portal foundation</span>
                </div>

                <div className="student-tool-grid">
                    {NEXT_STEPS.map((item) => (
                        <Link className="student-tool-card" to={item.to} key={item.to}>
                            <span className="student-tool-icon">{item.icon}</span>
                            <span className="student-tool-title">{item.title}</span>
                            <span className="student-tool-description">{item.description}</span>
                            <span className="student-tool-link">Open section <ArrowRight size={15} /></span>
                        </Link>
                    ))}
                </div>
            </section>

            <section className="student-dashboard-note" aria-live="polite">
                <div className="student-note-icon"><Sparkles size={18} /></div>
                <div>
                    <strong>Your learning data will be connected next</strong>
                    <p>
                        This first phase establishes secure student sign-in and navigation. No sample
                        grades, attendance, schedules or progress are shown as real information.
                    </p>
                </div>
            </section>
        </div>
    );
}
