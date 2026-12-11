"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarSync,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Plus,
  RefreshCw,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { TrackColor } from "@/types/untangle";
import { CustomSelect } from "@/components/CustomSelect";
import { LiquidGlass } from "@/components/LiquidGlass";
import { CalmBarChart } from "@/components/CalmCharts";
import { parseIcsEvents } from "@/lib/icsParser";

type CalendarViewMode = "month" | "week" | "day";

const WEEKDAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const WEEKDAYS_FULL = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

const TRACK_LABELS: Record<TrackColor, string> = {
  terracotta: "Priority",
  sage: "Growth",
  ochre: "Focus",
  slate: "Life",
};

const TRACK_DOTS: Record<TrackColor, string> = {
  terracotta: "bg-[var(--accent-terracotta)]",
  sage: "bg-[var(--accent-sage)]",
  ochre: "bg-[var(--accent-ochre)]",
  slate: "bg-[var(--accent-slate)]",
};

const PILL_STYLES: Record<TrackColor, string> = {
  terracotta:
    "bg-[var(--accent-terracotta)]/12 text-[var(--accent-terracotta)] border-[var(--accent-terracotta)]/25",
  sage: "bg-[var(--accent-sage)]/12 text-[var(--accent-sage)] border-[var(--accent-sage)]/25",
  ochre: "bg-[var(--accent-ochre)]/16 text-[var(--text-primary)] border-[var(--accent-ochre)]/30",
  slate: "bg-[var(--accent-slate)]/12 text-[var(--accent-slate)] border-[var(--accent-slate)]/25",
};

