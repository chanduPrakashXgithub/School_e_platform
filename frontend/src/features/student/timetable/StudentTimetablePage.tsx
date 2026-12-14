import { useCallback, useEffect, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import {
    EmptyState,
    ErrorBanner,
    LoadingSkeleton,
    ModalDialog,
    StatusBadge,
    UnavailableNotice
} from "../../../shared/components/StateViews";
import type {
    StudentAccessStatus,
    StudentCalendarEvent,
    StudentSubjectSummary,
    StudentTimetableOccurrence
} from "../../../shared/types/api";
import { usePreferences } from "../../preferences/preferencesContextDef";
import { studentLearningApi } from "../api/student-learning.api";
import { studentTimetableApi, type StudentSectionMeta } from "../api/student-timetable.api";
import { formatErrorMessage, getTodayIsoInTimezone } from "../utils/student-helpers";

function shiftIsoDate(isoDate: string, deltaDays: number): string {
    const dt = new Date(`${isoDate}T12:00:00Z`);
    dt.setUTCDate(dt.getUTCDate() + deltaDays);
    return dt.toISOString().slice(0, 10);
}

function shiftIsoMonth(ym: string, deltaMonths: number): string {
    const [yStr, mStr] = ym.split("-");
    const dt = new Date(Date.UTC(Number(yStr), Number(mStr) - 1 + deltaMonths, 1));
    return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function StudentTimetablePage() {
    const { schoolTimezone, formatDate, formatTime } = usePreferences();

    const [viewMode, setViewMode] = useState<"day" | "week" | "month">("week");
    const [selectedDate, setSelectedDate] = useState(() => getTodayIsoInTimezone(schoolTimezone));
    const [selectedMonth, setSelectedMonth] = useState(() => getTodayIsoInTimezone(schoolTimezone).slice(0, 7));
    const [subjectFilter, setSubjectFilter] = useState("");
    const [subjects, setSubjects] = useState<StudentSubjectSummary[]>([]);

    const [accessStatus, setAccessStatus] = useState<StudentAccessStatus>("ACTIVE_ENROLLMENT");
    const [sectionMeta, setSectionMeta] = useState<StudentSectionMeta | null>(null);
    const [timezone, setTimezone] = useState(schoolTimezone);
    const [dayOccurrences, setDayOccurrences] = useState<StudentTimetableOccurrence[]>([]);
    const [weekDays, setWeekDays] = useState<Array<{
        date: string;
        dayOfWeek: number;
        occurrences: StudentTimetableOccurrence[];
        calendarEvents: StudentCalendarEvent[];
    }>>([]);
    const [monthDays, setMonthDays] = useState<Array<{
        date: string;
        classesCount: number;
        cancelledCount: number;
        eventsCount: number;
    }>>([]);
    const [calendarEvents, setCalendarEvents] = useState<StudentCalendarEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<{ message: string; code?: string } | null>(null);

    const [selectedOccurrence, setSelectedOccurrence] = useState<StudentTimetableOccurrence | null>(null);
    const [selectedEvent, setSelectedEvent] = useState<StudentCalendarEvent | null>(null);

    useEffect(() => {
        studentLearningApi.listSubjects("CURRENT")
            .then((res) => setSubjects(res.subjects ?? []))
            .catch(() => {
                // Optional subject list
            });
    }, []);

    const loadTimetable = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            if (viewMode === "day") {
                const res = await studentTimetableApi.getDay({
                    date: selectedDate,
                    subjectId: subjectFilter || undefined
                });
                setAccessStatus(res.accessStatus);
                setSectionMeta(res.section);
                setTimezone(res.timezone);
                setDayOccurrences(res.occurrences ?? []);
                setCalendarEvents(res.calendarEvents ?? []);
            } else if (viewMode === "week") {
                const res = await studentTimetableApi.getWeek({
                    date: selectedDate,
                    subjectId: subjectFilter || undefined
                });
                setAccessStatus(res.accessStatus);
                setSectionMeta(res.section);
                setTimezone(res.timezone);
                setWeekDays(res.days ?? []);
                setCalendarEvents(res.calendarEvents ?? []);
            } else {
                const res = await studentTimetableApi.getMonth({
                    month: selectedMonth,
                    subjectId: subjectFilter || undefined
                });
                setAccessStatus(res.accessStatus);
                setSectionMeta(res.section);
                setTimezone(res.timezone);
                setMonthDays(res.days ?? []);
                setCalendarEvents(res.calendarEvents ?? []);
            }
        } catch (err) {
            setError(formatErrorMessage(err, "Unable to load your timetable."));
        } finally {
            setLoading(false);
        }
    }, [viewMode, selectedDate, selectedMonth, subjectFilter]);

    useEffect(() => {
        void loadTimetable();
    }, [loadTimetable]);

    const openOccurrence = async (occ: StudentTimetableOccurrence) => {
        setSelectedOccurrence(occ);
        try {
            const full = await studentTimetableApi.getOccurrenceDetail(occ.occurrenceId, occ.date);
            setSelectedOccurrence(full);
        } catch {
            // Keep existing occurrence summary if detail refresh fails
        }
    };

    const openEvent = async (ev: StudentCalendarEvent) => {
        setSelectedEvent(ev);
        try {
            const full = await studentTimetableApi.getEventDetail(ev.eventId);
            setSelectedEvent(full);
        } catch {
            // Keep existing event summary
        }
    };

    const handleStep = (dir: -1 | 1) => {
        if (viewMode === "day") {
            setSelectedDate((d) => shiftIsoDate(d, dir));
        } else if (viewMode === "week") {
            setSelectedDate((d) => shiftIsoDate(d, dir * 7));
        } else {
            setSelectedMonth((m) => shiftIsoMonth(m, dir));
        }
    };

    return (
        <div className="stack-lg">
            {/* Controls Header */}
            <section className="card stack-md">
                <div className="row-between" style={{ flexWrap: "wrap" }}>
                    <div className="student-filter-pills" role="tablist" aria-label="Timetable view mode">
                        {(["day", "week", "month"] as const).map((mode) => (
                            <button
                                key={mode}
                                type="button"
                                role="tab"
                                aria-selected={viewMode === mode}
                                className={`btn btn-sm ${viewMode === mode ? "btn-primary" : "btn-secondary"}`}
                                onClick={() => setViewMode(mode)}
                            >
                                {mode[0].toUpperCase() + mode.slice(1)} View
                            </button>
                        ))}
                    </div>

                    <div className="row-wrap">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleStep(-1)} aria-label="Previous period">
                            <ChevronLeft size={14} /> Prev
                        </button>
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                                const today = getTodayIsoInTimezone(timezone);
                                setSelectedDate(today);
                                setSelectedMonth(today.slice(0, 7));
                            }}
                        >
                            Today
                        </button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleStep(1)} aria-label="Next period">
                            Next <ChevronRight size={14} />
                        </button>
                    </div>
                </div>

                <div className="row-between" style={{ flexWrap: "wrap" }}>
                    <div className="row-wrap">
                        {sectionMeta ? (
                            <span className="badge badge-navy">
                                {sectionMeta.className} · Section {sectionMeta.sectionName}
                            </span>
                        ) : null}
                        <span className="card-subtitle">Timezone: {timezone}</span>
                    </div>

                    <div className="row-wrap">
                        {viewMode !== "month" ? (
                            <input
                                type="date"
                                className="input"
                                style={{ width: "auto" }}
                                aria-label="Timetable date"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                            />
                        ) : (
                            <input
                                type="month"
                                className="input"
                                style={{ width: "auto" }}
                                aria-label="Timetable month"
                                value={selectedMonth}
                                onChange={(e) => setSelectedMonth(e.target.value)}
                            />
                        )}
                        <select
                            className="select"
                            style={{ width: "auto" }}
                            aria-label="Filter timetable by subject"
                            value={subjectFilter}
                            onChange={(e) => setSubjectFilter(e.target.value)}
                        >
                            <option value="">All Subjects</option>
                            {subjects.map((s) => (
                                <option key={s.subjectId} value={s.subjectId}>{s.name}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </section>

            {accessStatus === "NO_ACTIVE_ENROLLMENT" ? (
                <UnavailableNotice
                    label="Section Timetable"
                    reason="You do not have an active class section enrollment for the current academic year."
                />
            ) : null}

            {error ? (
                <ErrorBanner message={error.message} code={error.code} onRetry={() => void loadTimetable()} />
            ) : null}

            {loading ? (
                <div className="card"><LoadingSkeleton rows={5} height={24} /></div>
            ) : (
                <>
                    {/* DAY VIEW */}
                    {viewMode === "day" ? (
                        <section className="card stack-md">
                            <h2 className="card-title">Schedule for {formatDate(selectedDate, timezone)}</h2>
                            {dayOccurrences.length === 0 ? (
                                <EmptyState
                                    icon={<CalendarDays size={20} />}
                                    title="No scheduled classes"
                                    description="There are no regular timetable classes scheduled for your section on this date."
                                />
                            ) : (
                                <div className="stack-sm">
                                    {dayOccurrences.map((occ) => (
                                        <div key={occ.occurrenceId} className="card-elevated row-between" style={{ flexWrap: "wrap", padding: "14px 16px" }}>
                                            <div>
                                                <div className="row-wrap" style={{ gap: "8px" }}>
                                                    <span className="badge badge-neutral">Period {occ.periodNumber}</span>
                                                    <strong>{occ.subjectName}</strong>
                                                    <StatusBadge status={occ.scheduleStatus} />
                                                </div>
                                                <p className="card-subtitle" style={{ margin: "4px 0 0" }}>
                                                    {formatTime(occ.startsAt, occ.timezone)} – {formatTime(occ.endsAt, occ.timezone)}
                                                    {occ.teacherName ? ` · ${occ.teacherName}` : ""}
                                                    {occ.room ? ` · Room ${occ.room}` : ""}
                                                </p>
                                            </div>
                                            <div className="row-wrap">
                                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => void openOccurrence(occ)}>
                                                    Details
                                                </button>
                                                {occ.lessonId ? (
                                                    <Link className="btn btn-primary btn-sm" to={`/student/lessons/${occ.lessonId}`}>Lesson</Link>
                                                ) : null}
                                                {occ.liveSessionId ? (
                                                    <Link className="btn btn-accent btn-sm" to="/student/live-classroom">Live Class</Link>
                                                ) : null}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    ) : null}

                    {/* WEEK VIEW (Desktop table + Mobile Agenda) */}
                    {viewMode === "week" ? (
                        <section className="stack-md">
                            <div className="student-desktop-schedule stack-md">
                                {weekDays.map((day) => (
                                    <article key={day.date} className="card stack-sm">
                                        <div className="row-between">
                                            <h3 className="card-title">{formatDate(day.date, timezone)}</h3>
                                            <span className="badge badge-neutral">{day.occurrences.length} classes</span>
                                        </div>
                                        {day.occurrences.length === 0 ? (
                                            <p className="card-subtitle">No scheduled classes.</p>
                                        ) : (
                                            <div className="table-wrap">
                                                <table className="data-table">
                                                    <thead>
                                                        <tr>
                                                            <th>Period</th>
                                                            <th>Time</th>
                                                            <th>Subject</th>
                                                            <th>Teacher</th>
                                                            <th>Room</th>
                                                            <th>Status</th>
                                                            <th>Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {day.occurrences.map((occ) => (
                                                            <tr key={occ.occurrenceId}>
                                                                <td>P{occ.periodNumber}</td>
                                                                <td>{formatTime(occ.startsAt, occ.timezone)}–{formatTime(occ.endsAt, occ.timezone)}</td>
                                                                <td><strong>{occ.subjectName}</strong></td>
                                                                <td>{occ.teacherName || "—"}</td>
                                                                <td>{occ.room || "—"}</td>
                                                                <td><StatusBadge status={occ.scheduleStatus} /></td>
                                                                <td>
                                                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => void openOccurrence(occ)}>
                                                                        Details
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </article>
                                ))}
                            </div>

                            {/* Responsive Mobile Agenda */}
                            <div className="student-mobile-agenda">
                                {weekDays.map((day) => (
                                    <article key={day.date} className="card stack-sm">
                                        <div className="row-between">
                                            <strong>{formatDate(day.date, timezone)}</strong>
                                            <span className="badge badge-neutral">{day.occurrences.length}</span>
                                        </div>
                                        {day.occurrences.length === 0 ? (
                                            <p className="card-subtitle">No classes</p>
                                        ) : (
                                            day.occurrences.map((occ) => (
                                                <button
                                                    key={occ.occurrenceId}
                                                    type="button"
                                                    className="card-elevated"
                                                    style={{ textAlign: "left", padding: "10px 12px" }}
                                                    onClick={() => void openOccurrence(occ)}
                                                >
                                                    <div className="row-between">
                                                        <strong>P{occ.periodNumber} · {occ.subjectName}</strong>
                                                        <StatusBadge status={occ.scheduleStatus} />
                                                    </div>
                                                    <span className="card-subtitle">
                                                        {formatTime(occ.startsAt, occ.timezone)}–{formatTime(occ.endsAt, occ.timezone)}
                                                        {occ.room ? ` · ${occ.room}` : ""}
                                                    </span>
                                                </button>
                                            ))
                                        )}
                                    </article>
                                ))}
                            </div>
                        </section>
                    ) : null}

                    {/* MONTH VIEW */}
                    {viewMode === "month" ? (
                        <section className="card stack-md">
                            <h2 className="card-title">Month Overview ({selectedMonth})</h2>
                            {monthDays.length === 0 ? (
                                <EmptyState title="No timetable entries this month" description="Check another month or active term." />
                            ) : (
                                <div className="kpi-grid">
                                    {monthDays.map((d) => (
                                        <button
                                            key={d.date}
                                            type="button"
                                            className="card-elevated stack-sm"
                                            style={{ textAlign: "left", padding: "12px" }}
                                            onClick={() => {
                                                setSelectedDate(d.date);
                                                setViewMode("day");
                                            }}
                                        >
                                            <strong>{formatDate(d.date, timezone)}</strong>
                                            <span className="card-subtitle">
                                                {d.classesCount} classes
                                                {d.cancelledCount > 0 ? ` · ${d.cancelledCount} cancelled` : ""}
                                                {d.eventsCount > 0 ? ` · ${d.eventsCount} events` : ""}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </section>
                    ) : null}

                    {/* School & Section Calendar Events */}
                    <section className="card stack-md" aria-labelledby="calendar-events-heading">
                        <h3 id="calendar-events-heading" className="card-title">School &amp; Section Events</h3>
                        {calendarEvents.length === 0 ? (
                            <EmptyState title="No upcoming calendar events" description="School holidays and section announcements on your calendar appear here." />
                        ) : (
                            <div className="grid-2">
                                {calendarEvents.map((ev) => (
                                    <button
                                        key={ev.eventId}
                                        type="button"
                                        className="card-elevated stack-sm"
                                        style={{ textAlign: "left", padding: "14px" }}
                                        onClick={() => void openEvent(ev)}
                                    >
                                        <div className="row-between">
                                            <strong>{ev.title}</strong>
                                            <StatusBadge status={ev.eventType} />
                                        </div>
                                        <span className="card-subtitle">
                                            {formatDate(ev.startDate, timezone)}
                                            {ev.endDate !== ev.startDate ? ` – ${formatDate(ev.endDate, timezone)}` : ""}
                                            {ev.blocksRegularClasses ? " · Regular classes suspended" : ""}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </section>
                </>
            )}

            {/* Occurrence Detail Modal */}
            <ModalDialog
                open={Boolean(selectedOccurrence)}
                title={selectedOccurrence ? `${selectedOccurrence.subjectName} — Period ${selectedOccurrence.periodNumber}` : ""}
                onClose={() => setSelectedOccurrence(null)}
            >
                {selectedOccurrence ? (
                    <div className="stack-md">
                        <div className="row-wrap">
                            <StatusBadge status={selectedOccurrence.scheduleStatus} />
                            <span className="badge badge-neutral">
                                {selectedOccurrence.className} · Section {selectedOccurrence.sectionName}
                            </span>
                        </div>
                        <div className="stack-sm" style={{ fontSize: "0.9rem" }}>
                            <div><strong>Date:</strong> {formatDate(selectedOccurrence.date, selectedOccurrence.timezone)}</div>
                            <div>
                                <strong>Time:</strong> {formatTime(selectedOccurrence.startsAt, selectedOccurrence.timezone)} –{" "}
                                {formatTime(selectedOccurrence.endsAt, selectedOccurrence.timezone)} ({selectedOccurrence.timezone})
                            </div>
                            <div><strong>Teacher:</strong> {selectedOccurrence.teacherName || "Not assigned"}</div>
                            <div><strong>Room:</strong> {selectedOccurrence.room || "—"}</div>
                            {selectedOccurrence.exception?.reason ? (
                                <div><strong>Schedule Note:</strong> {selectedOccurrence.exception.reason}</div>
                            ) : null}
                        </div>
                        <div className="row-wrap">
                            {selectedOccurrence.lessonId ? (
                                <Link className="btn btn-primary btn-sm" to={`/student/lessons/${selectedOccurrence.lessonId}`}>
                                    Open Linked Lesson
                                </Link>
                            ) : null}
                            {selectedOccurrence.liveSessionId ? (
                                <Link className="btn btn-accent btn-sm" to="/student/live-classroom">
                                    Open Live Classroom
                                </Link>
                            ) : null}
                        </div>
                    </div>
                ) : null}
            </ModalDialog>

            {/* Event Detail Modal */}
            <ModalDialog
                open={Boolean(selectedEvent)}
                title={selectedEvent?.title || "Calendar Event"}
                onClose={() => setSelectedEvent(null)}
            >
                {selectedEvent ? (
                    <div className="stack-md">
                        <div className="row-wrap">
                            <StatusBadge status={selectedEvent.eventType} />
                            <span className="badge badge-neutral">{selectedEvent.scope.replace(/_/g, " ")}</span>
                        </div>
                        <p style={{ margin: 0 }}>{selectedEvent.description || "No additional event notes."}</p>
                        <div className="card-subtitle">
                            {formatDate(selectedEvent.startDate, timezone)} – {formatDate(selectedEvent.endDate, timezone)}
                            {selectedEvent.blocksRegularClasses ? " · Regular classes are suspended on these dates." : ""}
                        </div>
                    </div>
                ) : null}
            </ModalDialog>
        </div>
    );
}
