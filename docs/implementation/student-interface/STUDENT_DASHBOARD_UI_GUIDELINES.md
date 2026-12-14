# Student Dashboard — UI & Design System Guidelines

> **Canonical Token Source:** `frontend/src/styles/tokens.css` & `frontend/src/styles/global.css`  
> **Primary Design Goal:** Unified visual language with the Teacher Dashboard (`#14213D` Navy, `#F4EDE0` Cream, `#FF6B5B` Coral) paired with an independent student-first navigation and page suite.

---

## 1. Reused Brand Color Palette & CSS Tokens

All Student Portal components consume CSS custom properties from `tokens.css` (supporting light mode, `[data-theme="dark"]`, and `[data-contrast="high"]`):

| Token Name | Light Value | Dark Value | Usage |
|---|---|---|---|
| `--brand-navy` | `#14213D` | `#14213D` | Sidebar background, primary buttons (`.btn-primary`), headings, progress bars, table headers emphasis |
| `--brand-cream` | `#F4EDE0` | `#10192D` | App shell page background (`body`, `.student-shell`) |
| `--brand-cream-soft` | `#F9F5ED` | `#14213D` | Secondary panels, practice boxes, sticky topbar translucency base |
| `--brand-surface-card` | `#FCFBF8` | `#182747` | Primary content cards (`.card`), dashboard panels |
| `--brand-surface-elevated` | `#FFFFFF` | `#1E3056` | Nested cards (`.card-elevated`), form inputs, table surfaces, modals |
| `--brand-surface-tint` | `#EFE6D5` | `#233863` | Progress tracks (`.student-progress-track`), skeletons, hover tints |
| `--brand-coral` | `#FF6B5B` | `#FF6B5B` | Active left sidebar indicator (`.student-nav-link.active::before`), unread notification badges, accent CTAs (`.btn-accent`), hero book mark |
| `--brand-coral-text` | `#B83326` | `#FF8E82` | Eyebrow labels (`.student-eyebrow`), inline action links (`.student-tool-link`) for WCAG contrast |
| `--text-primary` / `--text-secondary` / `--text-muted` | `#14213D` / `#48546A` / `#667185` | `#F4EDE0` / `#D7DDF0` / `#AEBAD1` | Hierarchical typography |
| `--status-success-*`, `--status-warning-*`, `--status-danger-*`, `--status-info-*` | Semantic warm-compatible palette | Dark variants | `StatusBadge`, `ErrorBanner`, `UnavailableNotice`, and assessment/lesson states |

---

## 2. Typography, Radii & Spacing
- **Font Stack (`--font-sans`):** `"Urbanist", "Plus Jakarta Sans", "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif`.
- **Scale & Helpers:** `.page-title` (`1.55rem`, `700`), `.page-subtitle` (`0.92rem`), `.card-title` (`1.05rem`), `.card-subtitle` (`0.84rem`), `.kpi-value` (`1.85rem`, `tabular-nums`), `.student-eyebrow` (`0.66rem`, uppercase `0.11em` tracking).
- **Radii:** `--radius-xs` (`6px`), `--radius-sm` (`8px`), `--radius-md` (`12px`), `--radius-lg` (`16px`), `--radius-pill` (`999px`).
- **Spacing Utilities:** `.stack-sm` (`8px`), `.stack-md` (`14px`), `.stack-lg` (`20px`), `.row-wrap` (`10px`), `.row-between` (`12px`).

---

## 3. Shared vs. Student-Specific Components

### Reused Directly Without Modification
- `frontend/src/shared/components/StateViews.tsx`: `LoadingSkeleton`, `EmptyState`, `ErrorBanner`, `UnavailableNotice`, `StatusBadge`, `PaginationControls`, `ModalDialog`, `ConfirmDialog`.
- `frontend/src/features/teacher-dashboard/components/SimpleCharts.tsx`: `HorizontalBarChart` (used in `StudentProgressPage` with existing `#14213D` / `#FF6B5B` bars).
- `frontend/src/shared/api/client.ts`: Single shared HTTP & WebSocket client (`apiRequest`, `resolveApiUrl`, `resolveWsUrl`).
- `frontend/src/features/auth/*`: Shared `AuthProvider`, `LoginPage`, `RequireRole`, `RoleHomeRedirect`.

### Student-Specific Modules (`frontend/src/features/student/`)
- `layout/StudentLayout.tsx` — Navy student sidebar (`8` student navigation items, unread badge, avatar/initials, sign-out) + sticky topbar (title/subtitle, lesson search bar, notification bell quick drawer, profile link). Never mounts Teacher links.
- Student Pages & Views: `dashboard/StudentDashboardPage.tsx`, `learning/{MyLearningPage,SubjectDetailPage,LessonPlayerPage}.tsx`, `assessments/{StudentAssessmentsPage,StudentAssessmentDetailPage,StudentAttemptPage}.tsx`, `timetable/StudentTimetablePage.tsx`, `live-classes/StudentLiveClassroomPage.tsx`, `progress/StudentProgressPage.tsx`, `notifications/StudentNotificationsPage.tsx`, `profile/StudentProfilePage.tsx`.

---

## 4. Responsive Breakpoints (Shared with Teacher Dashboard)
- **`> 1120px` (Desktop):** Persistent `260px` sidebar, `kpi-grid` multi-column KPI strip, `.dashboard-main-grid` (`1.55fr` / `1fr`), `.grid-2`, `.grid-3`, and full desktop timetable tables (`.student-desktop-schedule`).
- **`<= 1120px` (Small Desktop / Large Tablet):** `.dashboard-main-grid` collapses cleanly to 1 column; `.grid-3` and `.student-tool-grid` adjust to 2 columns.
- **`<= 900px` (Tablet / Mobile Drawer):** `.student-sidebar` converts to off-canvas slide-over drawer triggered by `.student-menu-button` with `.student-sidebar-overlay`; timetable switches automatically from `.student-desktop-schedule` table to stacked touch-friendly `.student-mobile-agenda` cards.
- **`<= 640px` (Mobile):** Single-column `.grid-2` / `.grid-3`, compact padding (`16px 14px`), hidden decorative hero art (`.student-welcome-art`), compact topbar without overflowing header items.
- **Accessibility:** Honors `[data-reduced-motion="true"]`, `@media (prefers-reduced-motion: reduce)`, `[data-contrast="high"]`, keyboard `Escape` modal closing, `role="status"`/`aria-live="polite"`, and clear `:focus-visible` outlines in Coral.
