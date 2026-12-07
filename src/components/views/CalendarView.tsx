"use client";

import React, { useEffect, useState } from "react";
import { CalendarSync, CheckCircle2, Download, Plus, RefreshCw, Sparkles, Upload, X } from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { TrackColor } from "@/types/untangle";
import { CustomSelect } from "@/components/CustomSelect";
import { LiquidGlass } from "@/components/LiquidGlass";
import { parseIcsEvents } from "@/lib/icsParser";

const PILL_STYLES: Record<TrackColor, string> = {
  terracotta: "bg-[var(--accent-terracotta)]/15 text-[var(--accent-terracotta)]",
  sage: "bg-[var(--accent-sage)]/15 text-[var(--accent-sage)]",
  ochre: "bg-[var(--accent-ochre)]/20 text-[var(--text-primary)]",
  slate: "bg-[var(--accent-slate)]/15 text-[var(--accent-slate)]",
};

const FEED_URL_STORAGE_KEY = "untangle_calendar_feed_url";

export function CalendarView() {
  const { state, addCalendarEvent, deleteCalendarEvent } = useUntangle();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isSyncOpen, setIsSyncOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [day, setDay] = useState(12);
  const [color, setColor] = useState<TrackColor>("terracotta");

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
        setSyncError(data.error || "Could not sync calendar feed.");
      } else {
        localStorage.setItem(FEED_URL_STORAGE_KEY, feedUrl.trim());
        const added = importParsedEvents(data.events || []);
        setSyncStatus(
          added > 0
            ? `Synced ${added} new December 2026 event${added === 1 ? "" : "s"}.`
            : `Feed connected (${data.totalFound || 0} Dec 2026 events found, all already up to date).`
        );
      }
    } catch {
      setSyncError("Network error while reaching calendar feed.");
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
        setSyncError("Selected file does not appear to be a valid .ics calendar export.");
        return;
      }
      const events = parseIcsEvents(text, 2026, 12);
      const added = importParsedEvents(events);
      setSyncStatus(
        added > 0
          ? `Imported ${added} new December 2026 event${added === 1 ? "" : "s"} from ${file.name}.`
          : `Parsed ${events.length} Dec 2026 event${events.length === 1 ? "" : "s"} from ${file.name} (already on your calendar).`
      );
    } catch {
      setSyncError("Could not read that .ics file.");
    } finally {
      e.target.value = "";
    }
  };

  const handleExportIcs = () => {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Untangle OS//Calendar Export//EN",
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

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 pb-28 sm:px-6 md:pb-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-normal tracking-tight sm:text-3xl">
            December 2026
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            A calm monthly view—only milestones and commitments that matter.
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
            <span>Sync Calendar</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-canvas)]"
          >
            <Plus className="size-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Sync Google / Work Calendar Modal */}
      {isSyncOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/15 backdrop-blur-xs p-4"
          onClick={() => setIsSyncOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Sync Google or work calendar"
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
                  <h2 className="font-serif text-xl font-normal tracking-tight">
                    Sync Google or Work Calendar
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Pull December 2026 events from Google Calendar, Outlook, or Apple iCloud.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSyncOpen(false)}
                aria-label="Close sync modal"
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
                    1. Live iCal (.ics) Feed URL
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowFeedHelp((v) => !v)}
                    className="text-[11px] font-medium text-[var(--accent-slate)] hover:underline"
                  >
                    {showFeedHelp ? "Hide steps" : "Where do I find this?"}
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
                    Synced event color
                  </label>
                  <div className="mt-1.5">
                    <CustomSelect
                      value={syncColor}
                      onChange={setSyncColor}
                      ariaLabel="Synced event color"
                      size="md"
                      className="w-full"
                      options={[
                        { value: "slate", label: "Slate (Work / School)", dotClass: "bg-[var(--accent-slate)]" },
                        { value: "terracotta", label: "Terracotta", dotClass: "bg-[var(--accent-terracotta)]" },
                        { value: "sage", label: "Sage", dotClass: "bg-[var(--accent-sage)]" },
                        { value: "ochre", label: "Ochre", dotClass: "bg-[var(--accent-ochre)]" },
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
                    <span>{isSyncing ? "Syncing..." : "Sync from URL"}</span>
                  </button>
                </div>
              </div>
            </form>

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-[var(--border-hairline)]" />
              <span className="text-[11px] text-[var(--text-secondary)]">or import / export file</span>
              <div className="h-px flex-1 bg-[var(--border-hairline)]" />
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label className="btn-tactile flex cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]">
                <Upload className="size-3.5 text-[var(--accent-terracotta)]" />
                <span>Upload .ics file</span>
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
                <span>Export Untangle .ics</span>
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
                <h2 className="font-serif text-xl font-normal tracking-tight">
                  Add milestone
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Place a commitment on December 2026.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                aria-label="Close modal"
                className="btn-tactile flex size-8 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Event title
                </label>
                <input
                  type="text"
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Studio Midterm Critique"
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
                    Track color
                  </label>
                  <div className="mt-1.5">
                    <CustomSelect
                      value={color}
                      onChange={setColor}
                      ariaLabel="Event color"
                      size="md"
                      className="w-full"
                      options={[
                        { value: "terracotta", label: "Terracotta", dotClass: "bg-[var(--accent-terracotta)]" },
                        { value: "slate", label: "Slate", dotClass: "bg-[var(--accent-slate)]" },
                        { value: "sage", label: "Sage", dotClass: "bg-[var(--accent-sage)]" },
                        { value: "ochre", label: "Ochre", dotClass: "bg-[var(--accent-ochre)]" },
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

      {/* 7-Column Monthly Grid */}
      <div className="overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="grid grid-cols-7 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 text-center text-[11px] font-medium text-[var(--text-secondary)]">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <div key={d} className="py-2.5">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {/* Dec 1, 2026 is Tuesday -> 1 leading spacer */}
          <div className="min-h-[84px] border-r border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/40" />

          {days.map((d) => {
            const dayEvents = state.calendarEvents.filter((e) => e.dayOfMonth === d);
            const isToday = d === 7;
            return (
              <div
                key={d}
                onClick={() => setDay(d)}
                className={`min-h-[84px] cursor-pointer border-r border-b border-[var(--border-hairline)] p-2 last:border-r-0 transition-colors hover:bg-[var(--bg-subtle)]/40 ${day === d ? "bg-[var(--bg-subtle)]/30" : ""
                  }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums ${isToday
                      ? "bg-[var(--text-primary)] font-semibold text-[var(--bg-canvas)]"
                      : "text-[var(--text-secondary)]"
                      }`}
                  >
                    {d}
                  </span>
                </div>
                <div className="mt-1.5 space-y-1">
                  {dayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className={`group flex items-center justify-between gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${PILL_STYLES[ev.color]}`}
                      title={ev.title}
                    >
                      <span className="truncate">{ev.title}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteCalendarEvent(ev.id);
                        }}
                        aria-label={`Delete ${ev.title}`}
                        className="shrink-0 opacity-60 hover:opacity-100"
                      >
                        <X className="size-2.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* This Month's Highlights */}
      <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-[var(--accent-terracotta)]" />
          <h2 className="text-sm font-semibold">This Month’s Highlights</h2>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {highlights.map((h) => (
            <div
              key={h.id}
              className="card-interactive flex items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-xs"
            >
              <span className="font-medium truncate pr-2">{h.title}</span>
              <span className="shrink-0 text-[var(--text-secondary)] tabular-nums">
                Dec {h.dayOfMonth}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
