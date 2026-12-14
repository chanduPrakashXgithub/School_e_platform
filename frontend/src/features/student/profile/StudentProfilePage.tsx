import { useCallback, useEffect, useState } from "react";
import { KeyRound, ShieldCheck, Trash2, Upload, UserCheck } from "lucide-react";
import { resolveApiUrl } from "../../../shared/api/client";
import {
    ConfirmDialog,
    ErrorBanner,
    LoadingSkeleton,
    ModalDialog,
    StatusBadge
} from "../../../shared/components/StateViews";
import type {
    StudentDashboardPreferences,
    StudentDashboardWidgetKey,
    StudentProfileResponse
} from "../../../shared/types/api";
import { usePreferences } from "../../preferences/preferencesContextDef";
import {
    studentProfileApi,
    type StudentPrivacySummary,
    type StudentSessionItem
} from "../api/student-profile.api";
import { formatErrorMessage, getStudentInitials } from "../utils/student-helpers";

const DASHBOARD_WIDGET_LABELS: Array<{ key: StudentDashboardWidgetKey; label: string }> = [
    { key: "ENROLLED_SUBJECTS", label: "My Enrolled Subjects" },
    { key: "CONTINUE_LEARNING", label: "Continue Learning Card" },
    { key: "TODAY_CLASSES", label: "Today's Classes" },
    { key: "UPCOMING_CLASSES", label: "Upcoming Classes" },
    { key: "UPCOMING_ASSESSMENTS", label: "Upcoming Assessments" },
    { key: "LIVE_SESSIONS", label: "Live Classroom" },
    { key: "RECENT_NOTIFICATIONS", label: "Recent Notifications" },
    { key: "PROGRESS_SUMMARY", label: "Learning Progress & Attendance Notice" }
];

