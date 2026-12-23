import React, { useCallback, useEffect, useState } from "react";
import { EmptyState, ErrorBanner, LoadingSkeleton } from "../../../shared/components/StateViews";
import { usePreferences } from "../../preferences/preferencesContextDef";
import { courseAdminApi, type AuditLogItem, type CourseAdminProfile } from "../api/course-admin.api";

export function CourseAdminSettingsPage() {
    const { preferences, patchPreferences } = usePreferences();
    const [profile, setProfile] = useState<CourseAdminProfile | null>(null);
    const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const [profileForm, setProfileForm] = useState({ name: "", jobTitle: "", department: "", bio: "" });
    const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "" });

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [p, logs] = await Promise.all([
                courseAdminApi.getProfile(),
                courseAdminApi.listAuditLogs({ limit: 15 })
            ]);
            setProfile(p);
            setProfileForm({
                name: p.name,
                jobTitle: p.jobTitle || "",
                department: p.department || "",
                bio: p.bio || ""
            });
            setAuditLogs(logs.items);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load Course Admin settings.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!profile) return;
        setError(null);
        setNotice(null);
        try {
            const updated = await courseAdminApi.updateProfile({
                name: profileForm.name.trim(),
                jobTitle: profileForm.jobTitle.trim() || null,
                department: profileForm.department.trim() || null,
                bio: profileForm.bio.trim() || null,
                expectedVersion: profile.version
            });
            setProfile(updated);
            setNotice("Profile updated.");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update profile.");
        }
    };

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setNotice(null);
        try {
            await courseAdminApi.changePassword(pwForm);
            setPwForm({ currentPassword: "", newPassword: "" });
            setNotice("Password changed successfully. Other sessions have been revoked.");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to change password.");
        }
    };

    if (loading) return <div className="card"><LoadingSkeleton rows={6} height={24} /></div>;

    return (
        <div className="stack-lg">
            {notice ? <div className="card" style={{ borderLeft: "4px solid var(--status-success-text)", padding: "12px 16px" }} role="status">{notice}</div> : null}
            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

            <div className="grid-2">
                <form onSubmit={(e) => void handleSaveProfile(e)} className="card stack-md">
                    <h2 className="section-title" style={{ margin: 0 }}>Profile</h2>
                    <label className="field">
                        <span className="field-label">Full Name</span>
                        <input className="input" required value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} />
                    </label>
                    <div className="grid-2">
                        <label className="field">
                            <span className="field-label">Job Title</span>
                            <input className="input" value={profileForm.jobTitle} onChange={(e) => setProfileForm({ ...profileForm, jobTitle: e.target.value })} />
                        </label>
                        <label className="field">
                            <span className="field-label">Department</span>
                            <input className="input" value={profileForm.department} onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })} />
                        </label>
                    </div>
                    <label className="field">
                        <span className="field-label">Bio</span>
                        <textarea className="input" rows={3} value={profileForm.bio} onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })} />
                    </label>
                    <div className="text-muted" style={{ fontSize: "0.82rem" }}>
                        Scope: {profile?.isSchoolWide ? "School-Wide Course Administrator" : `Scoped (${profile?.scopes?.length ?? 0} assigned courses)`} · Role: CONTENT_ADMIN
                    </div>
                    <button type="submit" className="btn btn-primary">Save Profile</button>
                </form>

                <div className="stack-md">
                    <form onSubmit={(e) => void handleChangePassword(e)} className="card stack-md">
                        <h2 className="section-title" style={{ margin: 0 }}>Change Password</h2>
                        <label className="field">
                            <span className="field-label">Current Password</span>
                            <input className="input" type="password" required value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} />
                        </label>
                        <label className="field">
                            <span className="field-label">New Password (min 8 chars)</span>
                            <input className="input" type="password" required minLength={8} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} />
                        </label>
                        <button type="submit" className="btn btn-secondary">Update Password</button>
                    </form>

                    <div className="card stack-sm">
                        <h2 className="section-title" style={{ margin: 0 }}>Display Preferences</h2>
                        <label className="field">
                            <span className="field-label">Theme</span>
                            <select
                                className="input"
                                value={preferences["ui.theme"]}
                                onChange={(e) => void patchPreferences({ "ui.theme": e.target.value as "light" | "dark" }).then(() => setNotice("Theme updated."))}
                            >
                                <option value="light">Light (Cream & Navy)</option>
                                <option value="dark">Dark Mode</option>
                            </select>
                        </label>
                    </div>
                </div>
            </div>

            <div className="card stack-md">
                <h2 className="section-title" style={{ margin: 0 }}>Recent Audit Logs</h2>
                {auditLogs.length === 0 ? (
                    <EmptyState title="No audit events yet" description="Actions performed in the Course Admin portal are recorded here." />
                ) : (
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead>
                                <tr><th>Timestamp</th><th>Action</th><th>Entity</th><th>Actor</th></tr>
                            </thead>
                            <tbody>
                                {auditLogs.map((log) => (
                                    <tr key={log.id}>
                                        <td>{new Date(log.occurredAt).toLocaleString()}</td>
                                        <td><strong>{log.action}</strong></td>
                                        <td>{log.entityType}{log.entityId ? ` #${log.entityId}` : ""}</td>
                                        <td>{log.actorName || "Course Admin"}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
