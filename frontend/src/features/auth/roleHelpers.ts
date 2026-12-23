export type PortalRole = "TEACHER" | "STUDENT" | "CONTENT_ADMIN";

export function getPortalHome(role: string | null | undefined): string {
    if (role === "STUDENT") return "/student/dashboard";
    if (role === "CONTENT_ADMIN") return "/course-admin/dashboard";
    return "/teacher/dashboard";
}

export function getPortalPrefix(role: string | null | undefined): string {
    if (role === "STUDENT") return "/student";
    if (role === "CONTENT_ADMIN") return "/course-admin";
    return "/teacher";
}