export function StudentProfilePage() {
    const { preferences, patchPreferences, formatDate, formatTime } = usePreferences();

    const [profileData, setProfileData] = useState<StudentProfileResponse | null>(null);
    const [sessions, setSessions] = useState<StudentSessionItem[]>([]);
    const [securitySummary, setSecuritySummary] = useState<{
        passwordUpdatedAt: string | null;
        activeSessionsCount: number;
        lastLoginAt: string | null;
    } | null>(null);
    const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
    const [privacySummary, setPrivacySummary] = useState<StudentPrivacySummary | null>(null);

    // Editable profile fields
    const [preferredName, setPreferredName] = useState("");
    const [bio, setBio] = useState("");
    const [savingProfile, setSavingProfile] = useState(false);
    const [avatarBusy, setAvatarBusy] = useState(false);
    const [removeAvatarOpen, setRemoveAvatarOpen] = useState(false);

    // Preferences draft
    const [theme, setTheme] = useState<"light" | "dark" | "system">(preferences["ui.theme"]);
    const [language, setLanguage] = useState<"en" | "hi" | "es" | "fr">(preferences["ui.language"]);
    const [dateFormat, setDateFormat] = useState<"YYYY-MM-DD" | "DD/MM/YYYY" | "MM/DD/YYYY">(preferences["ui.dateFormat"]);
    const [timeFormat, setTimeFormat] = useState<"12h" | "24h">(preferences["ui.timeFormat"]);
    const [highContrast, setHighContrast] = useState(preferences["accessibility.highContrast"]);
    const [reducedMotion, setReducedMotion] = useState(preferences["accessibility.reducedMotion"]);
    const [layoutMode, setLayoutMode] = useState<"STANDARD" | "COMPACT">(
        preferences["student.dashboard.widgets"]?.layoutMode ?? "STANDARD"
    );
    const [visibleWidgets, setVisibleWidgets] = useState<StudentDashboardWidgetKey[]>(
        preferences["student.dashboard.widgets"]?.visibleWidgets ?? DASHBOARD_WIDGET_LABELS.map((w) => w.key)
    );
    const [savingPrefs, setSavingPrefs] = useState(false);

    // Password change state
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [savingPassword, setSavingPassword] = useState(false);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<{ message: string; code?: string } | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const loadAll = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [prof, secSum, sessRes] = await Promise.all([
                studentProfileApi.getProfile(),
                studentProfileApi.getSecuritySummary(),
                studentProfileApi.listSessions()
            ]);
            setProfileData(prof);
            setPreferredName(prof.profile.preferredName || "");
            setBio(prof.profile.bio || "");
            setSecuritySummary(secSum);
            setSessions(sessRes.sessions ?? []);
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to load profile and settings."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadAll();
    }, [loadAll]);

    useEffect(() => {
        setTheme(preferences["ui.theme"]);
        setLanguage(preferences["ui.language"]);
        setDateFormat(preferences["ui.dateFormat"]);
        setTimeFormat(preferences["ui.timeFormat"]);
        setHighContrast(preferences["accessibility.highContrast"]);
        setReducedMotion(preferences["accessibility.reducedMotion"]);
        if (preferences["student.dashboard.widgets"]) {
            setLayoutMode(preferences["student.dashboard.widgets"].layoutMode);
            setVisibleWidgets(preferences["student.dashboard.widgets"].visibleWidgets);
        }
    }, [preferences]);

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!profileData) return;
        setSavingProfile(true);
        setError(null);
        setNotice(null);
        try {
            const updated = await studentProfileApi.updateProfile({
                preferredName: preferredName.trim() || null,
                bio: bio.trim() || null,
                expectedVersion: profileData.profile.version
            });
            setProfileData(updated);
            setPreferredName(updated.profile.preferredName || "");
            setBio(updated.profile.bio || "");
            setNotice("Profile details updated.");
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to update profile."));
        } finally {
            setSavingProfile(false);
        }
    };

    const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setError(null);
        setNotice(null);
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            setError({ message: "Please choose a JPEG, PNG, or WebP image file." });
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setError({ message: "Profile image must be 5 MB or smaller." });
            return;
        }

        setAvatarBusy(true);
        try {
            const req = await studentProfileApi.requestAvatarUpload({
                originalFilename: file.name,
                mimeType: file.type,
                fileSizeBytes: file.size
            });
            const putRes = await fetch(resolveApiUrl(req.uploadUrl), {
                method: "PUT",
                headers: { "Content-Type": file.type },
                body: file
            });
            if (!putRes.ok) {
                throw new Error("Image upload transfer failed.");
            }
            const completed = await studentProfileApi.completeAvatarUpload(req.mediaAssetId);
            setProfileData((prev) => prev ? {
                ...prev,
                profile: { ...prev.profile, avatar: completed.avatar }
            } : prev);
            const resolvedUrl = completed.avatar?.downloadUrl ? resolveApiUrl(completed.avatar.downloadUrl) : null;
            window.dispatchEvent(new CustomEvent("student:profile-changed", { detail: { avatarUrl: resolvedUrl } }));
            setNotice("Profile picture updated.");
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to upload profile image."));
        } finally {
            setAvatarBusy(false);
            e.target.value = "";
        }
    };

    const handleDeleteAvatar = async () => {
        setAvatarBusy(true);
        setError(null);
        try {
            await studentProfileApi.deleteAvatar();
            setProfileData((prev) => prev ? {
                ...prev,
                profile: { ...prev.profile, avatar: null }
            } : prev);
            window.dispatchEvent(new CustomEvent("student:profile-changed", { detail: { avatarUrl: null } }));
            setRemoveAvatarOpen(false);
            setNotice("Profile picture removed.");
        } catch (err) {
            setRemoveAvatarOpen(false);
            setError(formatErrorMessage(err, "Unable to remove profile image."));
        } finally {
            setAvatarBusy(false);
        }
    };

    const handleSavePreferences = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingPrefs(true);
        setError(null);
        setNotice(null);
        try {
            const widgetPrefs: StudentDashboardPreferences = {
                layoutMode,
                visibleWidgets: visibleWidgets.length > 0 ? visibleWidgets : ["ENROLLED_SUBJECTS"],
                compactMode: layoutMode === "COMPACT"
            };
            await patchPreferences({
                "ui.theme": theme,
                "ui.language": language,
                "ui.dateFormat": dateFormat,
                "ui.timeFormat": timeFormat,
                "accessibility.highContrast": highContrast,
                "accessibility.reducedMotion": reducedMotion,
                "student.dashboard.widgets": widgetPrefs
            });
            setNotice("Display & accessibility preferences saved.");
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to update preferences."));
        } finally {
            setSavingPrefs(false);
        }
    };

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setNotice(null);
        if (!currentPassword || newPassword.length < 8) {
            setError({ message: "New password must be at least 8 characters long." });
            return;
        }
        if (newPassword !== confirmPassword) {
            setError({ message: "New password and confirmation do not match." });
            return;
        }
        setSavingPassword(true);
        try {
            await studentProfileApi.changePassword({ currentPassword, newPassword });
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setNotice("Password updated successfully. Other active sessions were signed out.");
            void loadAll();
        } catch (err) {
            setError(formatErrorMessage(err, "Password update failed."));
        } finally {
            setSavingPassword(false);
        }
    };

    const openPrivacyModal = async () => {
        setPrivacyModalOpen(true);
        if (!privacySummary) {
            try {
                const res = await studentProfileApi.getPrivacySummary();
                setPrivacySummary(res);
            } catch {
                // Handle quietly inside modal
            }
        }
    };

    if (loading && !profileData) {
        return <div className="card"><LoadingSkeleton rows={6} height={24} /></div>;
    }

    if (error && !profileData) {
        return <ErrorBanner message={error.message} code={error.code} onRetry={() => void loadAll()} />;
    }

    if (!profileData) return null;
    const { identity, school, activeEnrollment, profile } = profileData;
    const avatarSrc = profile.avatar?.downloadUrl ? resolveApiUrl(profile.avatar.downloadUrl) : null;

    return (
        <div className="stack-lg">
            {error ? <ErrorBanner message={error.message} code={error.code} /> : null}
            {notice ? (
                <div className="student-dashboard-note" role="status">
                    <div>
                        <strong>Saved</strong>
                        <p>{notice}</p>
                    </div>
                </div>
            ) : null}

            {/* Identity & Enrollment Overview (Read-Only Institutional Data) */}
            <section className="card stack-md">
                <div className="row-between" style={{ flexWrap: "wrap" }}>
                    <div className="row-wrap" style={{ gap: "14px" }}>
                        {avatarSrc ? (
                            <img
                                src={avatarSrc}
                                alt={identity.name}
                                className="student-avatar student-avatar-img"
                                style={{ width: "60px", height: "60px", flexBasis: "60px" }}
                            />
                        ) : (
                            <div
                                className="student-avatar"
                                style={{ width: "60px", height: "60px", flexBasis: "60px", background: "var(--brand-navy)" }}
                            >
                                {getStudentInitials(identity.name)}
                            </div>
                        )}
                        <div>
                            <h2 className="page-title" style={{ fontSize: "1.35rem" }}>{identity.name}</h2>
                            <p className="page-subtitle">
                                {identity.email} · {school.schoolName} ({school.schoolCode})
                            </p>
                        </div>
                    </div>

                    <div className="row-wrap">
                        <label className="btn btn-secondary btn-sm" style={{ cursor: avatarBusy ? "wait" : "pointer" }}>
                            <Upload size={14} aria-hidden="true" /> {avatarBusy ? "Uploading..." : "Upload Photo"}
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                style={{ display: "none" }}
                                disabled={avatarBusy}
                                onChange={(e) => void handleAvatarChange(e)}
                            />
                        </label>
                        {profile.avatar ? (
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                disabled={avatarBusy}
                                onClick={() => setRemoveAvatarOpen(true)}
                            >
                                <Trash2 size={14} aria-hidden="true" /> Remove
                            </button>
                        ) : null}
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void openPrivacyModal()}>
                            <ShieldCheck size={14} aria-hidden="true" /> Privacy Governance
                        </button>
                    </div>
                </div>

                <div className="kpi-grid">
                    <div className="card-elevated">
                        <span className="card-subtitle">Admission No. (Read-only)</span>
                        <div style={{ fontWeight: 700, marginTop: "4px" }}>{identity.admissionNumber || "—"}</div>
                    </div>
                    <div className="card-elevated">
                        <span className="card-subtitle">Current Class &amp; Section</span>
                        <div style={{ fontWeight: 700, marginTop: "4px" }}>
                            {activeEnrollment ? `${activeEnrollment.className} · Section ${activeEnrollment.sectionName}` : "No active enrollment"}
                        </div>
                    </div>
                    <div className="card-elevated">
                        <span className="card-subtitle">Roll Number &amp; Term</span>
                        <div style={{ fontWeight: 700, marginTop: "4px" }}>
                            {activeEnrollment ? `#${activeEnrollment.rollNumber || "—"} · ${activeEnrollment.academicYearName}` : "—"}
                        </div>
                    </div>
                    <div className="card-elevated">
                        <span className="card-subtitle">School Timezone</span>
                        <div style={{ fontWeight: 700, marginTop: "4px" }}>{school.timezone}</div>
                    </div>
                </div>
            </section>

            <div className="dashboard-main-grid">
                {/* Editable Student Self-Profile Form */}
                <section className="card stack-md">
                    <div>
                        <h3 className="card-title"><UserCheck size={16} style={{ verticalAlign: "middle", marginRight: "6px" }} /> Personal Profile Details</h3>
                        <p className="card-subtitle">Only self-service fields approved for student editing can be changed here.</p>
                    </div>

                    <form onSubmit={handleSaveProfile} className="stack-md">
                        <label className="field">
                            <span className="field-label">Preferred Name</span>
                            <input
                                type="text"
                                className="input"
                                maxLength={150}
                                value={preferredName}
                                onChange={(e) => setPreferredName(e.target.value)}
                                placeholder="How teachers and classmates should address you"
                            />
                        </label>

                        <label className="field">
                            <span className="field-label">Learning Bio / Goals</span>
                            <textarea
                                rows={4}
                                className="textarea"
                                maxLength={500}
                                value={bio}
                                onChange={(e) => setBio(e.target.value)}
                                placeholder="Short introduction or academic goals (max 500 characters)"
                            />
                        </label>

                        <div className="row-wrap">
                            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                                {savingProfile ? "Saving..." : "Save Profile"}
                            </button>
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() => {
                                    setPreferredName(profile.preferredName || "");
                                    setBio(profile.bio || "");
                                }}
                            >
                                Reset
                            </button>
                        </div>
                    </form>
                </section>

                {/* Display & Accessibility Preferences */}
                <section className="card stack-md">
                    <div>
                        <h3 className="card-title">Display &amp; Accessibility Preferences</h3>
                        <p className="card-subtitle">Saved to your personal student account preferences</p>
                    </div>

                    <form onSubmit={handleSavePreferences} className="stack-md">
                        <div className="grid-2">
                            <label className="field">
                                <span className="field-label">Theme</span>
                                <select className="select" value={theme} onChange={(e) => setTheme(e.target.value as "light" | "dark" | "system")}>
                                    <option value="light">Warm Light (Navy &amp; Cream)</option>
                                    <option value="dark">Dark Navy</option>
                                    <option value="system">System Default</option>
                                </select>
                            </label>

                            <label className="field">
                                <span className="field-label">Language</span>
                                <select className="select" value={language} onChange={(e) => setLanguage(e.target.value as "en" | "hi" | "es" | "fr")}>
                                    <option value="en">English</option>
                                    <option value="hi">Hindi</option>
                                    <option value="es">Spanish</option>
                                    <option value="fr">French</option>
                                </select>
                            </label>

                            <label className="field">
                                <span className="field-label">Date Format</span>
                                <select className="select" value={dateFormat} onChange={(e) => setDateFormat(e.target.value as "YYYY-MM-DD" | "DD/MM/YYYY" | "MM/DD/YYYY")}>
                                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                                </select>
                            </label>

                            <label className="field">
                                <span className="field-label">Time Format</span>
                                <select className="select" value={timeFormat} onChange={(e) => setTimeFormat(e.target.value as "12h" | "24h")}>
                                    <option value="12h">12-hour (AM/PM)</option>
                                    <option value="24h">24-hour</option>
                                </select>
                            </label>
                        </div>

                        <div className="stack-sm">
                            <label className="row-between">
                                <span>High-Contrast Mode</span>
                                <input type="checkbox" checked={highContrast} onChange={(e) => setHighContrast(e.target.checked)} />
                            </label>
                            <label className="row-between">
                                <span>Reduced Motion</span>
                                <input type="checkbox" checked={reducedMotion} onChange={(e) => setReducedMotion(e.target.checked)} />
                            </label>
                        </div>

                        <label className="field">
                            <span className="field-label">Dashboard Layout</span>
                            <select className="select" value={layoutMode} onChange={(e) => setLayoutMode(e.target.value as "STANDARD" | "COMPACT")}>
                                <option value="STANDARD">Standard</option>
                                <option value="COMPACT">Compact</option>
                            </select>
                        </label>

                        <div className="stack-sm">
                            <span className="field-label">Visible Dashboard Sections</span>
                            {DASHBOARD_WIDGET_LABELS.map((w) => {
                                const checked = visibleWidgets.includes(w.key);
                                return (
                                    <label key={w.key} className="row-between" style={{ fontSize: "0.86rem" }}>
                                        <span>{w.label}</span>
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={(e) => {
                                                setVisibleWidgets((prev) =>
                                                    e.target.checked
                                                        ? [...prev, w.key]
                                                        : prev.filter((item) => item !== w.key)
                                                );
                                            }}
                                        />
                                    </label>
                                );
                            })}
                        </div>

                        <button type="submit" className="btn btn-primary" disabled={savingPrefs}>
                            {savingPrefs ? "Saving..." : "Save Preferences"}
                        </button>
                    </form>
                </section>
            </div>

            {/* Password & Sessions */}
            <div className="dashboard-main-grid">
                <section className="card stack-md">
                    <div>
                        <h3 className="card-title"><KeyRound size={16} style={{ verticalAlign: "middle", marginRight: "6px" }} /> Change Password</h3>
                        <p className="card-subtitle">
                            {securitySummary?.passwordUpdatedAt
                                ? `Last updated ${formatDate(securitySummary.passwordUpdatedAt)}`
                                : "Use a unique strong password (at least 8 characters)."}
                        </p>
                    </div>
                    <form onSubmit={handleChangePassword} className="stack-sm">
                        <label className="field">
                            <span className="field-label">Current Password</span>
                            <input
                                type="password"
                                className="input"
                                required
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                            />
                        </label>
                        <label className="field">
                            <span className="field-label">New Password</span>
                            <input
                                type="password"
                                className="input"
                                required
                                minLength={8}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                            />
                        </label>
                        <label className="field">
                            <span className="field-label">Confirm New Password</span>
                            <input
                                type="password"
                                className="input"
                                required
                                minLength={8}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                            />
                        </label>
                        <div style={{ marginTop: "6px" }}>
                            <button type="submit" className="btn btn-primary" disabled={savingPassword}>
                                {savingPassword ? "Updating..." : "Update Password"}
                            </button>
                        </div>
                    </form>
                </section>

                <section className="card stack-md">
                    <h3 className="card-title">Active Sessions ({securitySummary?.activeSessionsCount ?? sessions.length})</h3>
                    {sessions.length === 0 ? (
                        <p className="card-subtitle">No active sessions listed.</p>
                    ) : (
                        <div className="stack-sm">
                            {sessions.map((s) => (
                                <div key={s.sessionId} className="card-elevated row-between" style={{ padding: "10px 12px" }}>
                                    <div>
                                        <strong style={{ fontSize: "0.86rem" }}>
                                            {s.userAgent ? s.userAgent.slice(0, 48) : "Web Browser Session"}
                                        </strong>
                                        <div className="card-subtitle">
                                            Started {formatDate(s.createdAt)} {formatTime(s.createdAt)}
                                            {s.ipAddress ? ` · ${s.ipAddress}` : ""}
                                        </div>
                                    </div>
                                    <StatusBadge status={s.isCurrentSession ? "CURRENT" : "ACTIVE"} tone={s.isCurrentSession ? "success" : "neutral"} />
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            {/* Privacy Governance Modal */}
            <ModalDialog open={privacyModalOpen} title="Student Profile Privacy Governance" onClose={() => setPrivacyModalOpen(false)}>
                {privacySummary ? (
                    <div className="stack-md">
                        <div>
                            <strong>Read-Only Institutional Fields</strong>
                            <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "0.85rem" }}>
                                {privacySummary.readOnlyInstitutionalFields.map((f) => (
                                    <li key={f.field}><code>{f.field}</code> — {f.reason}</li>
                                ))}
                            </ul>
                        </div>
                        <div>
                            <strong>Restricted Fields Excluded by Design</strong>
                            <p className="card-subtitle" style={{ marginTop: "4px" }}>
                                {privacySummary.restrictedFieldsExcludedFromSelfProfile.join(", ")}
                            </p>
                        </div>
                    </div>
                ) : (
                    <p className="card-subtitle">Loading governance rules...</p>
                )}
            </ModalDialog>

            <ConfirmDialog
                open={removeAvatarOpen}
                title="Remove Profile Photo?"
                message="Your uploaded profile picture will be removed and replaced with your initials."
                confirmLabel="Remove Photo"
                destructive
                busy={avatarBusy}
                onConfirm={() => void handleDeleteAvatar()}
                onCancel={() => setRemoveAvatarOpen(false)}
            />
        </div>
    );
}
