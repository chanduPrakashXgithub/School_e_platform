import React, { useCallback, useEffect, useState } from "react";
import { Lock, Save, Shield, Trash2, Upload } from "lucide-react";
import { apiRequest, ApiClientError, resolveApiUrl, uploadBinaryWithTicket } from "../../shared/api/client";
import { useAuth } from "../auth/authContextDef";
import { usePreferences } from "../preferences/preferencesContextDef";
import { ErrorBanner, LoadingSkeleton, StatusBadge } from "../../shared/components/StateViews";
import type { DashboardWidgetKey, TeacherPreferencesMap, TeacherProfileData } from "../../shared/types/api";

const WIDGET_LABELS: Record<DashboardWidgetKey, string> = {
    SUMMARY: "KPI Summary Strip",
    TODAY_CLASSES: "Today's Timetable",
    UPCOMING_CLASSES: "Upcoming Classes",
    PENDING_WORK: "Pending Work Queue",
    ALERTS: "Alerts & Notifications",
    QUICK_ACTIONS: "Quick Actions Bar"
};

export function ProfileSettingsPage() {
    const { logout } = useAuth();
    const { preferences, patchPreferences, reloadPreferences } = usePreferences();

    const [profileData, setProfileData] = useState<TeacherProfileData | null>(null);
    const [sessionsSummary, setSessionsSummary] = useState<{ activeSessionsCount: number; lastLoginAt: string | null; sessions: Array<{ id: string; isCurrent: boolean; userAgent: string | null; lastSeenAt: string | null }> } | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    // Editable profile fields
    const [bio, setBio] = useState("");
    const [qualifications, setQualifications] = useState("");
    const [savingProfile, setSavingProfile] = useState(false);

    // Avatar upload state
    const [uploadingAvatar, setUploadingAvatar] = useState(false);

    // Editable preferences
    const [prefDraft, setPrefDraft] = useState<TeacherPreferencesMap>(preferences);
    const [savingPrefs, setSavingPrefs] = useState(false);

    // Password change state
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [changingPassword, setChangingPassword] = useState(false);

    const loadAll = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [prof, sec] = await Promise.all([
                apiRequest<TeacherProfileData>("/api/v1/teacher/profile"),
                apiRequest<typeof sessionsSummary>("/api/v1/teacher/account/security-summary")
            ]);
            setProfileData(prof);
            setBio(prof.profile.professionalBiography ?? "");
            setQualifications(prof.profile.qualifications ?? "");
            setSessionsSummary(sec);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load profile");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadAll();
        void reloadPreferences();
    }, [loadAll, reloadPreferences]);

    useEffect(() => {
        setPrefDraft(preferences);
    }, [preferences]);

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!profileData) return;
        setError(null);
        setNotice(null);
        setSavingProfile(true);
        try {
            await apiRequest("/api/v1/teacher/profile", {
                method: "PATCH",
                body: {
                    professionalBiography: bio.trim() || null,
                    qualifications: qualifications.trim() || null,
                    expectedVersion: profileData.profile.version
                }
            });
            setNotice("Profile details updated.");
            await loadAll();
        } catch (err) {
            if (err instanceof ApiClientError && err.status === 409) {
                setError("Your profile was modified in another session. Reloaded latest profile version.");
                await loadAll();
            } else {
                setError(err instanceof Error ? err.message : "Failed to update profile");
            }
        } finally {
            setSavingProfile(false);
        }
    };

    const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setError(null);
        setNotice(null);
        setUploadingAvatar(true);
        try {
            const reqTicket = await apiRequest<{ mediaAssetId: string; uploadUrl: string }>("/api/v1/teacher/profile/image/upload-request", {
                method: "POST",
                body: {
                    originalFilename: file.name,
                    mimeType: file.type,
                    expectedByteSize: file.size
                }
            });
            await uploadBinaryWithTicket(reqTicket.uploadUrl, file);
            await apiRequest("/api/v1/teacher/profile/image/complete", {
                method: "POST",
                body: { mediaAssetId: reqTicket.mediaAssetId }
            });
            setNotice("Profile photo updated.");
            await loadAll();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Avatar upload failed");
        } finally {
            setUploadingAvatar(false);
        }
    };

    const handleRemoveAvatar = async () => {
        setError(null);
        setNotice(null);
        try {
            await apiRequest("/api/v1/teacher/profile/image", { method: "DELETE" });
            setNotice("Profile photo removed.");
            await loadAll();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to remove avatar");
        }
    };

    const handleSavePreferences = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setNotice(null);
        setSavingPrefs(true);
        try {
            await patchPreferences(prefDraft);
            setNotice("Display, accessibility, and dashboard widget preferences saved.");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update preferences");
        } finally {
            setSavingPrefs(false);
        }
    };

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setNotice(null);
        setChangingPassword(true);
        try {
            await apiRequest("/api/v1/teacher/account/security/change-password", {
                method: "POST",
                body: { currentPassword, newPassword }
            });
            setCurrentPassword("");
            setNewPassword("");
            setNotice("Password updated and all sessions revoked. Please sign in again.");
            window.setTimeout(() => {
                void logout();
            }, 1200);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to change password");
        } finally {
            setChangingPassword(false);
        }
    };

    if (loading) {
        return <LoadingSkeleton rows={6} height={26} />;
    }

    return (
        <div className="stack-lg">
            {error ? <ErrorBanner message={error} /> : null}
            {notice ? (
                <div role="status" className="card" style={{ backgroundColor: "var(--status-success-bg)", borderColor: "var(--status-success-border)", color: "var(--status-success-text)", padding: "12px 16px" }}>
                    {notice}
                </div>
            ) : null}

            {profileData ? (
                <div className="dashboard-main-grid">
                    {/* Left: Bio + Preferences */}
                    <div className="stack-lg">
                        <section className="card">
                            <div className="card-header">
                                <div>
                                    <h2 className="card-title">Institutional Identity & Biography</h2>
                                    <p className="card-subtitle">Name, email, role & school timezone are admin-managed; bio & qualifications are editable.</p>
                                </div>
                                <span className="badge badge-neutral">v{profileData.profile.version}</span>
                            </div>

                            <div className="grid-2" style={{ marginBottom: "16px" }}>
                                <div className="card-elevated">
                                    <div className="field-label">Teacher Name & Role</div>
                                    <div style={{ fontWeight: 700, marginTop: "4px" }}>{profileData.identity.name}</div>
                                    <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>{profileData.identity.email}</div>
                                    <div style={{ marginTop: "6px" }}><StatusBadge status={profileData.identity.role} tone="navy" /></div>
                                </div>
                                <div className="card-elevated">
                                    <div className="field-label">School Tenant & Clock</div>
                                    <div style={{ fontWeight: 700, marginTop: "4px" }}>{profileData.school.schoolName} ({profileData.school.schoolCode})</div>
                                    <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>Timezone: {profileData.school.schoolTimezone}</div>
                                </div>
                            </div>

                            <div className="row-wrap" style={{ marginBottom: "16px", padding: "12px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)" }}>
                                {profileData.profile.avatar?.downloadUrl ? (
                                    <img
                                        src={resolveApiUrl(profileData.profile.avatar.downloadUrl)}
                                        alt="Teacher avatar"
                                        style={{ width: "56px", height: "56px", borderRadius: "999px", objectFit: "cover" }}
                                    />
                                ) : (
                                    <div style={{ width: "56px", height: "56px", borderRadius: "999px", backgroundColor: "var(--brand-navy)", color: "#F4EDE0", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>
                                        {profileData.identity.name.slice(0, 2).toUpperCase()}
                                    </div>
                                )}
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>Profile Photo</div>
                                    <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>JPEG, PNG, or WEBP up to 5MB via signed media storage.</div>
                                </div>
                                <label className="btn btn-secondary btn-sm">
                                    <Upload size={14} /> {uploadingAvatar ? "Uploading..." : "Upload Photo"}
                                    <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => void handleAvatarChange(e)} disabled={uploadingAvatar} />
                                </label>
                                {profileData.profile.avatar ? (
                                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleRemoveAvatar()}>
                                        <Trash2 size={14} /> Remove
                                    </button>
                                ) : null}
                            </div>

                            <form onSubmit={handleSaveProfile} className="stack-md">
                                <label className="field">
                                    <span className="field-label">Professional Biography</span>
                                    <textarea className="textarea" rows={3} maxLength={2000} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Share teaching background and specialization..." />
                                </label>
                                <label className="field">
                                    <span className="field-label">Qualifications</span>
                                    <input type="text" className="input" maxLength={500} value={qualifications} onChange={(e) => setQualifications(e.target.value)} placeholder="e.g. M.Sc. Mathematics, B.Ed." />
                                </label>
                                <div>
                                    <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                                        <Save size={15} /> {savingProfile ? "Saving..." : "Save Profile"}
                                    </button>
                                </div>
                            </form>
                        </section>

                        <section id="preferences" className="card">
                            <div className="card-header">
                                <div>
                                    <h2 className="card-title">Display, Accessibility &amp; Dashboard Widgets (TD-08)</h2>
                                    <p className="card-subtitle">Personal UI preferences do not override institutional school timetable timezones.</p>
                                </div>
                            </div>

                            <form onSubmit={handleSavePreferences} className="stack-md">
                                <div className="grid-2">
                                    <label className="field">
                                        <span className="field-label">Theme</span>
                                        <select
                                            className="select"
                                            value={prefDraft["ui.theme"]}
                                            onChange={(e) => setPrefDraft((p) => ({ ...p, "ui.theme": e.target.value as TeacherPreferencesMap["ui.theme"] }))}
                                        >
                                            <option value="light">Light (Cream & Navy)</option>
                                            <option value="dark">Dark Navy</option>
                                            <option value="system">Match System</option>
                                        </select>
                                    </label>
                                    <label className="field">
                                        <span className="field-label">Time Format</span>
                                        <select
                                            className="select"
                                            value={prefDraft["ui.timeFormat"]}
                                            onChange={(e) => setPrefDraft((p) => ({ ...p, "ui.timeFormat": e.target.value as "12h" | "24h" }))}
                                        >
                                            <option value="12h">12-hour (AM/PM)</option>
                                            <option value="24h">24-hour</option>
                                        </select>
                                    </label>
                                    <label className="field">
                                        <span className="field-label">Date Format</span>
                                        <select
                                            className="select"
                                            value={prefDraft["ui.dateFormat"]}
                                            onChange={(e) => setPrefDraft((p) => ({ ...p, "ui.dateFormat": e.target.value as TeacherPreferencesMap["ui.dateFormat"] }))}
                                        >
                                            <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                                            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                                            <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                                        </select>
                                    </label>
                                    <label className="field">
                                        <span className="field-label">Language</span>
                                        <select
                                            className="select"
                                            value={prefDraft["ui.language"]}
                                            onChange={(e) => setPrefDraft((p) => ({ ...p, "ui.language": e.target.value as TeacherPreferencesMap["ui.language"] }))}
                                        >
                                            <option value="en">English</option>
                                            <option value="hi">Hindi</option>
                                            <option value="es">Spanish</option>
                                            <option value="fr">French</option>
                                        </select>
                                    </label>
                                </div>

                                <div className="row-wrap" style={{ gap: "18px" }}>
                                    <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.9rem" }}>
                                        <input
                                            type="checkbox"
                                            checked={prefDraft["accessibility.highContrast"]}
                                            onChange={(e) => setPrefDraft((p) => ({ ...p, "accessibility.highContrast": e.target.checked }))}
                                        />
                                        High Contrast Borders & Text
                                    </label>
                                    <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.9rem" }}>
                                        <input
                                            type="checkbox"
                                            checked={prefDraft["accessibility.reducedMotion"]}
                                            onChange={(e) => setPrefDraft((p) => ({ ...p, "accessibility.reducedMotion": e.target.checked }))}
                                        />
                                        Reduced Motion
                                    </label>
                                </div>

                                <div className="field">
                                    <span className="field-label">Enabled Dashboard Widgets</span>
                                    <div className="grid-2">
                                        {(Object.keys(WIDGET_LABELS) as DashboardWidgetKey[]).map((key) => {
                                            const checked = prefDraft["dashboard.widgets"].visibleWidgets.includes(key);
                                            return (
                                                <label key={key} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.88rem" }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={(e) => {
                                                            const next = e.target.checked
                                                                ? [...prefDraft["dashboard.widgets"].visibleWidgets, key]
                                                                : prefDraft["dashboard.widgets"].visibleWidgets.filter((k) => k !== key);
                                                            if (next.length > 0) {
                                                                setPrefDraft((p) => ({
                                                                    ...p,
                                                                    "dashboard.widgets": { ...p["dashboard.widgets"], visibleWidgets: next }
                                                                }));
                                                            }
                                                        }}
                                                    />
                                                    {WIDGET_LABELS[key]}
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div>
                                    <button type="submit" className="btn btn-primary" disabled={savingPrefs}>
                                        {savingPrefs ? "Saving..." : "Save Preferences"}
                                    </button>
                                </div>
                            </form>
                        </section>
                    </div>

                    {/* Right: Assignments & Security */}
                    <div className="stack-lg">
                        <section className="card">
                            <div className="card-header">
                                <h2 className="card-title">Teaching Assignments</h2>
                            </div>
                            {profileData.assignments.length === 0 ? (
                                <p style={{ fontSize: "0.86rem", color: "var(--text-muted)", margin: 0 }}>No active assignments.</p>
                            ) : (
                                <div className="stack-sm">
                                    {profileData.assignments.map((a) => (
                                        <div key={a.sectionId} className="card-elevated">
                                            <div style={{ fontWeight: 700 }}>{a.className} Section {a.sectionName}</div>
                                            <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>AY {a.academicYearName}</div>
                                            <div className="row-wrap" style={{ marginTop: "6px", gap: "6px" }}>
                                                {a.subjects.map((sub) => (
                                                    <span key={sub.subjectId} className="badge badge-neutral">{sub.subjectName}</span>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        <section className="card">
                            <div className="card-header">
                                <div>
                                    <h2 className="card-title">Account Security & Sessions</h2>
                                    <p className="card-subtitle">Active sessions: {sessionsSummary?.activeSessionsCount ?? 0}</p>
                                </div>
                                <Shield size={18} color="var(--brand-navy)" />
                            </div>

                            <form onSubmit={handleChangePassword} className="stack-md" style={{ marginBottom: "18px" }}>
                                <label className="field">
                                    <span className="field-label">Current Password</span>
                                    <input type="password" className="input" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
                                </label>
                                <label className="field">
                                    <span className="field-label">New Password (min 10 chars, upper/lower/digit/symbol)</span>
                                    <input type="password" className="input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
                                </label>
                                <button type="submit" className="btn btn-accent" disabled={changingPassword}>
                                    <Lock size={14} /> {changingPassword ? "Updating..." : "Change Password"}
                                </button>
                            </form>

                            {sessionsSummary?.sessions ? (
                                <div className="stack-sm">
                                    <div className="field-label">Active Sessions</div>
                                    {sessionsSummary.sessions.map((s) => (
                                        <div key={s.id} style={{ padding: "8px 10px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)", fontSize: "0.8rem" }}>
                                            <div className="row-between">
                                                <strong>{s.isCurrent ? "Current Browser Session" : `Session #${s.id}`}</strong>
                                                {s.isCurrent ? <span className="badge badge-success">Active</span> : null}
                                            </div>
                                            <div style={{ color: "var(--text-muted)", marginTop: "2px", wordBreak: "break-word" }}>
                                                {s.userAgent || "Unknown client"}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : null}
                        </section>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
