"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Check, Pencil, Plus, Share2, Trash2, X } from "lucide-react";
import { openShareCard } from "@/components/ShareCardModal";
import { useUntangle } from "@/context/UntangleContext";
import { TRACK_COLORS, TrackColor } from "@/types/untangle";
import { RitualGardenIllustration } from "@/components/Illustrations";
import { CalmBarChart, CalmTrendLine } from "@/components/CalmCharts";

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

const WEEK_DAYS = ["M", "T", "W", "T", "F", "S", "S"];
const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const FEELING_LABEL: Record<"light" | "steady" | "stretched", string> = {
  light: "Easy",
  steady: "Normal",
  stretched: "Hard",
};

export function RhythmView() {
  const {
    state,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleHabitDay,
    toggleHabitToday,
    saveRhythmReflection,
    deleteRhythmReflection,
  } = useUntangle();

  const containerRef = useRef<HTMLDivElement>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCue, setEditCue] = useState("");
  const [editColor, setEditColor] = useState<TrackColor>("sage");
  const [editLowEnergy, setEditLowEnergy] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCue, setNewCue] = useState("");
  const [newColor, setNewColor] = useState<TrackColor>("terracotta");
  const [newLowEnergy, setNewLowEnergy] = useState(false);
  const [reflectionNote, setReflectionNote] = useState("");
  const [reflectionFeeling, setReflectionFeeling] = useState<"light" | "steady" | "stretched">(
    state.rhythmReflection?.feeling ?? "steady"
  );
  const [reflectionSaved, setReflectionSaved] = useState(false);

  const selectedDayIndex = state.settings.selectedDayIndex;
  const habits = state.habits;
  const doneTodayCount = habits.filter((h) => h.weeklyLog[selectedDayIndex]).length;
  const totalCount = habits.length;
  const todayRatio = totalCount > 0 ? doneTodayCount / totalCount : 0;
  const todayPct = Math.round(todayRatio * 100);

  const weeklyDoneTotal = habits.reduce(
    (sum, h) => sum + h.weeklyLog.filter(Boolean).length,
    0
  );
  const weeklyPossibleTotal = totalCount * 7;
  const lifetimeDaysTotal = habits.reduce(
    (sum, h) => sum + (h.totalDays ?? h.weeklyLog.filter(Boolean).length),
    0
  );

  const { contextSafe } = useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from(".rhythm-card", {
        y: 10,
        opacity: 0,
        duration: 0.28,
        stagger: 0.04,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });
    },
    { scope: containerRef }
  );

  const triggerTickFeedback = contextSafe((habitId: string, willBeDone: boolean) => {
    if (!willBeDone || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const card = document.querySelector(`[data-ritual-id="${habitId}"]`);
    if (!card) return;

    const plusOne = card.querySelector(".ritual-plus-one");
    if (plusOne) {
      gsap.fromTo(
        plusOne,
        { y: 4, opacity: 0 },
        {
          y: -14,
          opacity: 1,
          duration: 0.2,
          ease: "power2.out",
          onComplete: () => {
            gsap.to(plusOne, { opacity: 0, duration: 0.25, ease: "power2.out" });
          },
        }
      );
    }

    const gardenBloom = document.querySelector(".rg-bloom");
    if (gardenBloom) {
      gsap.fromTo(
        gardenBloom,
        { scale: 0.9, opacity: 0.7 },
        { scale: 1, opacity: 1, duration: 0.2, ease: "power2.out", transformOrigin: "50% 50%" }
      );
    }
  });

  const handleTickToday = (habitId: string, currentlyDone: boolean) => {
    toggleHabitToday(habitId);
    triggerTickFeedback(habitId, !currentlyDone);
  };

  const handleTickDay = (habitId: string, dayIdx: number, currentlyDone: boolean) => {
    toggleHabitDay(habitId, dayIdx);
    triggerTickFeedback(habitId, !currentlyDone);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addHabit(newTitle, {
      cue: newCue,
      color: newColor,
      showInLowEnergy: newLowEnergy,
    });
    setNewTitle("");
    setNewCue("");
    setNewLowEnergy(false);
    setShowAddForm(false);
  };

  return (
    <div
      ref={containerRef}
      className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 pb-[calc(env(safe-area-inset-bottom)+9rem)] sm:px-6 md:max-w-none md:pt-3 md:pr-3 md:pb-14 md:pl-0"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display tracking-tight font-medium text-2xl text-balance sm:text-3xl">
            Daily rituals
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)] text-pretty">
            Mark a ritual when you do it. A missed day does not reset your count.
          </p>
        </div>

        {/* With no habits, the empty state below holds the only Add button */}
        {habits.length > 0 && (
          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-canvas)]"
          >
            <Plus className="size-3.5" />
            <span>Add ritual</span>
          </button>
        )}
      </div>

      {/* Add New Ritual Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="animate-panel-in space-y-3 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Ritual name (example: Gym)"
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[var(--text-primary)] focus:outline-none"
            />
            <input
              type="text"
              value={newCue}
              onChange={(e) => setNewCue(e.target.value)}
              placeholder="When or how long (example: 45 minutes)"
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[var(--text-primary)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--text-secondary)]">Color:</span>
                {TRACK_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewColor(c)}
                    aria-label={`Select the color ${c}`}
                    className={`size-5 rounded-full ${COLOR_DOT[c]} ${
                      newColor === c ? "ring-2 ring-[var(--text-primary)] ring-offset-2" : ""
                    }`}
                  />
                ))}
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={newLowEnergy}
                  onChange={(e) => setNewLowEnergy(e.target.checked)}
                  className="size-3.5 accent-[var(--accent-sage)]"
                />
                <span>Show this ritual on Low energy days</span>
              </label>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-full px-3.5 py-1.5 text-xs text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-tactile rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
              >
                Add ritual
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Hero Summary Card (hidden until there is a habit: "0 of 0" says nothing) */}
      {habits.length > 0 && (
      <div className="rhythm-card rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1 space-y-2.5">
            <h2 className="font-display tracking-tight font-medium text-xl text-balance sm:text-2xl tabular-nums">
              {doneTodayCount} of {totalCount} {totalCount === 1 ? "ritual" : "rituals"} done today
            </h2>
            <p className="text-xs text-[var(--text-secondary)] text-pretty tabular-nums">
              {lifetimeDaysTotal} days done in total · {weeklyDoneTotal} of {weeklyPossibleTotal} this week
              <button
                type="button"
                onClick={() => openShareCard("habits")}
                className="btn-tactile ml-2 inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] px-2.5 py-0.5 align-middle text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <Share2 className="size-3" />
                Share
              </button>
            </p>

            <div className="flex items-center gap-3 pt-1">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="h-full origin-left rounded-full bg-[var(--accent-sage)] transition-transform duration-200 ease-out"
                  style={{ transform: `scaleX(${todayRatio})` }}
                />
              </div>
              <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                {todayPct}%
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-center sm:pr-2">
            <RitualGardenIllustration ratio={todayRatio} className="h-24 w-36" />
          </div>
        </div>
      </div>
      )}

      {/* Weekly Ritual Trendline & Daily Check-ins */}
      {habits.length > 0 && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rhythm-card rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold">Rituals done in the last 7 days</h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Percent of rituals done each day
                </p>
              </div>
              <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent-sage)] tabular-nums">
                {weeklyPossibleTotal > 0
                  ? Math.round((weeklyDoneTotal / weeklyPossibleTotal) * 100)
                  : 0}
                % average
              </span>
            </div>
            <CalmTrendLine
              data={DAY_NAMES.map((name, idx) => {
                const count = habits.filter((h) => h.weeklyLog[idx]).length;
                const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
                return {
                  label: name,
                  value: pct,
                  detail: `${count}/${totalCount} (${pct}%)`,
                };
              })}
              maxValue={100}
              unit="%"
              color="var(--accent-sage)"
              height={88}
            />
          </div>

          <div className="rhythm-card rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold">Rituals done each day</h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Number of rituals done each day
                </p>
              </div>
              <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                {weeklyDoneTotal} in total
              </span>
            </div>
            <CalmBarChart
              data={DAY_NAMES.map((name, idx) => {
                const count = habits.filter((h) => h.weeklyLog[idx]).length;
                return {
                  label: name,
                  value: count,
                  max: Math.max(totalCount, 1),
                  color:
                    idx === selectedDayIndex
                      ? "var(--accent-terracotta)"
                      : "var(--accent-sage)",
                  hint: `${name}: ${count} of ${totalCount}`,
                };
              })}
              height={88}
            />
          </div>
        </section>
      )}

      {/* Daily Rituals Grid */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {habits.length === 0 ? (
          <div className="col-span-full rounded-3xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
            <p className="text-sm text-[var(--text-secondary)] text-pretty">
              No rituals yet. Start with 1 small ritual, for example: drink a glass of water after you wake up.
            </p>
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="btn-tactile mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-canvas)]"
            >
              <Plus className="size-3.5" />
              <span>Add ritual</span>
            </button>
          </div>
        ) : (
          habits.map((habit) => {
            const color = habit.color ?? "sage";
            const doneToday = Boolean(habit.weeklyLog[selectedDayIndex]);
            const weekCount = habit.weeklyLog.filter(Boolean).length;
            const totalDays = habit.totalDays ?? weekCount;
            const isConfirmingDelete = confirmDeleteId === habit.id;

            return (
              <div
                key={habit.id}
                data-ritual-id={habit.id}
                className="rhythm-card relative flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6"
              >
                <span
                  aria-hidden="true"
                  className="ritual-plus-one pointer-events-none absolute right-6 bottom-12 text-xs font-semibold text-[var(--accent-sage)] opacity-0 tabular-nums"
                >
                  +1 day
                </span>

                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`size-2.5 shrink-0 rounded-full ${COLOR_DOT[color]}`} />
                        <h3 className="truncate text-sm font-semibold">{habit.title}</h3>
                      </div>
                      {habit.cue && (
                        <p className="mt-1 truncate pl-4.5 text-xs text-[var(--text-secondary)]">
                          {habit.cue}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <span className="mr-0.5 text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                        {totalDays} days in total
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (editingId === habit.id) {
                            setEditingId(null);
                          } else {
                            setEditingId(habit.id);
                            setEditTitle(habit.title);
                            setEditCue(habit.cue ?? "");
                            setEditColor(color);
                            setEditLowEnergy(Boolean(habit.showInLowEnergy));
                            setConfirmDeleteId(null);
                          }
                        }}
                        aria-label={`Edit ${habit.title}`}
                        className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      {!isConfirmingDelete ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(habit.id)}
                          aria-label={`Delete ${habit.title}`}
                          className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent-terracotta)]"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      ) : (
                        <div className="flex items-center gap-1 rounded-full bg-[var(--accent-terracotta)]/15 px-2 py-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              deleteHabit(habit.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-xs font-semibold text-[var(--accent-terracotta)]"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            aria-label="Do not delete"
                            className="text-[var(--text-secondary)]"
                          >
                            <X className="size-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Inline Edit Form */}
                  {editingId === habit.id && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!editTitle.trim()) return;
                        updateHabit(habit.id, {
                          title: editTitle,
                          cue: editCue,
                          color: editColor,
                          showInLowEnergy: editLowEnergy,
                        });
                        setEditingId(null);
                      }}
                      className="mt-4 space-y-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5"
                    >
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="Ritual name"
                        aria-label="Ritual name"
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs focus:border-[var(--text-primary)] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={editCue}
                        onChange={(e) => setEditCue(e.target.value)}
                        placeholder="When or how long (optional)"
                        aria-label="When or how long"
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs focus:border-[var(--text-primary)] focus:outline-none"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <div className="flex items-center gap-1.5">
                          {TRACK_COLORS.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setEditColor(c)}
                              aria-label={`Select the color ${c}`}
                              className={`size-4 rounded-full ${COLOR_DOT[c]} ${
                                editColor === c
                                  ? "ring-2 ring-[var(--text-primary)] ring-offset-2"
                                  : "opacity-60 hover:opacity-100"
                              }`}
                            />
                          ))}
                        </div>
                        <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                          <input
                            type="checkbox"
                            checked={editLowEnergy}
                            onChange={(e) => setEditLowEnergy(e.target.checked)}
                            className="accent-[var(--text-primary)]"
                          />
                          <span>Show on Low energy days</span>
                        </label>
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-full px-3 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="btn-tactile rounded-full bg-[var(--text-primary)] px-3.5 py-1 text-xs font-medium text-[var(--bg-canvas)]"
                        >
                          Save
                        </button>
                      </div>
                    </form>
                  )}

                  {/* 7-Day Interactive Strip */}
                  <div className="mt-5 grid grid-cols-7 gap-1.5">
                    {habit.weeklyLog.map((done, i) => {
                      const isSelectedDay = i === selectedDayIndex;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleTickDay(habit.id, i, done)}
                          aria-label={`Mark ${habit.title} as done on ${DAY_NAMES[i]}`}
                          aria-pressed={done}
                          className={`btn-tactile flex h-8 items-center justify-center rounded-xl border text-xs font-medium ${
                            done
                              ? "border-[var(--accent-sage)]/50 bg-[var(--accent-sage)]/15 text-[var(--text-primary)]"
                              : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                          } ${isSelectedDay ? "ring-1 ring-[var(--text-primary)]/35" : ""}`}
                        >
                          {WEEK_DAYS[i]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Card Footer */}
                <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-4">
                  <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                    {weekCount}/7 this week
                    {habit.showInLowEnergy ? " · Low energy" : ""}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleTickToday(habit.id, doneToday)}
                    className={`btn-tactile inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium ${
                      doneToday
                        ? "bg-[var(--accent-sage)] text-[var(--on-sage)]"
                        : "bg-[var(--text-primary)] text-[var(--bg-canvas)] hover:opacity-90"
                    }`}
                  >
                    <Check className="size-3.5" />
                    <span>{doneToday ? "Done today" : `Mark done for ${DAY_NAMES[selectedDayIndex]}`}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* Gentle Weekly Reflection */}
      <section className="rhythm-card rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Weekly note</h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)] text-pretty">
              Write how this week felt for you. Select 1 word and add 1 sentence.
            </p>
          </div>
          {reflectionSaved && (
            <span className="text-xs font-medium text-[var(--accent-sage)]">Saved</span>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!reflectionNote.trim()) return;
            saveRhythmReflection(reflectionNote, reflectionFeeling);
            setReflectionNote("");
            setReflectionSaved(true);
            setTimeout(() => setReflectionSaved(false), 2000);
          }}
          className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <div className="flex shrink-0 items-center gap-1.5" role="group" aria-label="How did this week feel?">
            {(["light", "steady", "stretched"] as const).map((feeling) => {
              const active = reflectionFeeling === feeling;
              return (
                <button
                  key={feeling}
                  type="button"
                  onClick={() => setReflectionFeeling(feeling)}
                  className={`btn-tactile rounded-full border px-3 py-1.5 text-xs font-medium capitalize ${
                    active
                      ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {FEELING_LABEL[feeling]}
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={reflectionNote}
            onChange={(e) => setReflectionNote(e.target.value)}
            placeholder="Type 1 sentence about this week"
            className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-1.5 text-xs focus:border-[var(--text-primary)] focus:outline-none"
          />

          <button
            type="submit"
            className="btn-tactile shrink-0 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
          >
            Save note
          </button>
        </form>

        {/* All Saved Weekly Reflections in one place */}
        {(() => {
          const entries =
            state.rhythmReflections && state.rhythmReflections.length > 0
              ? state.rhythmReflections
              : state.rhythmReflection
                ? [
                    {
                      id: "legacy-latest",
                      weekKey: state.rhythmReflection.weekKey,
                      note: state.rhythmReflection.note,
                      feeling: state.rhythmReflection.feeling,
                      createdAt: "",
                    },
                  ]
                : [];

          if (entries.length === 0) return null;

          const FEELING_BADGE: Record<"light" | "steady" | "stretched", string> = {
            light: "bg-[var(--accent-sage)]/15 text-[var(--accent-sage)]",
            steady: "bg-[var(--accent-slate)]/15 text-[var(--accent-slate)]",
            stretched: "bg-[var(--accent-terracotta)]/15 text-[var(--accent-terracotta)]",
          };

          return (
            <div className="mt-5 border-t border-[var(--border-hairline)] pt-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                  Saved notes ({entries.length})
                </span>
              </div>
              <div className="space-y-2">
                {entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${FEELING_BADGE[entry.feeling]}`}
                      >
                        {FEELING_LABEL[entry.feeling]}
                      </span>
                      <p className="truncate text-[var(--text-primary)]">{entry.note}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                        {entry.weekKey}
                      </span>
                      {entry.id !== "legacy-latest" && (
                        <button
                          type="button"
                          onClick={() => deleteRhythmReflection(entry.id)}
                          aria-label="Delete note"
                          className="rounded-full p-1 text-[var(--text-secondary)] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                        >
                          <X className="size-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </section>
    </div>
  );
}
