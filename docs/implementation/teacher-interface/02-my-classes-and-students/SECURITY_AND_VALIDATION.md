# Module 02 — My Classes & Students: Security, Validation & Privacy

> **Cross-Reference**: [`AUTHORIZATION_AND_DATA_ISOLATION.md`](../AUTHORIZATION_AND_DATA_ISOLATION.md)

---

## 1. Access Control Rules

1. **Tenant Isolation**: Every SQL query filters strictly by `school_id = req.context.schoolId`. Client `schoolId` overrides fail with `403 CLIENT_TENANT_OVERRIDE`.
2. **Section-Level ABAC (`requireTeacherSectionAssignment`)**: Calling `/sections/:sectionId/students` requires an active `teacher_assignments` row (within optional `start_date`/`end_date`) for `(req.context.schoolId, req.user.teacherId, sectionId)`. Unassigned same-school sections return `403 SECTION_ASSIGNMENT_REQUIRED`.
3. **Class-Level & Student-Level ABAC**:
   - Calling `/classes/:classId` or `/classes/:classId/sections` intersects against active `teacher_assignments` within `class_id`.
   - Calling `/students/:studentId` or `/students/:studentId/academic-summary` MUST join `(student_enrollments INNER JOIN teacher_assignments)` on `(school_id, section_id)` where both enrollment and assignment are active — proving the teacher actually teaches a section containing that student!
4. **`403` vs `404` Anti-Enumeration**: Cross-school IDs always return `404 NOT_FOUND`. Student search (`MC-05`) silently scopes to assigned sections (`200 []` on out-of-scope names/IDs) so teachers cannot probe sibling sections.

---

## 2. Student PII Safeguarding & Validation

- Never return `users.password_hash`, auth metadata, financial fields, or sensitive welfare records.
- Guardian contact fields (`DOQ-014`) require explicit approval before exposure in `MC-07`.
- All path IDs validate strictly `/^[1-9]\d*$/`; `LIKE` search inputs escape SQL wildcards `%` and `_` and enforce max character length (`Zod .strict()`).
