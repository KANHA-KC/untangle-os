"use client";

import React, { useState } from "react";
import {
  Archive,
  Calendar,
  Check,
  ChevronDown,
  Compass,
  Inbox,
  Pin,
  Plus,
  SunMedium,
  Trash2,
} from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { CalmThreadSpoolIllustration } from "@/components/Illustrations";
import { LiquidGlass } from "@/components/LiquidGlass";
import { TimeBlock, TrackColor } from "@/types/untangle";

const COLOR_DOT: Record<TrackColor, string> = {
  terracotta: "bg-[var(--accent-terracotta)]",
  sage: "bg-[var(--accent-sage)]",
  ochre: "bg-[var(--accent-ochre)]",
  slate: "bg-[var(--accent-slate)]",
  lavender: "bg-[var(--accent-lavender)]",
  rose: "bg-[var(--accent-rose)]",
  teal: "bg-[var(--accent-teal)]",
};

const TIME_BLOCK_LABEL: Record<string, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
};

type ActivePopover = {
  lineIndex: number;
  kind: "today" | "track" | "calendar";
} | null;

export function DumpView() {
  const {
    state,
    addDumpNote,
    updateDumpNote,
    moveDumpNoteFolder,
    deleteDumpNote,
    triageLineToToday,
    triageLineToTrack,
    triageLineToParkingLot,
    triageLineToCalendar,
  } = useUntangle();

  const [folder, setFolder] = useState<"unsorted" | "pinned" | "archive">("unsorted");
  const [selectedNoteId, setSelectedNoteId] = useState<string>(
    state.dumpNotes[0]?.id ?? ""
  );
  const [triageFeedback, setTriageFeedback] = useState<string | null>(null);
  const [openPopover, setOpenPopover] = useState<ActivePopover>(null);
  const [calendarDay, setCalendarDay] = useState<number>(14);
  const [triagedMap, setTriagedMap] = useState<Record<string, string>>({});
  const [confirmDeleteNote, setConfirmDeleteNote] = useState(false);

  const filteredNotes = state.dumpNotes.filter((n) => n.folder === folder);
  const activeNote =
    filteredNotes.find((n) => n.id === selectedNoteId) || filteredNotes[0];

  const activeTracks = state.tracks.filter((t) => t.status === "active");

  const showToast = (msg: string, lineKey?: string, badge?: string) => {
    setTriageFeedback(msg);
    if (lineKey && badge) {
      setTriagedMap((prev) => ({ ...prev, [lineKey]: badge }));
    }
    setOpenPopover(null);
    setTimeout(() => setTriageFeedback(null), 2400);
  };

  const lines = activeNote
    ? activeNote.content
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
    : [];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 pb-[calc(env(safe-area-inset-bottom)+9rem)] sm:px-6 md:max-w-none md:pt-3 md:pr-3 md:pb-14 md:pl-0">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-medium text-2xl tracking-tight sm:text-3xl">
            Notes Dump
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)] text-pretty">
            Write it here now. Sort it later.<span className="hidden md:inline"> Press ⌘D to write a note from any tab.</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const id = addDumpNote("New note", "", "unsorted");
            setFolder("unsorted");
            setSelectedNoteId(id);
            setConfirmDeleteNote(false);
          }}
          className="btn-tactile inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-canvas)]"
        >
          <Plus className="size-3.5" />
          <span>Add note</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Sidebar: Folders & Notes */}
        <aside className="rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-5 lg:col-span-4 space-y-4">
          <div className="grid grid-cols-3 gap-1 rounded-full bg-[var(--bg-subtle)] p-1">
            {(
              [
                { id: "unsorted", label: "Inbox", icon: <Inbox className="size-3" /> },
                { id: "pinned", label: "Pinned", icon: <Pin className="size-3" /> },
                { id: "archive", label: "Archive", icon: <Archive className="size-3" /> },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setFolder(f.id);
                  setConfirmDeleteNote(false);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium ${folder === f.id
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs"
                  : "text-[var(--text-secondary)]"
                  }`}
              >
                {f.icon}
                <span>{f.label}</span>
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {filteredNotes.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[var(--border-hairline)] p-5 text-center">
                <CalmThreadSpoolIllustration className="h-12 w-16" />
                <p className="text-xs text-[var(--text-secondary)] text-pretty">
                  No notes here.<span className="hidden md:inline"> Press ⌘D at any time to write a note.</span>
                </p>
              </div>
            ) : (
              filteredNotes.map((note) => {
                const selected = activeNote?.id === note.id;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => {
                      setSelectedNoteId(note.id);
                      setConfirmDeleteNote(false);
                      setOpenPopover(null);
                    }}
                    className={`w-full rounded-2xl border p-3 text-left transition-colors ${selected
                      ? "border-[var(--text-primary)] bg-[var(--bg-canvas)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
                      }`}
                  >
                    <div className="truncate text-sm font-medium">{note.title}</div>
                    <div className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                      {note.content || "Empty note"}
                    </div>
                    <div className="mt-1.5 text-xs text-[var(--text-secondary)]">
                      {note.createdAt}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Canvas: Editor + One-Click Line Triage */}
        <section className="rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6 lg:col-span-8 space-y-6">
          {!activeNote ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
              <p className="text-sm text-[var(--text-secondary)]">
                Select a note, or select Add note to write a new note.
              </p>
            </div>
          ) : (
            <>
              {/* Editable Note Header + Folder & Delete Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
                <div className="min-w-0 flex-1">
                  <input
                    type="text"
                    value={activeNote.title}
                    onChange={(e) =>
                      updateDumpNote(activeNote.id, activeNote.content, e.target.value)
                    }
                    aria-label="Note title"
                    className="w-full bg-transparent text-base font-semibold focus:outline-none focus:underline"
                  />
                  <p className="text-xs text-[var(--text-secondary)]">{activeNote.createdAt}</p>
                </div>

                <div className="flex items-center gap-1.5">
                  {triageFeedback && (
                    <span className="rounded-full bg-[var(--accent-sage)]/15 px-3 py-1 text-xs font-medium text-[var(--accent-sage)]">
                      {triageFeedback}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      moveDumpNoteFolder(
                        activeNote.id,
                        activeNote.folder === "pinned" ? "unsorted" : "pinned"
                      )
                    }
                    title={activeNote.folder === "pinned" ? "Unpin note" : "Pin note"}
                    aria-label={activeNote.folder === "pinned" ? "Unpin note" : "Pin note"}
                    className={`btn-tactile rounded-full border border-[var(--border-hairline)] p-2 text-xs ${activeNote.folder === "pinned"
                      ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                      }`}
                  >
                    <Pin className="size-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      moveDumpNoteFolder(
                        activeNote.id,
                        activeNote.folder === "archive" ? "unsorted" : "archive"
                      )
                    }
                    title={activeNote.folder === "archive" ? "Move to Inbox" : "Archive note"}
                    aria-label={activeNote.folder === "archive" ? "Move to Inbox" : "Archive note"}
                    className="btn-tactile rounded-full border border-[var(--border-hairline)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <Archive className="size-3.5" />
                  </button>

                  {!confirmDeleteNote ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteNote(true)}
                      aria-label="Delete note"
                      className="btn-tactile rounded-full border border-[var(--border-hairline)] p-2 text-[var(--text-secondary)] hover:text-[var(--accent-terracotta)]"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  ) : (
                    <div className="flex items-center gap-1 rounded-full border border-[var(--accent-terracotta)]/40 bg-[var(--accent-terracotta)]/10 px-2.5 py-1">
                      <button
                        type="button"
                        onClick={() => {
                          deleteDumpNote(activeNote.id);
                          setConfirmDeleteNote(false);
                        }}
                        className="text-xs font-semibold text-[var(--accent-terracotta)]"
                      >
                        Delete
                      </button>
                      <span className="text-xs text-[var(--text-secondary)]">·</span>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteNote(false)}
                        className="text-xs text-[var(--text-secondary)]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <textarea
                rows={5}
                value={activeNote.content}
                onChange={(e) => updateDumpNote(activeNote.id, e.target.value)}
                placeholder="Type your note. Write 1 idea on each line. Then you can send each line to a different place."
                className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 text-sm leading-relaxed focus:border-[var(--text-primary)] focus:outline-none"
              />

              {/* One-Click Line Organization with Explicit Destination Pickers */}
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  Send each line to a place
                </div>
                {lines.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Type lines in the note above. Then send each line to the Today tab, a project in the Path tab, the Later list, or the Calendar tab.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {lines.map((line, idx) => {
                      const lineKey = `${activeNote.id}:${idx}:${line}`;
                      const sentBadge = triagedMap[lineKey];
                      const isTodayOpen =
                        openPopover?.lineIndex === idx && openPopover.kind === "today";
                      const isTrackOpen =
                        openPopover?.lineIndex === idx && openPopover.kind === "track";
                      const isCalOpen =
                        openPopover?.lineIndex === idx && openPopover.kind === "calendar";

                      return (
                        <div
                          key={idx}
                          className="relative flex flex-col justify-between gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 sm:flex-row sm:items-center"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                              {line}
                            </span>
                            {sentBadge && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent-sage)]/15 px-2 py-0.5 text-xs font-medium text-[var(--accent-sage)]">
                                <Check className="size-2.5" />
                                {sentBadge}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            {/* Today Picker */}
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenPopover(
                                    isTodayOpen ? null : { lineIndex: idx, kind: "today" }
                                  )
                                }
                                className="btn-tactile inline-flex items-center gap-1 rounded-full bg-[var(--text-primary)] px-2.5 py-1 text-xs font-medium text-[var(--bg-canvas)]"
                              >
                                <SunMedium className="size-3" />
                                <span>Today</span>
                                <ChevronDown className="size-2.5 opacity-80" />
                              </button>

                              {isTodayOpen && (
                                <div className="absolute right-0 bottom-full z-40 mb-1.5 w-40">
                                  <LiquidGlass variant="menu" className="animate-panel-in p-1.5">
                                    <div className="px-2 py-1 text-xs font-medium text-[var(--text-secondary)]">
                                      Add to Today as
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        triageLineToToday(line, { isAnchor: true, timeBlock: "morning" });
                                        showToast("Added as a top task for today", lineKey, "Top task");
                                      }}
                                      className="flex w-full items-center rounded-xl px-2.5 py-1.5 text-left text-xs font-medium text-[var(--accent-terracotta)] hover:bg-[var(--bg-subtle)]"
                                    >
                                      Top task
                                    </button>
                                    {(["morning", "afternoon", "evening"] as TimeBlock[]).map((b) => (
                                      <button
                                        key={b}
                                        type="button"
                                        onClick={() => {
                                          triageLineToToday(line, { isAnchor: false, timeBlock: b });
                                          showToast(`Added to Today: ${TIME_BLOCK_LABEL[b] ?? b}`, lineKey, `Today · ${TIME_BLOCK_LABEL[b] ?? b}`);
                                        }}
                                        className="flex w-full items-center rounded-xl px-2.5 py-1.5 text-left text-xs capitalize hover:bg-[var(--bg-subtle)]"
                                      >
                                        {TIME_BLOCK_LABEL[b] ?? b}
                                      </button>
                                    ))}
                                  </LiquidGlass>
                                </div>
                              )}
                            </div>

                            {/* Track Picker */}
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenPopover(
                                    isTrackOpen ? null : { lineIndex: idx, kind: "track" }
                                  )
                                }
                                className="btn-tactile inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs hover:bg-[var(--bg-subtle)]"
                              >
                                <Compass className="size-3" />
                                <span>Project</span>
                                <ChevronDown className="size-2.5 text-[var(--text-secondary)]" />
                              </button>

                              {isTrackOpen && (
                                <div className="absolute right-0 bottom-full z-40 mb-1.5 w-56">
                                  <LiquidGlass variant="menu" className="animate-panel-in p-1.5">
                                    <div className="px-2 py-1 text-xs font-medium text-[var(--text-secondary)]">
                                      Select a project
                                    </div>
                                    {activeTracks.length === 0 ? (
                                      <p className="px-2.5 py-2 text-xs text-[var(--text-secondary)]">
                                        No active projects. Add a project in the Path tab.
                                      </p>
                                    ) : (
                                      activeTracks.map((tr) => (
                                        <button
                                          key={tr.id}
                                          type="button"
                                          onClick={() => {
                                            triageLineToTrack(line, tr.id);
                                            showToast(`Added to ${tr.title}`, lineKey, tr.title);
                                          }}
                                          className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs hover:bg-[var(--bg-subtle)]"
                                        >
                                          <span
                                            className={`size-2 shrink-0 rounded-full ${COLOR_DOT[tr.color]}`}
                                          />
                                          <span className="truncate">{tr.title}</span>
                                        </button>
                                      ))
                                    )}
                                  </LiquidGlass>
                                </div>
                              )}
                            </div>

                            {/* Park for Later */}
                            <button
                              type="button"
                              onClick={() => {
                                triageLineToParkingLot(line);
                                showToast("Moved to the Later list", lineKey, "Later");
                              }}
                              className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs hover:bg-[var(--bg-subtle)]"
                            >
                              Later
                            </button>

                            {/* Calendar Date Picker */}
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenPopover(
                                    isCalOpen ? null : { lineIndex: idx, kind: "calendar" }
                                  )
                                }
                                className="btn-tactile inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs hover:bg-[var(--bg-subtle)]"
                              >
                                <Calendar className="size-3" />
                                <span>Calendar</span>
                                <ChevronDown className="size-2.5 text-[var(--text-secondary)]" />
                              </button>

                              {isCalOpen && (
                                <div className="absolute right-0 bottom-full z-40 mb-1.5 w-48">
                                  <LiquidGlass variant="menu" className="animate-panel-in p-2 space-y-2">
                                    <div className="text-xs font-medium text-[var(--text-secondary)]">
                                      Select a day in December
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <input
                                        type="number"
                                        aria-label="Day in December"
                                        min={1}
                                        max={31}
                                        value={calendarDay}
                                        onChange={(e) =>
                                          setCalendarDay(
                                            Math.min(31, Math.max(1, Number(e.target.value) || 1))
                                          )
                                        }
                                        className="w-16 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs tabular-nums"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => {
                                          triageLineToCalendar(line, calendarDay);
                                          showToast(
                                            `Added to the Calendar tab on Dec ${calendarDay}`,
                                            lineKey,
                                            `Dec ${calendarDay}`
                                          );
                                        }}
                                        className="btn-tactile flex-1 rounded-full bg-[var(--text-primary)] px-2.5 py-1 text-xs font-medium text-[var(--bg-canvas)]"
                                      >
                                        Add
                                      </button>
                                    </div>
                                  </LiquidGlass>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