/** 0 → "12 AM", 13 → "1 PM" */
function formatHourLabel(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12} ${hour < 12 ? "AM" : "PM"}`;
}

/**
 * Finds the task's clock time in minutes after midnight.
 * Reads the saved timestamp first, then a time typed in the title ("4pm dentist").
 * Returns null when the task has no clock time.
 */
function getTaskMinutes(task: { timestamp?: string; title: string }): number | null {
  for (const text of [task.timestamp, task.title]) {
    if (!text) continue;
    const m = text.match(/\b(\d{1,2})(?::(\d{2}))?\s?(am|pm)\b/i);
    if (!m) continue;
    const hour = Number(m[1]);
    const minutes = Number(m[2] ?? "0");
    if (hour < 1 || hour > 12 || minutes > 59) continue;
    return ((hour % 12) + (m[3].toLowerCase() === "pm" ? 12 : 0)) * 60 + minutes;
  }
  return null;
}

const FEED_URL_STORAGE_KEY = "untangle_calendar_feed_url";

function getWeekdayIndex(dayOfMonth: number): number {
  // Dec 1, 2026 is Tuesday (index 1 when Mon = 0)
  return dayOfMonth % 7;
}

export function CalendarView() {
  const { state, addCalendarEvent, deleteCalendarEvent, toggleTaskStatus } = useUntangle();
  const [viewMode, setViewMode] = useState<CalendarViewMode>("month");
  const [colorFilter, setColorFilter] = useState<"all" | TrackColor>("all");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isSyncOpen, setIsSyncOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [inlineTitle, setInlineTitle] = useState("");
  const [inlineColor, setInlineColor] = useState<TrackColor>("terracotta");
  const todayDate = (() => {
    const now = new Date();
    return now.getFullYear() === 2026 && now.getMonth() === 11 ? now.getDate() : 9;
  })();
  const [day, setDay] = useState(todayDate);
  const [color, setColor] = useState<TrackColor>("terracotta");

  const filteredEvents = useMemo(() => {
    if (colorFilter === "all") return state.calendarEvents;
    return state.calendarEvents.filter((e) => e.color === colorFilter);
  }, [state.calendarEvents, colorFilter]);

  const weeklyDensityData = useMemo(() => {
    const ranges = [
      { label: "Week 1", min: 1, max: 6 },
      { label: "Week 2", min: 7, max: 13 },
      { label: "Week 3", min: 14, max: 20 },
      { label: "Week 4", min: 21, max: 27 },
      { label: "Week 5", min: 28, max: 31 },
    ];
    return ranges.map((r) => ({
      label: r.label,
      value: filteredEvents.filter((e) => e.dayOfMonth >= r.min && e.dayOfMonth <= r.max).length,
      // Neutral color: the 4 accent colors mean event types (Priority, Growth, Focus, Life)
      color: "var(--text-secondary)",
    }));
  }, [filteredEvents]);

  const selectedWeekdayIdx = getWeekdayIndex(day);
  const weekStartDay = day - selectedWeekdayIdx;
  const weekDays = Array.from({ length: 7 }, (_, idx) => weekStartDay + idx);

  const getTasksForDay = (d: number) => {
    if (d < 7 || d > 13) return [];
    const weekday = getWeekdayIndex(d);
    return state.tasks.filter((t) => t.dayIndex === weekday);
  };

  const stepDate = (direction: -1 | 1) => {
    const delta = viewMode === "week" ? 7 * direction : direction;
    setDay((prev) => Math.min(31, Math.max(1, prev + delta)));
  };

  const handleInlineAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlineTitle.trim()) return;
    addCalendarEvent(inlineTitle.trim(), day, inlineColor);
    setInlineTitle("");
  };

  // Calendar Sync state
  const [feedUrl, setFeedUrl] = useState(() =>
    typeof window !== "undefined" ? localStorage.getItem(FEED_URL_STORAGE_KEY) || "" : ""
  );
  const [syncColor, setSyncColor] = useState<TrackColor>("slate");
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [syncStatus, setSyncStatus] = useState("");
  const [showFeedHelp, setShowFeedHelp] = useState(false);

  // December 2026 starts on Tuesday (offset 1 from Monday)
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const highlights = state.calendarEvents.filter((e) => e.isHighlight);

  useEffect(() => {
    if (!isAddOpen && !isSyncOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsAddOpen(false);
        setIsSyncOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isAddOpen, isSyncOpen]);

  const importParsedEvents = (events: { title: string; dayOfMonth: number }[]) => {
    const existingKeys = new Set(
      state.calendarEvents.map((ev) => `${ev.dayOfMonth}::${ev.title.toLowerCase().trim()}`)
    );
    let addedCount = 0;
    for (const ev of events) {
      const key = `${ev.dayOfMonth}::${ev.title.toLowerCase().trim()}`;
      if (!existingKeys.has(key)) {
        addCalendarEvent(ev.title, ev.dayOfMonth, syncColor);
        existingKeys.add(key);
        addedCount++;
      }
    }
    return addedCount;
  };

  const handleSyncFromUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncError("");
    setSyncStatus("");
    setIsSyncing(true);
    try {
      const res = await fetch("/api/calendar/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: feedUrl.trim(), year: 2026, month: 12 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSyncError(data.error || "Could not get events from this link. Check the link and try again.");
      } else {
        localStorage.setItem(FEED_URL_STORAGE_KEY, feedUrl.trim());
        const added = importParsedEvents(data.events || []);
        setSyncStatus(
          added > 0
            ? `Added ${added} new event${added === 1 ? "" : "s"} from December 2026.`
            : `Connected. Found ${data.totalFound || 0} events in December 2026. All of them are already in your calendar.`
        );
      }
    } catch {
      setSyncError("Could not connect to the calendar link. Check your internet connection and try again.");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleIcsFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSyncError("");
    setSyncStatus("");
    try {
      const text = await file.text();
      if (!text.includes("BEGIN:VCALENDAR")) {
        setSyncError("This is not a calendar file. Select a file that ends in .ics.");
        return;
      }
      const events = parseIcsEvents(text, 2026, 12);
      const added = importParsedEvents(events);
      setSyncStatus(
        added > 0
          ? `Added ${added} new event${added === 1 ? "" : "s"} from ${file.name}.`
          : `Found ${events.length} event${events.length === 1 ? "" : "s"} for December 2026 in ${file.name}. All of them are already in your calendar.`
      );
    } catch {
      setSyncError("Could not read this .ics file. Try a different file.");
    } finally {
      e.target.value = "";
    }
  };

  const handleExportIcs = () => {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Untangle//Calendar Export//EN",
      ...state.calendarEvents.flatMap((ev) => {
        const dd = String(ev.dayOfMonth).padStart(2, "0");
        return [
          "BEGIN:VEVENT",
          `UID:${ev.id}@untangleos.app`,
          `DTSTART;VALUE=DATE:202612${dd}`,
          `SUMMARY:${ev.title.replace(/,/g, "\\,").replace(/;/g, "\\;")}`,
          "END:VEVENT",
        ];
      }),
      "END:VCALENDAR",
    ];
    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "untangle-december-2026.ics";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addCalendarEvent(title.trim(), day, color);
    setTitle("");
    setIsAddOpen(false);
  };

  const selectedDayEvents = filteredEvents.filter((e) => e.dayOfMonth === day);
  const selectedDayTasks = getTasksForDay(day);
  const timedTasks = selectedDayTasks
    .map((t) => ({ ...t, minutes: getTaskMinutes(t) }))
    .filter((t): t is typeof t & { minutes: number } => t.minutes !== null)
    .sort((a, b) => a.minutes - b.minutes);
  const untimedTasks = selectedDayTasks.filter((t) => getTaskMinutes(t) === null);

  const [nowMinutes, setNowMinutes] = useState(() => {
    const d = new Date();
    return { hour: d.getHours(), label: d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) };
  });
  useEffect(() => {
    const id = setInterval(() => {
      const d = new Date();
      setNowMinutes({ hour: d.getHours(), label: d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) });
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  // Scroll the timeline to the current hour (today) or to 8 AM (other days)
  const timelineRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = timelineRef.current;
    if (!box) return;
    const targetHour = day === todayDate ? Math.max(0, nowMinutes.hour - 1) : 8;
    const row = box.querySelector<HTMLElement>(`[data-hour="${targetHour}"]`);
    if (row) box.scrollTop = row.offsetTop;
    // Only on day change, not every minute
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, todayDate]);

  const renderTaskRow = (task: (typeof selectedDayTasks)[number], minutes?: number) => (
    <button
      key={task.id}
      type="button"
      onClick={() => toggleTaskStatus(task.id)}
      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-[var(--bg-subtle)]/50"
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <span
          className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${
            task.status === "done"
              ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white"
              : "border-[var(--border-hairline)]"
          }`}
        >
          {task.status === "done" && <Check className="size-2.5" />}
        </span>
        {minutes !== undefined && (
          <span className="shrink-0 text-[11px] text-[var(--text-secondary)] tabular-nums">
            {formatHourLabel(Math.floor(minutes / 60)).replace(" ", `:${String(minutes % 60).padStart(2, "0")} `)}
          </span>
        )}
        <span
          className={`truncate font-medium ${
            task.status === "done" ? "text-[var(--text-secondary)] line-through" : "text-[var(--text-primary)]"
          }`}
        >
          {task.title}
        </span>
      </span>
      {task.isAnchor && (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent-ochre)]/20 px-2 py-0.5 text-[10px] font-medium text-[var(--text-primary)]">
          <Sparkles className="size-2.5" />
          Top task
        </span>
      )}
    </button>
  );
  const weekRangeLabel = (() => {
    const validDays = weekDays.filter((d) => d >= 1 && d <= 31);
    const first = validDays[0] ?? 1;
    const last = validDays[validDays.length - 1] ?? 31;
    return `Dec ${first} – ${last}, 2026`;
  })();

  // Important events + events per week. In day view they sit in the right column (stacked).
  const renderMonthInsights = (stacked: boolean) => (
    <>
    <section className={`rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 ${stacked ? "" : "lg:col-span-8"}`}>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Important events this month</h2>
        <span className="text-xs text-[var(--text-secondary)] tabular-nums">
          {highlights.length} {highlights.length === 1 ? "event" : "events"}
        </span>
      </div>
      {highlights.length === 0 ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/50 px-4 py-4 text-xs text-[var(--text-secondary)]">
          <span>No important events in December yet.</span>
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="btn-tactile inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Plus className="size-3" />
            <span>Add an event</span>
          </button>
        </div>
      ) : (
        <div className={`mt-3 grid grid-cols-1 gap-2.5 ${stacked ? "" : "sm:grid-cols-3"}`}>
          {highlights.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => setDay(h.dayOfMonth)}
              className={`card-interactive flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-xs ${PILL_STYLES[h.color]}`}
            >
              <span className="flex min-w-0 items-center gap-2 pr-2">
                <span className={`size-2 shrink-0 rounded-full ${TRACK_DOTS[h.color]}`} />
                <span className="truncate font-medium">{h.title}</span>
              </span>
              <span className="shrink-0 opacity-80 tabular-nums">Dec {h.dayOfMonth}</span>
            </button>
          ))}
        </div>
      )}
    </section>

    <section className={`rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 ${stacked ? "" : "lg:col-span-4"}`}>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Events per week</h2>
        <span className="text-xs text-[var(--text-secondary)] tabular-nums">
          {filteredEvents.length} {filteredEvents.length === 1 ? "event" : "events"}
        </span>
      </div>
      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
        Number of events in each week of December
      </p>
      <div className="mt-4">
        <CalmBarChart data={weeklyDensityData} height={92} />
      </div>
    </section>
    </>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 pb-28 sm:px-6 md:pb-14">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display font-medium text-2xl tracking-tight sm:text-3xl">
              December 2026
            </h1>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            See your events and tasks for each day of December.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSyncError("");
              setSyncStatus("");
              setIsSyncOpen(true);
            }}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <RefreshCw className="size-3.5 text-[var(--accent-slate)]" />
            <span>Import calendar</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-canvas)]"
          >
            <Plus className="size-3.5" />
            <span>Add event</span>
          </button>
        </div>
      </div>

      {/* Modern Toolbar: Date Nav + View Switcher + Color Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5">
            <button
              type="button"
              onClick={() => stepDate(-1)}
              disabled={day <= 1}
              aria-label={viewMode === "week" ? "Go to previous week" : "Go to previous day"}
              className="btn-tactile flex size-7 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-35"
            >
              <ChevronLeft className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDay(todayDate)}
              className="btn-tactile rounded-full px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => stepDate(1)}
              disabled={day >= 31}
              aria-label={viewMode === "week" ? "Go to next week" : "Go to next day"}
              className="btn-tactile flex size-7 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-35"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
          <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
            {viewMode === "day"
              ? `${WEEKDAYS_FULL[selectedWeekdayIdx]}, Dec ${day}`
              : viewMode === "week"
                ? weekRangeLabel
                : `Selected: Dec ${day}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Track Color Filter */}
          <div className="hidden items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 sm:inline-flex">
            <button
              type="button"
              onClick={() => setColorFilter("all")}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                colorFilter === "all"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              All colors
            </button>
            {(["terracotta", "sage", "ochre", "slate"] as TrackColor[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColorFilter(c)}
                title={TRACK_LABELS[c]}
                aria-label={`Show only ${TRACK_LABELS[c]} events`}
                className={`flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium transition-colors ${
                  colorFilter === c
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span className={`size-2 rounded-full ${TRACK_DOTS[c]}`} />
              </button>
            ))}
          </div>

          {/* Day / Week / Month Segmented Switcher */}
          <div
            role="tablist"
            aria-label="Calendar view"
            className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5"
          >
            {(["day", "week", "month"] as CalendarViewMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={viewMode === mode}
                onClick={() => setViewMode(mode)}
                className={`rounded-full px-3.5 py-1 text-xs font-medium capitalize transition-all ${
                  viewMode === mode
                    ? "bg-[var(--text-primary)] text-[var(--bg-canvas)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sync Google / Work Calendar Modal */}
      {isSyncOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/15 backdrop-blur-xs p-4"
          onClick={() => setIsSyncOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Import events from another calendar"
        >
          <LiquidGlass
            variant="panel"
            className="animate-panel-in w-full max-w-lg overflow-visible p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                  <CalendarSync className="size-4 text-[var(--accent-slate)]" />
                </span>
                <div>
                  <h2 className="font-display font-medium text-xl tracking-tight">
                    Import events from another calendar
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Get your December 2026 events from Google Calendar, Outlook or Apple iCloud.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSyncOpen(false)}
                aria-label="Close"
                className="btn-tactile flex size-8 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSyncFromUrl} className="mt-5 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="ics-feed-url"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    1. Paste the link to your calendar (.ics)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowFeedHelp((v) => !v)}
                    className="text-[11px] font-medium text-[var(--accent-slate)] hover:underline"
                  >
                    {showFeedHelp ? "Hide steps" : "Where do I find this link?"}
                  </button>
                </div>

                {showFeedHelp && (
                  <div className="mt-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-[11px] leading-relaxed text-[var(--text-secondary)] space-y-1.5">
                    <p>
                      <span className="font-semibold text-[var(--text-primary)]">Google Calendar:</span>{" "}
                      Settings → Select calendar → Integrate calendar → copy{" "}
                      <em>Secret address in iCal format</em>.
                    </p>
                    <p>
                      <span className="font-semibold text-[var(--text-primary)]">Outlook / Work (M365):</span>{" "}
                      Settings → Calendar → Shared calendars → Publish a calendar → copy the{" "}
                      <em>ICS</em> link.
                    </p>
                  </div>
                )}

                <input
                  id="ics-feed-url"
                  type="url"
                  value={feedUrl}
                  onChange={(e) => setFeedUrl(e.target.value)}
                  placeholder="https://calendar.google.com/calendar/ical/.../basic.ics"
                  className="mt-1.5 h-10 w-full rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--text-primary)] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Color for imported events
                  </label>
                  <div className="mt-1.5">
                    <CustomSelect
                      value={syncColor}
                      onChange={setSyncColor}
                      ariaLabel="Color for imported events"
                      size="md"
                      className="w-full"
                      options={[
                        { value: "slate", label: "Blue (Life)", dotClass: "bg-[var(--accent-slate)]" },
                        { value: "terracotta", label: "Orange (Priority)", dotClass: "bg-[var(--accent-terracotta)]" },
                        { value: "sage", label: "Green (Growth)", dotClass: "bg-[var(--accent-sage)]" },
                        { value: "ochre", label: "Yellow (Focus)", dotClass: "bg-[var(--accent-ochre)]" },
                      ]}
                    />
                  </div>
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={isSyncing || !feedUrl.trim()}
                    className="btn-tactile inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 text-xs font-medium text-[var(--bg-canvas)] disabled:border disabled:border-[var(--border-hairline)] disabled:bg-[var(--bg-subtle)] disabled:text-[var(--text-secondary)]"
                  >
                    <RefreshCw className={`size-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                    <span>{isSyncing ? "Importing..." : "Import from link"}</span>
                  </button>
                </div>
              </div>
            </form>

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-[var(--border-hairline)]" />
              <span className="text-[11px] text-[var(--text-secondary)]">or use a file</span>
              <div className="h-px flex-1 bg-[var(--border-hairline)]" />
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label className="btn-tactile flex cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]">
                <Upload className="size-3.5 text-[var(--accent-terracotta)]" />
                <span>Import .ics file</span>
                <input
                  type="file"
                  accept=".ics,text/calendar"
                  onChange={handleIcsFileUpload}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={handleExportIcs}
                className="btn-tactile flex items-center justify-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <Download className="size-3.5 text-[var(--accent-sage)]" />
                <span>Download your events (.ics)</span>
              </button>
            </div>

            {syncError && (
              <p className="mt-3 text-xs font-medium text-[var(--accent-terracotta)]">
                {syncError}
              </p>
            )}
            {syncStatus && (
              <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[var(--accent-sage)]">
                <CheckCircle2 className="size-3.5 shrink-0" />
                <span>{syncStatus}</span>
              </p>
            )}
          </LiquidGlass>
        </div>
      )}

      {/* Add Event Popup Modal */}
      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/15 backdrop-blur-xs p-4"
          onClick={() => setIsAddOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Add calendar event"
        >
          <LiquidGlass
            variant="panel"
            className="animate-panel-in w-full max-w-md overflow-visible p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-medium text-xl tracking-tight">
                  Add event
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Add an event to a day in December 2026.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                aria-label="Close"
                className="btn-tactile flex size-8 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Event name
                </label>
                <input
                  type="text"
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="For example: Dentist appointment"
                  className="mt-1.5 h-10 w-full rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--text-primary)] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Day (Dec 2026)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={day}
                    onChange={(e) => setDay(Math.min(31, Math.max(1, Number(e.target.value) || 1)))}
                    aria-label="Day of month"
                    className="mt-1.5 h-10 w-full rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm tabular-nums focus:border-[var(--text-primary)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Color
                  </label>
                  <div className="mt-1.5">
                    <CustomSelect
                      value={color}
                      onChange={setColor}
                      ariaLabel="Event color"
                      size="md"
                      className="w-full"
                      options={[
                        { value: "terracotta", label: "Orange (Priority)", dotClass: "bg-[var(--accent-terracotta)]" },
                        { value: "slate", label: "Blue (Life)", dotClass: "bg-[var(--accent-slate)]" },
                        { value: "sage", label: "Green (Growth)", dotClass: "bg-[var(--accent-sage)]" },
                        { value: "ochre", label: "Yellow (Focus)", dotClass: "bg-[var(--accent-ochre)]" },
                      ]}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="btn-tactile rounded-full px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!title.trim()}
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-canvas)] disabled:border disabled:border-[var(--border-hairline)] disabled:bg-[var(--bg-subtle)] disabled:text-[var(--text-secondary)]"
                >
                  <Plus className="size-3.5" />
                  <span>Add event</span>
                </button>
              </div>
            </form>
          </LiquidGlass>
        </div>
      )}

      {/* Main Calendar Canvas */}
      {viewMode === "month" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 7-Column Monthly Grid */}
          <div className="overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:col-span-8">
            <div className="grid grid-cols-7 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 text-center text-[11px] font-medium text-[var(--text-secondary)]">
              {WEEKDAYS_SHORT.map((d) => (
                <div key={d} className="py-2.5">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {/* Dec 1, 2026 is Tuesday -> 1 leading spacer */}
              <div className="min-h-[96px] border-r border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/40" />

              {days.map((d) => {
                const dayEvents = filteredEvents.filter((e) => e.dayOfMonth === d);
                const dayTasks = getTasksForDay(d);
                const isToday = d === todayDate;
                const isSelected = d === day;
                const visibleEvents = dayEvents.slice(0, 2);
                const overflowCount = dayEvents.length - visibleEvents.length;

                return (
                  <div
                    key={d}
                    onClick={() => setDay(d)}
                    className={`group relative min-h-[96px] cursor-pointer border-r border-b border-[var(--border-hairline)] p-2 transition-colors last:border-r-0 hover:bg-[var(--bg-subtle)]/40 ${
                      isSelected ? "bg-[var(--bg-subtle)]/55 ring-1 ring-inset ring-[var(--text-primary)]/20" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums transition-colors ${
                          isToday
                            ? "bg-[var(--text-primary)] font-semibold text-[var(--bg-canvas)]"
                            : isSelected
                              ? "bg-[var(--text-primary)]/10 font-semibold text-[var(--text-primary)]"
                              : "text-[var(--text-secondary)]"
                        }`}
                      >
                        {d}
                      </span>

                      <div className="flex items-center gap-1">
                        {dayTasks.length > 0 && (
                          <span
                            title={`${dayTasks.length} task${dayTasks.length === 1 ? "" : "s"} on this day`}
                            className="size-1.5 rounded-full bg-[var(--accent-sage)]/70"
                          />
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDay(d);
                            setIsAddOpen(true);
                          }}
                          aria-label={`Add event on Dec ${d}`}
                          className="flex size-5 items-center justify-center rounded-full text-[var(--text-secondary)] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                        >
                          <Plus className="size-3" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-1.5 space-y-1">
                      {visibleEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className={`group/ev flex items-center justify-between gap-1 rounded-lg border px-1.5 py-0.5 text-[11px] font-medium ${PILL_STYLES[ev.color]}`}
                          title={ev.title}
                        >
                          <span className="flex items-center gap-1 truncate">
                            <span className={`size-1.5 shrink-0 rounded-full ${TRACK_DOTS[ev.color]}`} />
                            <span className="truncate">{ev.title}</span>
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteCalendarEvent(ev.id);
                            }}
                            aria-label={`Delete ${ev.title}`}
                            className="shrink-0 opacity-0 transition-opacity group-hover/ev:opacity-80 hover:opacity-100"
                          >
                            <X className="size-2.5" />
                          </button>
                        </div>
                      ))}
                      {overflowCount > 0 && (
                        <div className="px-1 text-[10px] font-medium text-[var(--text-secondary)]">
                          +{overflowCount} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Day Agenda Panel */}
          <aside className="flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-4">
            <div>
              <div className="flex items-start justify-between gap-2 border-b border-[var(--border-hairline)] pb-4">
                <div>
                  <p className="text-[11px] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
                    Selected Day
                  </p>
                  <h2 className="mt-0.5 font-display font-medium text-xl tracking-tight">
                    {WEEKDAYS_FULL[selectedWeekdayIdx]}, Dec {day}
                  </h2>
                </div>
                {day === todayDate && (
                  <span className="rounded-full bg-[var(--text-primary)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--bg-canvas)]">
                    Today
                  </span>
                )}
              </div>

              {/* Milestones for Selected Day */}
              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Events ({selectedDayEvents.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setViewMode("day")}
                    className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Open day view →
                  </button>
                </div>

                {selectedDayEvents.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 px-3.5 py-4 text-center text-xs text-[var(--text-secondary)]">
                    No events on Dec {day}. Add an event below.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedDayEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs ${PILL_STYLES[ev.color]}`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className={`size-2 shrink-0 rounded-full ${TRACK_DOTS[ev.color]}`} />
                          <div className="min-w-0">
                            <p className="truncate font-medium">{ev.title}</p>
                            <p className="text-[10px] opacity-75">{TRACK_LABELS[ev.color]}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteCalendarEvent(ev.id)}
                          aria-label={`Delete ${ev.title}`}
                          className="shrink-0 rounded-full p-1 opacity-60 hover:bg-[var(--bg-surface)]/60 hover:opacity-100"
                        >
                          <X className="size-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Linked Daily Tasks (if within active week Dec 7-13) */}
              {selectedDayTasks.length > 0 && (
                <div className="mt-5 space-y-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Tasks ({selectedDayTasks.length})
                  </span>
                  <div className="space-y-1.5">
                    {selectedDayTasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => toggleTaskStatus(task.id)}
                        className="flex w-full items-center justify-between gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-left text-xs transition-colors hover:bg-[var(--bg-subtle)]/60"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${
                              task.status === "done"
                                ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white"
                                : "border-[var(--border-hairline)]"
                            }`}
                          >
                            {task.status === "done" && <Check className="size-2.5" />}
                          </span>
                          <span
                            className={`truncate ${
                              task.status === "done"
                                ? "text-[var(--text-secondary)] line-through"
                                : "text-[var(--text-primary)]"
                            }`}
                          >
                            {task.title}
                          </span>
                        </span>
                        <span className="shrink-0 rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)] capitalize">
                          {task.timeBlock}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Inline Quick-Add Form */}
            <form onSubmit={handleInlineAdd} className="mt-5 border-t border-[var(--border-hairline)] pt-4">
              <label className="block text-[11px] font-medium text-[var(--text-secondary)]">
                Add an event to Dec {day}
              </label>
              <div className="mt-2 flex items-center gap-1.5">
                <input
                  type="text"
                  value={inlineTitle}
                  onChange={(e) => setInlineTitle(e.target.value)}
                  placeholder="Event name"
                  className="h-9 min-w-0 flex-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--text-primary)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!inlineTitle.trim()}
                  aria-label="Add event"
                  className="btn-tactile flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--text-primary)] text-[var(--bg-canvas)] disabled:opacity-35"
                >
                  <Plus className="size-3.5" />
                </button>
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                {(["terracotta", "sage", "ochre", "slate"] as TrackColor[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setInlineColor(c)}
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                      inlineColor === c
                        ? "border-[var(--text-primary)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                        : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/60"
                    }`}
                  >
                    <span className={`size-1.5 rounded-full ${TRACK_DOTS[c]}`} />
                    <span>{TRACK_LABELS[c]}</span>
                  </button>
                ))}
              </div>
            </form>
          </aside>
        </div>
      )}

      {viewMode === "week" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {weekDays.map((d, idx) => {
            const inMonth = d >= 1 && d <= 31;
            const isToday = inMonth && d === todayDate;
            const isSelected = inMonth && d === day;
            const dayEvents = inMonth ? filteredEvents.filter((e) => e.dayOfMonth === d) : [];
            const dayTasks = inMonth ? getTasksForDay(d) : [];

            return (
              <div
                key={`${d}-${idx}`}
                onClick={() => inMonth && setDay(d)}
                className={`flex min-h-[280px] flex-col justify-between rounded-3xl border p-3 transition-colors ${
                  !inMonth
                    ? "border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/40 opacity-50"
                    : isSelected
                      ? "cursor-pointer border-[var(--text-primary)]/35 bg-[var(--bg-surface)]"
                      : "cursor-pointer border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]/30"
                }`}
              >
                <div>
                  {/* Day Column Header */}
                  <div
                    className={`flex items-center justify-between rounded-2xl px-3 py-2 ${
                      isToday
                        ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                        : "bg-[var(--bg-subtle)]/60 text-[var(--text-primary)]"
                    }`}
                  >
                    <div className="flex flex-col">
                      <span
                        className={`text-[10px] font-semibold tracking-wider uppercase ${
                          isToday ? "opacity-80" : "text-[var(--text-secondary)]"
                        }`}
                      >
                        {WEEKDAYS_SHORT[idx]}
                      </span>
                      <span className="text-sm font-semibold tabular-nums">
                        {inMonth ? `Dec ${d}` : "—"}
                      </span>
                    </div>
                    {isToday && (
                      <span className="rounded-full bg-[var(--bg-canvas)]/15 px-2 py-0.5 text-[10px] font-medium">
                        Today
                      </span>
                    )}
                  </div>

                  {/* Milestones & Tasks */}
                  {inMonth && (
                    <div className="mt-3 space-y-2">
                      {dayEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className={`group rounded-2xl border p-2.5 text-xs ${PILL_STYLES[ev.color]}`}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span className="font-medium leading-snug">{ev.title}</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteCalendarEvent(ev.id);
                              }}
                              aria-label={`Delete ${ev.title}`}
                              className="shrink-0 opacity-0 transition-opacity group-hover:opacity-80 hover:opacity-100"
                            >
                              <X className="size-3" />
                            </button>
                          </div>
                          <div className="mt-1.5 flex items-center gap-1 text-[10px] opacity-80">
                            <span className={`size-1.5 rounded-full ${TRACK_DOTS[ev.color]}`} />
                            <span>{TRACK_LABELS[ev.color]}</span>
                          </div>
                        </div>
                      ))}

                      {dayTasks.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleTaskStatus(task.id);
                          }}
                          className="flex w-full flex-col gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5 text-left text-xs transition-colors hover:bg-[var(--bg-subtle)]/50"
                        >
                          <span className="flex items-start gap-1.5">
                            <span
                              className={`mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-full border ${
                                task.status === "done"
                                  ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white"
                                  : "border-[var(--border-hairline)]"
                              }`}
                            >
                              {task.status === "done" && <Check className="size-2" />}
                            </span>
                            <span
                              className={`leading-snug ${
                                task.status === "done"
                                  ? "text-[var(--text-secondary)] line-through"
                                  : "text-[var(--text-primary)]"
                              }`}
                            >
                              {task.title}
                            </span>
                          </span>
                          <span className="pl-5 text-[10px] text-[var(--text-secondary)] capitalize">
                            {task.timeBlock}
                          </span>
                        </button>
                      ))}

                      {dayEvents.length === 0 && dayTasks.length === 0 && (
                        <p className="py-6 text-center text-[11px] text-[var(--text-secondary)]/60">
                          No events
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {inMonth && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDay(d);
                      setIsAddOpen(true);
                    }}
                    className="btn-tactile mt-3 flex w-full items-center justify-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  >
                    <Plus className="size-3" />
                    <span>Add event</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {viewMode === "day" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Day Timeline */}
          <div className="space-y-4 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
              <div>
                <p className="text-[11px] font-medium tracking-wider text-[var(--text-secondary)] uppercase">
                  Schedule for this day
                </p>
                <h2 className="mt-0.5 font-display font-medium text-2xl tracking-tight">
                  {WEEKDAYS_FULL[selectedWeekdayIdx]}, December {day}
                </h2>
              </div>
              {day === todayDate && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-terracotta)]/12 px-3 py-1 text-xs font-medium text-[var(--accent-terracotta)]">
                  <Clock className="size-3.5" />
                  <span>Today</span>
                </span>
              )}
            </div>

            {/* All-Day Milestones */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                Events
              </h3>
              {selectedDayEvents.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/50 px-4 py-3 text-xs text-[var(--text-secondary)]">
                  No events on Dec {day}.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {selectedDayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs ${PILL_STYLES[ev.color]}`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className={`size-2.5 shrink-0 rounded-full ${TRACK_DOTS[ev.color]}`} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{ev.title}</p>
                          <p className="text-[10px] opacity-80">{TRACK_LABELS[ev.color]}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteCalendarEvent(ev.id)}
                        aria-label={`Delete ${ev.title}`}
                        className="shrink-0 rounded-full p-1 opacity-60 hover:bg-[var(--bg-surface)]/70 hover:opacity-100"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Hour-by-hour timeline: 12 AM to 11:59 PM */}
            <div className="space-y-3 pt-2">
              {untimedTasks.length > 0 && (
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 p-4">
                  <p className="mb-2 text-xs font-semibold text-[var(--text-primary)]">No set time</p>
                  <div className="space-y-2">{untimedTasks.map((task) => renderTaskRow(task))}</div>
                </div>
              )}

              <div
                ref={timelineRef}
                className="max-h-[520px] overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60"
              >
                {Array.from({ length: 24 }, (_, hour) => {
                  const hourTasks = timedTasks.filter((t) => Math.floor(t.minutes / 60) === hour);
                  const isNowHour = day === todayDate && hour === nowMinutes.hour;
                  return (
                    <div
                      key={hour}
                      data-hour={hour}
                      className="relative flex min-h-12 gap-3 border-b border-[var(--border-hairline)]/70 px-4 py-2 last:border-b-0"
                    >
                      <span className="w-14 shrink-0 pt-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
                        {formatHourLabel(hour)}
                      </span>
                      <div className="min-w-0 flex-1 space-y-2">
                        {isNowHour && (
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-[var(--accent-terracotta)] px-2 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                              Now · {nowMinutes.label}
                            </span>
                            <div className="h-px flex-1 border-t border-dashed border-[var(--accent-terracotta)]/60" />
                          </div>
                        )}
                        {hourTasks.map((task) => renderTaskRow(task, task.minutes))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Day Quick-Add Sidebar */}
          <aside className="space-y-4 lg:col-span-4">
            <form
              onSubmit={handleInlineAdd}
              className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
            >
              <h3 className="text-sm font-semibold">Add an event to Dec {day}</h3>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Type a name and select a color.
              </p>
              <input
                type="text"
                value={inlineTitle}
                onChange={(e) => setInlineTitle(e.target.value)}
                placeholder="For example: Team meeting"
                className="mt-3 h-10 w-full rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--text-primary)] focus:outline-none"
              />
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(["terracotta", "sage", "ochre", "slate"] as TrackColor[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setInlineColor(c)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      inlineColor === c
                        ? "border-[var(--text-primary)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                        : "border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/50"
                    }`}
                  >
                    <span className={`size-2 rounded-full ${TRACK_DOTS[c]}`} />
                    <span>{TRACK_LABELS[c]}</span>
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={!inlineTitle.trim()}
                className="btn-tactile mt-4 flex w-full items-center justify-center gap-1.5 rounded-full bg-[var(--text-primary)] py-2 text-xs font-medium text-[var(--bg-canvas)] disabled:opacity-35"
              >
                <Plus className="size-3.5" />
                <span>Add event</span>
              </button>
            </form>
            {renderMonthInsights(true)}
          </aside>
        </div>
      )}

      {/* Bottom row: in day view these cards are in the right column */}
      {viewMode !== "day" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">{renderMonthInsights(false)}</div>
      )}
    </div>
  );
}
