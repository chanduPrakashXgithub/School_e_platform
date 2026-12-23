import React, { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { ArrowRight, BookOpenCheck, CheckCircle2, Lock, School } from "lucide-react";
import { apiRequest, ApiClientError } from "../../shared/api/client";
import { useAuth } from "./authContextDef";
import { getPortalPrefix } from "./roleHelpers";

export function LoginPage() {
    const { user, login, authNotice, clearAuthNotice } = useAuth();
    const location = useLocation();
    const requestedPath = (location.state as { from?: string } | null)?.from || "";

    const [schoolCode, setSchoolCode] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [healthState, setHealthState] = useState<"checking" | "ok" | "down">("checking");

    useEffect(() => {
        let active = true;
        apiRequest<{ status: string; database?: string }>("/api/v1/health", { skipAuth: true, timeoutMs: 4000 })
            .then(() => {
                if (active) setHealthState("ok");
            })
            .catch(() => {
                if (active) setHealthState("down");
            });
        return () => {
            active = false;
        };
    }, []);

    if (user) {
        const rolePrefix = getPortalPrefix(user.role);
        const fallbackPath = rolePrefix + "/dashboard";
        const isMatchingPortalPath = requestedPath === rolePrefix || requestedPath.startsWith(rolePrefix + "/");
        const destination = isMatchingPortalPath ? requestedPath : fallbackPath;
        return <Navigate to={destination} replace />;
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        clearAuthNotice();
        setErrorMessage(null);

        const cleanSchool = schoolCode.trim();
        const cleanEmail = email.trim();
        if (!cleanSchool || !cleanEmail || !password) {
            setErrorMessage("Please enter your School Code, Email, and Password.");
            return;
        }

        setSubmitting(true);
        try {
            await login({
                schoolCode: cleanSchool,
                email: cleanEmail,
                password
            });
        } catch (err) {
            if (err instanceof ApiClientError) {
                setErrorMessage(err.message);
            } else {
                setErrorMessage("Sign-in failed. Please try again.");
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            style={{
                minHeight: "100vh",
                display: "grid",
                gridTemplateColumns: "minmax(0, 1.05fr) minmax(0, 1fr)",
                backgroundColor: "var(--brand-cream)"
            }}
            className="login-layout"
        >
            <style>{`
                @media (max-width: 900px) {
                    .login-layout { grid-template-columns: 1fr !important; }
                    .login-brand-panel { padding: 28px 20px !important; }
                }
            `}</style>

            <section
                className="login-brand-panel"
                style={{
                    backgroundColor: "var(--brand-navy)",
                    color: "var(--text-on-navy)",
                    padding: "48px 44px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "32px"
                }}
            >
                <div>
                    <div className="row-wrap" style={{ gap: "12px", marginBottom: "28px" }}>
                        <div className="sidebar-brand-mark" aria-hidden="true">SL</div>
                        <div>
                            <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>Intelligent School Learning Platform</div>
                            <div style={{ fontSize: "0.82rem", color: "var(--text-on-navy-muted)" }}>Learning & Instruction Portal</div>
                        </div>
                    </div>

                    <h1 style={{ fontSize: "2.15rem", fontWeight: 700, lineHeight: 1.15, margin: "0 0 14px", letterSpacing: "-0.025em" }}>
                        One connected space for teaching and learning.
                    </h1>
                    <p style={{ margin: 0, maxWidth: "480px", color: "var(--text-on-navy-muted)", fontSize: "0.98rem" }}>
                        Sign in with your school code and institutional account. Your portal is selected securely from your verified account role.
                    </p>
                </div>

                <div className="stack-md">
                    <div style={{ display: "grid", gap: "10px", maxWidth: "460px" }}>
                        {[
                            { icon: <BookOpenCheck size={16} />, text: "Explore lessons, subjects and classroom learning" },
                            { icon: <CheckCircle2 size={16} />, text: "Access assessments, live classes and learning progress" },
                            { icon: <Lock size={16} />, text: "Strict school isolation & server-validated role permissions" }
                        ].map((item, idx) => (
                            <div key={idx} style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "0.9rem", color: "#E6EBF5" }}>
                                <span style={{ color: "var(--brand-coral)", flexShrink: 0 }}>{item.icon}</span>
                                <span>{item.text}</span>
                            </div>
                        ))}
                    </div>

                    <div
                        style={{
                            padding: "10px 14px",
                            borderRadius: "var(--radius-sm)",
                            backgroundColor: "rgba(244, 237, 224, 0.08)",
                            border: "1px solid rgba(244, 237, 224, 0.14)",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "8px",
                            width: "fit-content",
                            fontSize: "0.82rem"
                        }}
                    >
                        <span
                            aria-hidden="true"
                            style={{
                                width: "8px",
                                height: "8px",
                                borderRadius: "999px",
                                backgroundColor: healthState === "ok" ? "#5CE0A0" : healthState === "down" ? "var(--brand-coral)" : "#E5C168"
                            }}
                        />
                        <span>
                            Backend API:{" "}
                            {healthState === "ok"
                                ? "Connected (/api/v1/health)"
                                : healthState === "down"
                                    ? "Unreachable — verify backend server on port 5000"
                                    : "Checking connectivity..."}
                        </span>
                    </div>
                </div>
            </section>

            <main
                style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "32px 20px"
                }}
            >
                <div className="card-elevated" style={{ width: "min(430px, 100%)", padding: "28px" }}>
                    <div style={{ marginBottom: "20px" }}>
                        <div className="row-wrap" style={{ gap: "8px", marginBottom: "6px", color: "var(--brand-coral-text)", fontWeight: 700, fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.07em" }}>
                            <School size={15} aria-hidden="true" />
                            School Portal Sign In
                        </div>
                        <h2 style={{ margin: 0, fontSize: "1.45rem", fontWeight: 700 }}>Welcome back</h2>
                        <p style={{ margin: "4px 0 0", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                            Enter your school credentials to continue to your learning or teaching workspace.
                        </p>
                    </div>

                    {authNotice ? (
                        <div
                            role="status"
                            style={{
                                padding: "10px 12px",
                                borderRadius: "var(--radius-sm)",
                                backgroundColor: "var(--status-warning-bg)",
                                border: "1px solid var(--status-warning-border)",
                                color: "var(--status-warning-text)",
                                fontSize: "0.86rem",
                                marginBottom: "14px"
                            }}
                        >
                            {authNotice}
                        </div>
                    ) : null}

                    {errorMessage ? (
                        <div
                            role="alert"
                            style={{
                                padding: "10px 12px",
                                borderRadius: "var(--radius-sm)",
                                backgroundColor: "var(--status-danger-bg)",
                                border: "1px solid var(--status-danger-border)",
                                color: "var(--status-danger-text)",
                                fontSize: "0.86rem",
                                marginBottom: "14px"
                            }}
                        >
                            {errorMessage}
                        </div>
                    ) : null}

                    <form onSubmit={handleSubmit} className="stack-md" noValidate>
                        <label className="field">
                            <span className="field-label">School Code</span>
                            <input
                                type="text"
                                className="input"
                                name="schoolCode"
                                autoComplete="organization"
                                placeholder="e.g. PILOT-001"
                                value={schoolCode}
                                onChange={(e) => setSchoolCode(e.target.value)}
                                required
                            />
                        </label>

                        <label className="field">
                            <span className="field-label">Institutional Email</span>
                            <input
                                type="email"
                                className="input"
                                name="email"
                                autoComplete="email"
                                placeholder="name@school.example"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </label>

                        <label className="field">
                            <span className="field-label">Password</span>
                            <input
                                type="password"
                                className="input"
                                name="password"
                                autoComplete="current-password"
                                placeholder="Enter password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </label>

                        <button type="submit" className="btn btn-primary" disabled={submitting} style={{ padding: "11px 16px", marginTop: "4px" }}>
                            {submitting ? "Signing in..." : "Sign In to School Portal"}
                            {!submitting ? <ArrowRight size={16} aria-hidden="true" /> : null}
                        </button>
                    </form>
                </div>
            </main>
        </div>
    );
}
