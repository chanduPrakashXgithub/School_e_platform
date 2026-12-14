import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./authContextDef";
import { LoadingSkeleton } from "../../shared/components/StateViews";

export type PortalRole = "TEACHER" | "STUDENT";

export function getPortalHome(role: string | null | undefined): string {
    return role === "STUDENT" ? "/student/dashboard" : "/teacher/dashboard";
}

export function RequireRole({ role, children }: { role: PortalRole; children: React.ReactNode }) {
    const { user, initializing } = useAuth();
    const location = useLocation();

    if (initializing) {
        return <div style={{ maxWidth: "680px", margin: "64px auto", padding: "24px" }}>
            <LoadingSkeleton rows={4} height={26} />
        </div>;
    }

    if (!user) {
        return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
    }

    if (user.role !== role) {
        return <Navigate to={getPortalHome(user.role)} replace />;
    }

    return <>{children}</>;
}

export function RoleHomeRedirect() {
    const { user, initializing } = useAuth();

    if (initializing) {
        return <div style={{ maxWidth: "680px", margin: "64px auto", padding: "24px" }}>
            <LoadingSkeleton rows={4} height={26} />
        </div>;
    }

    return <Navigate to={user ? getPortalHome(user.role) : "/login"} replace />;
}
