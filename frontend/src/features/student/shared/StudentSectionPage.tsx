import React from "react";
import { ArrowLeft, BookOpenCheck } from "lucide-react";
import { Link } from "react-router-dom";

export function StudentSectionPage({
    title,
    description
}: {
    title: string;
    description: string;
}) {
    return (
        <section className="student-placeholder-card">
            <div className="student-placeholder-icon"><BookOpenCheck size={26} /></div>
            <span className="student-eyebrow">STUDENT PORTAL</span>
            <h2>{title}</h2>
            <p>{description}</p>
            <div className="student-placeholder-status">
                This section will be enabled in a following implementation phase.
            </div>
            <Link to="/student/dashboard" className="student-back-link">
                <ArrowLeft size={16} /> Back to home
            </Link>
        </section>
    );
}
