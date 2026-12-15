"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  MoreHorizontal,
  Pause,
  Pencil,
  Plus,
  RotateCcw,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { TRACK_COLORS, TrackColor } from "@/types/untangle";
import { LiquidGlass } from "@/components/LiquidGlass";
import { WeeklyResetIllustration } from "@/components/Illustrations";
import { CalmBarChart } from "@/components/CalmCharts";

gsap.registerPlugin(useGSAP);

const COLOR_DOT: Record<TrackColor, string> = {
  terracotta: "bg-[var(--accent-terracotta)]",
  sage: "bg-[var(--accent-sage)]",
  ochre: "bg-[var(--accent-ochre)]",
  slate: "bg-[var(--accent-slate)]",
  lavender: "bg-[var(--accent-lavender)]",
  rose: "bg-[var(--accent-rose)]",
  teal: "bg-[var(--accent-teal)]",
};

export function PathView() {
  const {
    state,
    promoteTrack,
    parkTrack,
    completeTrack,
    addTrack,
    updateTrack,
    deleteTrack,
    permanentlyDeleteTrack,
    addTrackStep,
    deleteTrackStep,
    toggleTrackStep,
    addWeeklyReset,
  } = useUntangle();

  const containerRef = useRef<HTMLDivElement>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [pathFilter, setPathFilter] = useState<"active" | "completed" | "deleted">("active");

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from(".path-card", {
        y: 14,
        opacity: 0,
        duration: 0.42,
        stagger: 0.06,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
    },
    { scope: containerRef }
  );

  const [newTitle, setNewTitle] = useState("");
  const [newMilestone, setNewMilestone] = useState("");
  const [newColor, setNewColor] = useState<TrackColor>("terracotta");
  const [laterDraft, setLaterDraft] = useState("");

  // Edit & Delete states
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editMilestone, setEditMilestone] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [openMenuTrackId, setOpenMenuTrackId] = useState<string | null>(null);
  const [stepDrafts, setStepDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!openMenuTrackId) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-track-menu]")) return;
      setOpenMenuTrackId(null);
      setConfirmDeleteId(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenuTrackId(null);
        setConfirmDeleteId(null);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenuTrackId]);

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [copiedWin, setCopiedWin] = useState(false);
  const [drainedNote, setDrainedNote] = useState("");
  const [winNote, setWinNote] = useState("");

  const activeTracks = state.tracks.filter((t) => t.status === "active");
  const parkedTracks = state.tracks.filter((t) => t.status === "parked");
  const completedTracks = state.tracks.filter((t) => t.status === "completed");
  const deletedTracks = state.tracks.filter((t) => t.status === "deleted");

  const handleCreateTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addTrack(newTitle, newMilestone, newColor);
    setNewTitle("");
    setNewMilestone("");
    setShowAddForm(false);
  };

  const startEditing = (id: string, title: string, milestone: string) => {
    setEditingTrackId(id);
    setEditTitle(title);
    setEditMilestone(milestone);
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!editTitle.trim()) return;
    updateTrack(id, editTitle, editMilestone);
    setEditingTrackId(null);
  };

  const handleAddStep = (e: React.FormEvent, trackId: string) => {
    e.preventDefault();
    const draft = stepDrafts[trackId] || "";
    if (!draft.trim()) return;
    addTrackStep(trackId, draft);
    setStepDrafts((prev) => ({ ...prev, [trackId]: "" }));
  };

  const handleSaveReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!drainedNote.trim() && !winNote.trim()) return;
    addWeeklyReset(drainedNote, winNote);
    setDrainedNote("");
    setWinNote("");
    setResetModalOpen(false);
  };

  return (
    <div ref={containerRef} className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 pb-[calc(env(safe-area-inset-bottom)+9rem)] sm:px-6 md:max-w-none md:pt-3 md:pr-3 md:pb-14 md:pl-0">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-medium text-2xl tracking-tight sm:text-3xl">
            Project paths
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)] text-pretty">
            Work on 2 to 4 projects at a time. Put all other projects in your Later list.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="tablist"
            aria-label="Show projects by status"
            className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1"
          >
            {(
              [
                { id: "active", label: "Active" },
                { id: "completed", label: "Completed" },
                { id: "deleted", label: "Deleted" },
              ] as const
            ).map((tab) => {
              const selected = pathFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setPathFilter(tab.id)}
                  className={`btn-tactile inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    selected
                      ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-canvas)]"
          >
            <Plus className="size-3.5" />
            <span>Add project</span>
          </button>
        </div>
      </div>

      {/* Soft Cap Warning */}
      {pathFilter === "active" && activeTracks.length >= 4 && (
        <div className="rounded-2xl border border-[var(--accent-ochre)]/50 bg-[var(--accent-ochre)]/10 px-4 py-3 text-xs text-[var(--text-primary)]">
          You have {activeTracks.length} active projects. Move 1 project to the Later list to keep your focus.
        </div>
      )}

      {/* New Track Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateTrack}
          className="animate-panel-in rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Project name (example: Fall Studio)"
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[var(--text-primary)] focus:outline-none"
            />
            <input
              type="text"
              value={newMilestone}
              onChange={(e) => setNewMilestone(e.target.value)}
              placeholder="Next event or date"
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[var(--text-primary)] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-secondary)]">Color:</span>
              {TRACK_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewColor(c)}
                  aria-label={`Select the color ${c}`}
                  className={`size-5 rounded-full ${COLOR_DOT[c]} ${newColor === c ? "ring-2 ring-[var(--text-primary)] ring-offset-2" : ""
                    }`}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-full px-3.5 py-1.5 text-xs text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!newTitle.trim()}
                onClick={() => {
                  if (!newTitle.trim()) return;
                  addTrack(newTitle, newMilestone, newColor, "parked");
                  setNewTitle("");
                  setNewMilestone("");
                  setShowAddForm(false);
                }}
                className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-45"
              >
                Add to Later list
              </button>
              <button
                type="submit"
                className="btn-tactile rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
              >
                Add project
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Completed Paths View */}
      {pathFilter === "completed" && (
        <section className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
          {completedTracks.length === 0 ? (
            <div className="col-span-full rounded-3xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
              <p className="text-sm text-[var(--text-secondary)]">
                No completed projects yet. When you finish a project, select Mark complete in its menu.
              </p>
            </div>
          ) : (
            completedTracks.map((track) => (
              <div
                key={track.id}
                className="path-card flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2">
                      <span className={`mt-[5px] size-2.5 shrink-0 rounded-full ${COLOR_DOT[track.color]}`} />
                      <h2 className="text-sm font-semibold leading-snug break-words">{track.title}</h2>
                    </div>
                    <span className="shrink-0 rounded-full bg-[var(--accent-sage)]/15 px-2.5 py-0.5 text-xs font-medium text-[var(--accent-sage)]">
                      Completed
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Next event: {track.milestone}
                  </p>
                  <div className="mt-4 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        className={`h-full rounded-full ${COLOR_DOT[track.color]}`}
                        style={{ width: "100%" }}
                      />
                    </div>
                    <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                      100%
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-4">
                  <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                    {track.steps.length} {track.steps.length === 1 ? "step" : "steps"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => promoteTrack(track.id)}
                      className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
                    >
                      <RotateCcw className="size-3" />
                      <span>Restore</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTrack(track.id)}
                      aria-label={`Delete ${track.title}`}
                      className="btn-tactile rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent-terracotta)]"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* Deleted Paths View */}
      {pathFilter === "deleted" && (
        <section className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
          {deletedTracks.length === 0 ? (
            <div className="col-span-full rounded-3xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
              <p className="text-sm text-[var(--text-secondary)]">
                No deleted projects. When you delete a project, it shows here. You can restore it.
              </p>
            </div>
          ) : (
            deletedTracks.map((track) => (
              <div
                key={track.id}
                className="path-card flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6 opacity-90"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2">
                      <span className={`mt-[5px] size-2.5 shrink-0 rounded-full ${COLOR_DOT[track.color]} opacity-60`} />
                      <h2 className="text-sm font-semibold leading-snug break-words">{track.title}</h2>
                    </div>
                    <span className="shrink-0 rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                      Deleted
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Next event: {track.milestone}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-4">
                  <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                    {track.steps.length} {track.steps.length === 1 ? "step" : "steps"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => promoteTrack(track.id)}
                      className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
                    >
                      <RotateCcw className="size-3" />
                      <span>Restore</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => permanentlyDeleteTrack(track.id)}
                      className="btn-tactile inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-[var(--accent-terracotta)] hover:bg-[var(--accent-terracotta)]/10"
                    >
                      <Trash2 className="size-3.5" />
                      <span>Delete forever</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* Track Progress Chart */}
      {pathFilter === "active" && activeTracks.length > 0 && (
        <div className="path-card rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Project progress</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Percent of steps done in each active project
              </p>
            </div>
            <span className="text-xs text-[var(--text-secondary)] tabular-nums">
              {activeTracks.length} active · {state.weeklyResets.length} weekly reviews saved
            </span>
          </div>
          <CalmBarChart
            data={activeTracks.map((t) => ({
              label: t.title,
              value: t.progress,
              max: 100,
              color: `var(--accent-${t.color})`,
              hint: `${t.title}: ${t.progress}%`,
            }))}
            height={72}
            compact
          />
        </div>
      )}

      {/* Active Tracks Grid */}
      {pathFilter === "active" && (
      <section className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
        {activeTracks.length === 0 ? (
          <div className="col-span-full rounded-3xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
            <p className="text-sm text-[var(--text-secondary)]">
              No active projects. Add 1 thing you want to finish this month, for example: Finish my CV.
            </p>
          </div>
        ) : (
          activeTracks.map((track) => {
            const isEditing = editingTrackId === track.id;
            const isConfirmingDelete = confirmDeleteId === track.id;
            const isMenuOpen = openMenuTrackId === track.id;

            return (
              <div
                key={track.id}
                className="path-card flex min-w-0 flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
              >
                <div className="min-w-0">
                  {isEditing ? (
                    <form onSubmit={(e) => handleSaveEdit(e, track.id)} className="space-y-2">
                      <input
                        autoFocus
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        aria-label="Project name"
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm font-semibold focus:border-[var(--text-primary)] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={editMilestone}
                        onChange={(e) => setEditMilestone(e.target.value)}
                        aria-label="Next event or date"
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs focus:border-[var(--text-primary)] focus:outline-none"
                      />
                      <div className="flex justify-end gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingTrackId(null)}
                          className="rounded-full px-3 py-1 text-xs text-[var(--text-secondary)]"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="btn-tactile rounded-full bg-[var(--text-primary)] px-3 py-1 text-xs font-medium text-[var(--bg-canvas)]"
                        >
                          Save
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-start gap-2">
                          <span className={`mt-[5px] size-2.5 shrink-0 rounded-full ${COLOR_DOT[track.color]}`} />
                          <h2 className="min-w-0 flex-1 text-sm font-semibold leading-snug [overflow-wrap:anywhere]">
                            {track.title}
                          </h2>
                        </div>

                        <div className="relative -mt-1 -mr-1 shrink-0" data-track-menu>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuTrackId(isMenuOpen ? null : track.id);
                              setConfirmDeleteId(null);
                            }}
                            title="Project actions"
                            aria-label={`Actions for ${track.title}`}
                            aria-expanded={isMenuOpen}
                            aria-haspopup="menu"
                            className="rounded-full p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                          >
                            <MoreHorizontal className="size-4" />
                          </button>

                          {isMenuOpen && (
                            <div
                              role="menu"
                              className="absolute right-0 top-full z-20 mt-1.5 w-48 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 shadow-lg backdrop-blur-md"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  completeTrack(track.id);
                                  setOpenMenuTrackId(null);
                                }}
                                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
                              >
                                <CheckCircle2 className="size-3.5 text-[var(--accent-sage)]" />
                                <span>Mark complete</span>
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  startEditing(track.id, track.title, track.milestone);
                                  setOpenMenuTrackId(null);
                                }}
                                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
                              >
                                <Pencil className="size-3.5 text-[var(--text-secondary)]" />
                                <span>Edit project</span>
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  parkTrack(track.id);
                                  setOpenMenuTrackId(null);
                                }}
                                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
                              >
                                <Pause className="size-3.5 text-[var(--text-secondary)]" />
                                <span>Move to Later list</span>
                              </button>
                              <div className="my-1 border-t border-[var(--border-hairline)]" />
                              {!isConfirmingDelete ? (
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => setConfirmDeleteId(track.id)}
                                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs text-[var(--accent-terracotta)] transition-colors hover:bg-[var(--accent-terracotta)]/10"
                                >
                                  <Trash2 className="size-3.5" />
                                  <span>Delete project</span>
                                </button>
                              ) : (
                                <div className="flex items-center justify-between gap-1 rounded-xl bg-[var(--accent-terracotta)]/10 px-2.5 py-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      deleteTrack(track.id);
                                      setConfirmDeleteId(null);
                                      setOpenMenuTrackId(null);
                                    }}
                                    className="text-xs font-semibold text-[var(--accent-terracotta)]"
                                  >
                                    Yes, delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <p className="mt-1.5 text-xs text-[var(--text-secondary)] [overflow-wrap:anywhere]">
                        Next event: {track.milestone}
                      </p>
                    </>
                  )}

                  {/* Progress Bar */}
                  <div className="mt-3 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        className={`h-full rounded-full transition-all ${COLOR_DOT[track.color]}`}
                        style={{ width: `${track.progress}%` }}
                      />
                    </div>
                    <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                      {track.progress}%
                    </span>
                  </div>

                  {/* Steps */}
                  <div className="mt-4 space-y-1">
                    {track.steps.length === 0 ? (
                      <p className="text-xs text-[var(--text-secondary)]">
                        No steps yet. Add a step below, or send a note from the Dump tab.
                      </p>
                    ) : (
                      track.steps.map((step) => (
                        <div
                          key={step.id}
                          className="group flex items-center justify-between gap-1 rounded-xl px-2 py-1.5 hover:bg-[var(--bg-subtle)]"
                        >
                          <button
                            type="button"
                            onClick={() => toggleTrackStep(track.id, step.id)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs"
                          >
                            <span
                              className={`flex size-3.5 shrink-0 items-center justify-center rounded border ${step.done
                                ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-[var(--on-sage)]"
                                : "border-[var(--border-hairline)]"
                                }`}
                            >
                              {step.done && <Check className="size-2.5" />}
                            </span>
                            <span
                              className={`truncate ${step.done ? "line-through text-[var(--text-secondary)]" : ""
                                }`}
                            >
                              {step.title}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteTrackStep(track.id, step.id)}
                            aria-label={`Remove step ${step.title}`}
                            className="shrink-0 rounded p-0.5 text-[var(--text-secondary)] opacity-60 hover:text-[var(--accent-terracotta)] hover:opacity-100"
                          >
                            <X className="size-3" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Inline Add Step */}
                <form onSubmit={(e) => handleAddStep(e, track.id)} className="mt-3 flex gap-1.5 pt-2 border-t border-[var(--border-hairline)]">
                  <input
                    type="text"
                    value={stepDrafts[track.id] || ""}
                    onChange={(e) =>
                      setStepDrafts((prev) => ({ ...prev, [track.id]: e.target.value }))
                    }
                    placeholder="Type a step"
                    className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1 text-xs focus:border-[var(--text-primary)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label={`Add step to ${track.title}`}
                    className="btn-tactile flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--border-hairline)]"
                  >
                    <Plus className="size-3.5" />
                  </button>
                </form>
              </div>
            );
          })
        )}
      </section>
      )}

      {/* Bottom Split: Parking Lot + Weekly Reset */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: "Not Now" Parking Lot */}
        <div className="rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Later list</h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)] text-pretty">
                Projects that you do not work on this week. They stay here until you move them back.
              </p>
            </div>
            <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-xs text-[var(--text-secondary)] tabular-nums">
              {parkedTracks.length} saved for later
            </span>
          </div>

          <div className="mt-4 space-y-2">
            {parkedTracks.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[var(--border-hairline)] p-4 text-xs text-[var(--text-secondary)]">
                No projects in the Later list.
              </p>
            ) : (
              parkedTracks.map((pt) => (
                <div
                  key={pt.id}
                  className="row-interactive flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{pt.title}</div>
                    <div className="text-xs text-[var(--text-secondary)]">{pt.milestone}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => promoteTrack(pt.id)}
                      className="btn-tactile inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
                    >
                      <span>Make active</span>
                      <ArrowUpRight className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTrack(pt.id)}
                      aria-label={`Delete ${pt.title}`}
                      className="btn-tactile rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent-terracotta)]"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!laterDraft.trim()) return;
              addTrack(laterDraft, "", "slate", "parked");
              setLaterDraft("");
            }}
            className="mt-4 flex gap-2 border-t border-[var(--border-hairline)] pt-4"
          >
            <input
              type="text"
              value={laterDraft}
              onChange={(e) => setLaterDraft(e.target.value)}
              placeholder="Save a project directly to Later list..."
              className="min-w-0 flex-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--text-primary)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!laterDraft.trim()}
              className="btn-tactile inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-45"
            >
              <Plus className="size-3.5" />
              <span>Add to Later</span>
            </button>
          </form>
        </div>

        {/* Right: Weekly Reset Card */}
        <div className="path-card flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-5">
          <div>
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-sm font-semibold">Weekly review (5 minutes)</h2>
              <WeeklyResetIllustration className="h-9 w-14 shrink-0" />
            </div>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)] text-pretty">
              Do this on Sunday. Write what made you tired and what helped you most. Then remove old items.
            </p>

            {state.weeklyResets[0] && (
              <div className="mt-4 rounded-2xl bg-[var(--bg-canvas)] p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[var(--text-secondary)]">
                    Last review · {state.weeklyResets[0].weekLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const reset = state.weeklyResets[0];
                      const activeCount = state.tracks.filter((t) => t.status === "active").length;
                      const shareText = `Untangle · ${reset.weekLabel}\nBest thing I did: ${reset.winNote}\nI work on ${activeCount} projects at a time.\n${window.location.origin}`;
                      navigator.clipboard.writeText(shareText);
                      setCopiedWin(true);
                      setTimeout(() => setCopiedWin(false), 2000);
                    }}
                    className="btn-tactile inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    aria-label="Copy the best thing you did this week to share it"
                  >
                    <Share2 className="size-3" />
                    {copiedWin ? "Copied" : "Copy to share"}
                  </button>
                </div>
                <p className="text-pretty">
                  <span className="font-medium">Best thing you did:</span> {state.weeklyResets[0].winNote}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            className="btn-tactile mt-5 w-full rounded-full bg-[var(--text-primary)] py-2.5 text-xs font-medium text-[var(--bg-canvas)]"
          >
            Start weekly review
          </button>
        </div>
      </section>

      {/* Weekly Reset Modal */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/18 p-4">
          <LiquidGlass variant="panel" className="animate-panel-in w-full max-w-lg p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display tracking-tight font-medium text-2xl">Weekly review</h2>
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                aria-label="Close weekly review"
                className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReset} className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  1. What made you tired this week?
                </label>
                <textarea
                  rows={2}
                  value={drainedNote}
                  onChange={(e) => setDrainedNote(e.target.value)}
                  placeholder="Type what made you tired"
                  className="mt-1.5 w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-sm focus:border-[var(--text-primary)] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  2. What helped you most this week?
                </label>
                <textarea
                  rows={2}
                  value={winNote}
                  onChange={(e) => setWinNote(e.target.value)}
                  placeholder="Type 1 thing you did. Small steps count too."
                  className="mt-1.5 w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-sm focus:border-[var(--text-primary)] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResetModalOpen(false)}
                  className="rounded-full px-4 py-2 text-xs text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-tactile rounded-full bg-[var(--text-primary)] px-5 py-2 text-xs font-medium text-[var(--bg-canvas)]"
                >
                  Save review
                </button>
              </div>
            </form>
          </LiquidGlass>
        </div>
      )}
    </div>
  );
}
