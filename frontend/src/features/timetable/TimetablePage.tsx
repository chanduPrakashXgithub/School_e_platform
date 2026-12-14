import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BookOpen, CalendarDays, Clock, Info, Radio } from "lucide-react";
import { apiRequest } from "../../shared/api/client";
import { usePreferences } from "../preferences/preferencesContextDef";
import { EmptyState, ErrorBanner, LoadingSkeleton, ModalDialog, StatusBadge } from "../../shared/components/StateViews";
import type { CalendarEventItem, TimetableFilterMeta, TimetableOccurrence } from "../../shared/types/api";

function occSubject(occ: TimetableOccurrence): string {
    return occ.subject || occ.subjectName || "Subject";
}

function occClassSection(occ: TimetableOccurrence): string {
    const cls = occ.class || occ.className || "";
    const sec = occ.section || occ.sectionName || "";
    return `${cls} ${sec}`.trim();
}

function occRoom(occ: TimetableOccurrence): string | null {
    const raw = occ.room ?? occ.roomName ?? null;
    if (!raw) return null;
    return /^room\b/i.test(raw) ? raw : `Room ${raw}`;
}

export function TimetablePage() {
    const [searchParams] = useSearchParams();
    const { formatTime, formatDate } = usePreferences();

    const initialView = (searchParams.get("view") as "day" | "week" | "month") || "day";
    const [view, setView] = useState<"day" | "week" | "month">(initialView);
    const [anchorDate, setAnchorDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
    const [sectionId, setSectionId] = useState("");
    const [subjectId, setSubjectId] = useState("");
    const [eventType, setEventType] = useState("");

    const [filtersMeta, setFiltersMeta] = useState<TimetableFilterMeta | null>(null);
    const [dayData, setDayData] = useState<{ date: string; timezone: string; occurrences: TimetableOccurrence[]; calendarEvents: CalendarEventItem[] } | null>(null);
    const [weekData, setWeekData] = useState<{ fromDate: string; toDate: string; days: Array<{ date: string; occurrences: TimetableOccurrence[]; calendarEvents: CalendarEventItem[] }>; calendarEvents: CalendarEventItem[] } | null>(null);
    const [monthData, setMonthData] = useState<{ month: string; days: Array<{ date: string; classesCount: number; cancelledCount: number; eventsCount: number }>; calendarEvents: CalendarEventItem[] } | null>(null);
    const [exceptions, setExceptions] = useState<Array<{ exceptionId: string; exceptionDate: string; exceptionType: string; className: string; sectionName: string; subjectName: string; reason: string | null }>>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedOccurrence, setSelectedOccurrence] = useState<TimetableOccurrence | null>(null);
    const [selectedEvent, setSelectedEvent] = useState<CalendarEventItem | null>(null);

    useEffect(() => {
        apiRequest<TimetableFilterMeta>("/api/v1/teacher/timetable/filters")
            .then(setFiltersMeta)
            .catch(() => {});
    }, []);

    const loadTimetable = useCallback(async () => {
        setLoading(true);
        setError(null);
        const query = {
            date: anchorDate,
            month: anchorDate.slice(0, 7),
            sectionId: sectionId || undefined,
            subjectId: subjectId || undefined,
            eventType: eventType || undefined
        };

        try {
            if (view === "day") {
                const res = await apiRequest<typeof dayData>("/api/v1/teacher/timetable/day", {
                    query: { date: query.date, sectionId: query.sectionId, subjectId: query.subjectId, eventType: query.eventType }
                });
                setDayData(res);
            } else if (view === "week") {
                const res = await apiRequest<typeof weekData>("/api/v1/teacher/timetable/week", {
                    query: { date: query.date, sectionId: query.sectionId, subjectId: query.subjectId, eventType: query.eventType }
                });
                setWeekData(res);
            } else {
                const res = await apiRequest<typeof monthData>("/api/v1/teacher/timetable/month", {
                    query: { month: query.month, sectionId: query.sectionId, subjectId: query.subjectId, eventType: query.eventType }
                });
                setMonthData(res);
            }
            const ex = await apiRequest<{ exceptions: typeof exceptions }>("/api/v1/teacher/timetable/exceptions");
            setExceptions(ex.exceptions ?? []);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load timetable");
        } finally {
            setLoading(false);
        }
    }, [view, anchorDate, sectionId, subjectId, eventType]);

    useEffect(() => {
        void loadTimetable();
    }, [loadTimetable]);

    const openOccurrence = async (occ: TimetableOccurrence) => {
        const occKey = occ.occurrenceId || `${occ.scheduleId}-${occ.date}`;
        try {
            const detail = await apiRequest<TimetableOccurrence>(`/api/v1/teacher/timetable/occurrences/${occKey}`, {
                query: { date: occ.date }
            });
            setSelectedOccurrence(detail);
        } catch {
            setSelectedOccurrence(occ);
        }
    };

    const openEvent = async (ev: CalendarEventItem) => {
        try {
            const detail = await apiRequest<CalendarEventItem>(`/api/v1/teacher/calendar/events/${ev.eventId}`);
            setSelectedEvent(detail);
        } catch {
            setSelectedEvent(ev);
        }
    };

    return (
        <div className="stack-lg">
            {/* Controls & Filters */}
            <section className="card">
                <div className="row-between" style={{ flexWrap: "wrap", gap: "12px" }}>
                    <div className="row-wrap" role="tablist" aria-label="Timetable view mode">
                        {(["day", "week", "month"] as const).map((mode) => (
                            <button
                                key={mode}
                                type="button"
                                role="tab"
                                aria-selected={view === mode}
                                className={view === mode ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"}
                                onClick={() => setView(mode)}
                            >
                                {mode.charAt(0).toUpperCase() + mode.slice(1)} View
                            </button>
                        ))}
                    </div>

                    <div className="row-wrap" style={{ gap: "8px" }}>
                        <input
                            type={view === "month" ? "month" : "date"}
                            aria-label="Timetable anchor date"
                            className="input"
                            value={view === "month" ? anchorDate.slice(0, 7) : anchorDate}
                            onChange={(e) => {
                                const val = e.target.value;
                                setAnchorDate(view === "month" ? `${val}-01` : val);
                            }}
                            style={{ width: "auto", padding: "6px 10px" }}
                        />
                        <select
                            aria-label="Filter timetable by section"
                            className="select"
                            value={sectionId}
                            onChange={(e) => setSectionId(e.target.value)}
                            style={{ width: "auto" }}
                        >
                            <option value="">All Sections</option>
                            {filtersMeta?.sections.map((s) => (
                                <option key={s.sectionId} value={s.sectionId}>{s.className} {s.sectionName}</option>
                            ))}
                        </select>
                        <select
                            aria-label="Filter timetable by subject"
                            className="select"
                            value={subjectId}
                            onChange={(e) => setSubjectId(e.target.value)}
                            style={{ width: "auto" }}
                        >
                            <option value="">All Subjects</option>
                            {filtersMeta?.subjects.map((sub) => (
                                <option key={sub.subjectId} value={sub.subjectId}>{sub.subjectName}</option>
                            ))}
                        </select>
                        <select
                            aria-label="Filter calendar events"
                            className="select"
                            value={eventType}
                            onChange={(e) => setEventType(e.target.value)}
                            style={{ width: "auto" }}
                        >
                            <option value="">All Events</option>
                            {(filtersMeta?.eventTypes || ["HOLIDAY", "EXAM", "EVENT", "CLOSURE"]).map((t) => (
                                <option key={t} value={t}>{t}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </section>

            {error ? <ErrorBanner message={error} onRetry={() => void loadTimetable()} /> : null}

            {loading ? (
                <LoadingSkeleton rows={5} height={28} />
            ) : view === "day" && dayData ? (
                <div className="dashboard-main-grid">
                    <section className="card">
                        <div className="card-header">
                            <div>
                                <h2 className="card-title">Schedule for {formatDate(dayData.date, dayData.timezone)}</h2>
                                <p className="card-subtitle">Active classes, substitutions, holiday suspensions, and Studio overlays</p>
                            </div>
                        </div>

                        {dayData.occurrences.length === 0 ? (
                            <EmptyState
                                icon={<CalendarDays size={20} />}
                                title="No scheduled timetable slots"
                                description="No regular or substituted periods fall on this date under current filters."
                            />
                        ) : (
                            <div className="stack-sm">
                                {dayData.occurrences.map((occ) => (
                                    <div
                                        key={`${occ.scheduleId}-${occ.date}-${occ.startsAt}`}
                                        className="card-elevated"
                                        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}
                                    >
                                        <div>
                                            <div className="row-wrap" style={{ gap: "6px", marginBottom: "4px" }}>
                                                <span style={{ fontWeight: 700 }}>{occSubject(occ)} — {occClassSection(occ)}</span>
                                                <StatusBadge status={occ.scheduleStatus} />
                                                {occ.holidayEventTitle ? <span className="badge badge-danger">Holiday: {occ.holidayEventTitle}</span> : null}
                                            </div>
                                            <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                                                <Clock size={13} style={{ verticalAlign: "text-bottom", marginRight: "4px" }} />
                                                {formatTime(occ.startsAt, dayData.timezone)} – {formatTime(occ.endsAt, dayData.timezone)}
                                                {occRoom(occ) ? ` · ${occRoom(occ)}` : ""}
                                                {occ.lessonTitle ? ` · Lesson: ${occ.lessonTitle}` : ""}
                                            </div>
                                        </div>
                                        <div className="row-wrap" style={{ gap: "6px" }}>
                                            {occ.lessonId ? (
                                                <Link to={`/teacher/studio/lessons/${occ.lessonId}`} className="btn btn-secondary btn-sm">
                                                    <BookOpen size={13} /> Lesson
                                                </Link>
                                            ) : null}
                                            {(occ.liveSessionId || occ.sessionId) ? (
                                                <Link to="/teacher/live-classroom" className="btn btn-accent btn-sm">
                                                    <Radio size={13} /> Live
                                                </Link>
                                            ) : null}
                                            <button type="button" className="btn btn-primary btn-sm" onClick={() => void openOccurrence(occ)}>
                                                <Info size={13} /> Details
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    <div className="stack-lg">
                        <section className="card">
                            <div className="card-header">
                                <h2 className="card-title">School Calendar Events</h2>
                            </div>
                            {dayData.calendarEvents.length === 0 ? (
                                <p style={{ fontSize: "0.86rem", color: "var(--text-muted)", margin: 0 }}>No institutional events on this date.</p>
                            ) : (
                                <div className="stack-sm">
                                    {dayData.calendarEvents.map((ev) => (
                                        <button
                                            key={ev.eventId}
                                            type="button"
                                            className="card-elevated"
                                            style={{ textAlign: "left" }}
                                            onClick={() => void openEvent(ev)}
                                        >
                                            <div className="row-between">
                                                <StatusBadge status={ev.eventType} />
                                                <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{ev.scope}</span>
                                            </div>
                                            <div style={{ fontWeight: 700, marginTop: "6px" }}>{ev.title}</div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </section>

                        <section className="card">
                            <div className="card-header">
                                <h2 className="card-title">Upcoming Timetable Exceptions</h2>
                            </div>
                            {exceptions.length === 0 ? (
                                <p style={{ fontSize: "0.86rem", color: "var(--text-muted)", margin: 0 }}>No timetable exceptions in the current 14-day window.</p>
                            ) : (
                                <div className="stack-sm">
                                    {exceptions.map((ex) => (
                                        <div key={ex.exceptionId} style={{ padding: "10px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)" }}>
                                            <div className="row-between">
                                                <StatusBadge status={ex.exceptionType} />
                                                <span style={{ fontSize: "0.78rem" }}>{formatDate(ex.exceptionDate)}</span>
                                            </div>
                                            <div style={{ fontWeight: 600, fontSize: "0.88rem", marginTop: "4px" }}>
                                                {ex.subjectName} ({ex.className} {ex.sectionName})
                                            </div>
                                            {ex.reason ? <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{ex.reason}</div> : null}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                </div>
            ) : view === "week" && weekData ? (
                <section className="card">
                    <div className="card-header">
                        <div>
                            <h2 className="card-title">Weekly Schedule ({formatDate(weekData.fromDate)} – {formatDate(weekData.toDate)})</h2>
                            <p className="card-subtitle">7-day grid combining timetable slots, exceptions, and lesson overlays</p>
                        </div>
                    </div>
                    <div className="stack-md">
                        {weekData.days.map((d) => (
                            <div key={d.date} className="card-elevated">
                                <div className="row-between" style={{ marginBottom: "8px" }}>
                                    <strong>{formatDate(d.date)}</strong>
                                    <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                                        {d.occurrences.length} {d.occurrences.length === 1 ? "period" : "periods"}
                                    </span>
                                </div>
                                {d.calendarEvents.length > 0 ? (
                                    <div className="row-wrap" style={{ marginBottom: "8px" }}>
                                        {d.calendarEvents.map((ev) => (
                                            <span key={ev.eventId} className="badge badge-coral">{ev.eventType}: {ev.title}</span>
                                        ))}
                                    </div>
                                ) : null}
                                {d.occurrences.length === 0 ? (
                                    <span style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>No classes</span>
                                ) : (
                                    <div className="grid-2">
                                        {d.occurrences.map((o) => (
                                            <button
                                                key={`${o.scheduleId}-${o.startsAt}`}
                                                type="button"
                                                onClick={() => void openOccurrence(o)}
                                                style={{
                                                    textAlign: "left",
                                                    padding: "10px",
                                                    borderRadius: "var(--radius-sm)",
                                                    border: "1px solid var(--border-subtle)",
                                                    backgroundColor: "var(--brand-surface-card)",
                                                    color: "var(--text-primary)"
                                                }}
                                            >
                                                <div className="row-between">
                                                    <strong>{occSubject(o)}</strong>
                                                    <StatusBadge status={o.scheduleStatus} />
                                                </div>
                                                <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "3px" }}>
                                                    {formatTime(o.startsAt)} – {formatTime(o.endsAt)} · {occClassSection(o)}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </section>
            ) : monthData ? (
                <section className="card">
                    <div className="card-header">
                        <h2 className="card-title">Monthly Calendar ({monthData.month})</h2>
                    </div>
                    <div className="grid-3">
                        {monthData.days.map((d) => (
                            <button
                                key={d.date}
                                type="button"
                                onClick={() => {
                                    setAnchorDate(d.date);
                                    setView("day");
                                }}
                                style={{
                                    textAlign: "left",
                                    padding: "10px 12px",
                                    borderRadius: "var(--radius-sm)",
                                    border: "1px solid var(--border-subtle)",
                                    backgroundColor: d.eventsCount > 0 ? "var(--brand-coral-soft)" : "var(--brand-surface-elevated)"
                                }}
                            >
                                <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{formatDate(d.date)}</div>
                                <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "3px" }}>
                                    {d.classesCount} active · {d.cancelledCount} cancelled · {d.eventsCount} events
                                </div>
                            </button>
                        ))}
                    </div>
                </section>
            ) : null}

            <ModalDialog open={Boolean(selectedOccurrence)} title="Timetable Period Details" onClose={() => setSelectedOccurrence(null)}>
                {selectedOccurrence ? (
                    <div className="stack-sm">
                        <div className="row-between">
                            <strong style={{ fontSize: "1.02rem" }}>{occSubject(selectedOccurrence)}</strong>
                            <StatusBadge status={selectedOccurrence.scheduleStatus} />
                        </div>
                        <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                            {occClassSection(selectedOccurrence)} · {formatDate(selectedOccurrence.date)} · {formatTime(selectedOccurrence.startsAt)} – {formatTime(selectedOccurrence.endsAt)}
                        </p>
                        {occRoom(selectedOccurrence) ? <p style={{ margin: 0, fontSize: "0.88rem" }}>{occRoom(selectedOccurrence)}</p> : null}
                        {selectedOccurrence.lessonTitle ? <p style={{ margin: 0, fontSize: "0.88rem" }}>Pinned Lesson: {selectedOccurrence.lessonTitle}</p> : null}
                        <div className="row-wrap" style={{ marginTop: "8px" }}>
                            <Link to="/teacher/studio" className="btn btn-secondary btn-sm">Open Studio</Link>
                            <Link to="/teacher/live-classroom" className="btn btn-primary btn-sm">Live Classroom</Link>
                        </div>
                    </div>
                ) : null}
            </ModalDialog>

            <ModalDialog open={Boolean(selectedEvent)} title={selectedEvent?.title || "Calendar Event"} onClose={() => setSelectedEvent(null)}>
                {selectedEvent ? (
                    <div className="stack-sm">
                        <StatusBadge status={selectedEvent.eventType} />
                        <p style={{ margin: 0, fontSize: "0.9rem" }}>
                            {formatDate(selectedEvent.startDate)} – {formatDate(selectedEvent.endDate)} ({selectedEvent.scope})
                        </p>
                        <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                            {selectedEvent.description || "No additional event description."}
                        </p>
                    </div>
                ) : null}
            </ModalDialog>
        </div>
    );
}
