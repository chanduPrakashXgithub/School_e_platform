export type PortalRole = "TEACHER" | "STUDENT";

export function getPortalHome(role: string | null | undefined): string {
    return role === "STUDENT" ? "/student/dashboard" : "/teacher/dashboard";
}
