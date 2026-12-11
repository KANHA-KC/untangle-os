"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  Check,
  Clock,
  MoonStar,
  Plus,
  RotateCw,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { trackEvent } from "@/lib/analytics";
import { EnergyMode, TimeBlock } from "@/types/untangle";
import {
  DeskAtmosphereIllustration,
  QuietSpaceIllustration,
  RiverStonesGraphic,
} from "@/components/Illustrations";
import { CustomSelect } from "@/components/CustomSelect";
import {
  CalmProgressRing,
  CalmStackedBar,
  CalmTrendLine,
} from "@/components/CalmCharts";

gsap.registerPlugin(useGSAP);

const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getCurrentWeekDates(): Date[] {
  const now = new Date();
  const day = now.getDay(); // 0 (Sun) - 6 (Sat)
  const diffToMonday = (day + 6) % 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - diffToMonday);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
}

/** Default hours shown for each flexible block when times are visible. */
const BLOCK_HOURS: Record<TimeBlock, string> = {
  morning: "6 am – 12 pm",
  afternoon: "12 – 5 pm",
  evening: "5 – 11 pm",
};

/** Finds a clock time like "4pm", "4:30 pm" or "11am" in free text. */
function parseClockTime(text: string): { label: string; hour24: number } | null {
  const m = text.match(/\b(\d{1,2})(?::(\d{2}))?\s?(am|pm)\b/i);
  if (!m) return null;
  const hour = Number(m[1]);
  const minutes = m[2] ?? "00";
  if (hour < 1 || hour > 12 || Number(minutes) > 59) return null;
  const period = m[3].toLowerCase();
  const hour24 = (hour % 12) + (period === "pm" ? 12 : 0);
  return { label: `${hour}:${minutes} ${period}`, hour24 };
}

export function TodayView() {
  const {
    state,
    user,
    loginWithGoogle,
    setEnergyMode,
    toggleFeatureUnlock,
    setSelectedDayIndex,
    toggleTimestamps,
    toggleTaskStatus,
    toggleTaskAnchor,
    deleteTask,
    addTask,
    bringYesterdayTaskForward,
    letGoYesterdayTask,
    rollOverRemainingToday,
    toggleHabitDay,
    toggleHabitToday,
    toggleReminder,
    addReminder,
    deleteReminder,
    setMood,
    saveDailyClosure,
    addDumpNote,
    setActiveTab,
  } = useUntangle();

  const containerRef = useRef<HTMLDivElement>(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskBlock, setNewTaskBlock] = useState<TimeBlock>("morning");
  const [smartCapture, setSmartCapture] = useState("");
  const smartCaptureRef = useRef<HTMLInputElement>(null);
  const [smartRouteBadge, setSmartRouteBadge] = useState<string | null>(null);
  const [newReminder, setNewReminder] = useState("");
  const [quickNote, setQuickNote] = useState("");
  const [noteSavedToast, setNoteSavedToast] = useState(false);
  const [rolloverToast, setRolloverToast] = useState<string | null>(null);
  const [closureWin, setClosureWin] = useState("");
  const [closureLetGo, setClosureLetGo] = useState("");
  const [editingClosure, setEditingClosure] = useState(false);
  const [signupPromptDismissed, setSignupPromptDismissed] = useState(() =>
    typeof window !== "undefined"
      ? localStorage.getItem("untangle_signup_nudge_dismissed_v1") === "1"
      : false
  );

  const todayIso = new Date().toISOString().slice(0, 10);
  const isClosedToday = state.dailyClosure?.date === todayIso && !editingClosure;
  const lowEnergyAnchor = state.tasks.find(
    (t) => t.dayIndex === state.settings.selectedDayIndex && t.isAnchor && t.status === "todo"
  );
  const lowEnergyRituals = state.habits.filter((h) => h.showInLowEnergy).slice(0, 2);

  const { contextSafe } = useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      gsap.from(".bento-card", {
        y: 14,
        opacity: 0,
        duration: 0.45,
        stagger: 0.055,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });

      gsap.from(".stone-item", {
        y: -8,
        opacity: 0,
        duration: 0.4,
        stagger: 0.04,
        ease: "back.out(1.4)",
        delay: 0.15,
        clearProps: "transform,opacity",
      });
    },
    { scope: containerRef }
  );

  const handleAnchorToggle = contextSafe((id: string, e: React.MouseEvent<HTMLButtonElement>) => {
    toggleTaskStatus(id);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const badge = e.currentTarget.querySelector(".anchor-check-badge");
    if (badge) {
      gsap.fromTo(
        badge,
        { scale: 0.75 },
        { scale: 1, duration: 0.35, ease: "back.out(2.2)" }
      );
    }
  });

  const energy = state.settings.energyMode;
  const selectedDay = state.settings.selectedDayIndex;
  const weekDates = getCurrentWeekDates();
  const selectedDate = weekDates[selectedDay] ?? new Date();
  const selectedDateLabel = selectedDate.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  const dayTasks = state.tasks.filter(
    (t) => t.status !== "yesterday" && t.dayIndex === selectedDay
  );
  const anchors = dayTasks.filter((t) => t.isAnchor).slice(0, 3);
  const yesterdayTasks = state.tasks.filter((t) => t.status === "yesterday");

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    addTask(newTaskTitle, { isAnchor: anchors.length < 3, timeBlock: newTaskBlock });
    trackEvent("capture_created", { source: "schedule" });
    setNewTaskTitle("");
  };

  const handleSmartCapture = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = smartCapture.trim();
    if (!raw) {
      // Empty submit: point the user at the field instead of silently doing nothing
      smartCaptureRef.current?.focus();
      setSmartRouteBadge("Type something first");
      setTimeout(() => setSmartRouteBadge(null), 1800);
      return;
    }

    const clock = parseClockTime(raw);

    if (raw.startsWith("!")) {
      const clean = raw.slice(1).trim();
      if (!clean) return;
      addReminder(clean);
      trackEvent("capture_created", { source: "unified_reminder" });
      setSmartRouteBadge("Added to Reminders");
    } else if (clock || /\b(morning|afternoon|evening|tonight)\b/i.test(raw)) {
      const lower = raw.toLowerCase();
      const block: TimeBlock = clock
        ? clock.hour24 < 12
          ? "morning"
          : clock.hour24 < 17
          ? "afternoon"
          : "evening"
        : lower.includes("evening") || lower.includes("tonight")
        ? "evening"
        : lower.includes("afternoon")
        ? "afternoon"
        : "morning";
      addTask(raw, {
        isAnchor: anchors.length < 3,
        timeBlock: block,
        timestamp: clock?.label,
      });
      trackEvent("capture_created", { source: "unified_schedule" });
      setSmartRouteBadge(clock ? `Added to ${block} schedule · ${clock.label}` : `Added to ${block} schedule`);
    } else {
      addDumpNote("Quick capture", raw, "unsorted");
      trackEvent("capture_created", { source: "unified_dump" });
      setSmartRouteBadge("Saved to the Dump tab");
    }

    setSmartCapture("");
    setTimeout(() => setSmartRouteBadge(null), 2600);
  };

  const handleSaveQuickNote = () => {
    if (!quickNote.trim()) return;
    addDumpNote("Daily scratchpad", quickNote, "unsorted");
    setQuickNote("");
    setNoteSavedToast(true);
    setTimeout(() => setNoteSavedToast(false), 2000);
  };

  const stones = WEEK_DAYS.map((_, idx) => {
    const hasCompletedTask = state.tasks.some(
      (t) => t.dayIndex === idx && t.status === "done"
    );
    const hasHabitLog = state.habits.some((h) => Boolean(h.weeklyLog[idx]));
    return hasCompletedTask || hasHabitLog;
  });
  const activeDaysCount = stones.filter(Boolean).length;

  const doneAnchorsCount = anchors.filter((a) => a.status === "done").length;
  const dailyTarget = energy === "low" ? 1 : Math.max(1, anchors.length);
  const dailyGoalReached = anchors.length > 0 && doneAnchorsCount >= dailyTarget;
  const nextAnchorId = anchors.find((a) => a.status === "todo")?.id;

  const hour = new Date().getHours();
  const timeGreeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const momentumCopy =
    anchors.length === 0
      ? "Add 1 to 3 top tasks for today."
      : dailyGoalReached
      ? "Goal done. You did all your top tasks today."
      : doneAnchorsCount === 0
      ? "Start with 1 small task."
      : "Good progress. Do the next task.";

  return (
    <div
      ref={containerRef}
      className="mx-auto max-w-6xl space-y-8 px-4 py-8 pb-28 sm:px-6 md:pb-14"
    >
      {/* HERO HEADER */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Greeting + Rule of 3 (Content Surface) */}
        <div className="bento-card rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-7 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display font-medium text-2xl tracking-tight text-balance sm:text-3xl">
                  {timeGreeting},{" "}
                  {user?.name && (!state.settings.name || state.settings.name === "Alex")
                    ? user.name
                    : state.settings.name || user?.name || "friend"}
                </h1>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium tabular-nums transition-colors ${
                    dailyGoalReached
                      ? "bg-[var(--accent-sage)]/18 text-[var(--accent-sage)]"
                      : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                  }`}
                >
                  {doneAnchorsCount} / {dailyTarget} {dailyTarget === 1 ? "top task" : "top tasks"} done
                </span>
              </div>
              <p className="text-sm text-[var(--text-secondary)]">
                {selectedDateLabel} ·{" "}
                {energy === "low"
                  ? "Low energy. Do only 1 top task today. That is enough."
                  : energy === "high"
                  ? "High energy. All tools are open."
                  : "Normal energy"}
              </p>
            </div>
            <DeskAtmosphereIllustration className="hidden h-14 w-24 shrink-0 sm:block" />
          </div>

          {/* Segmented daily progress bar */}
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span
                className={`font-medium ${
                  dailyGoalReached
                    ? "text-[var(--accent-sage)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                {momentumCopy}
              </span>
              {dailyGoalReached && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-sage)]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-sage)]">
                  <Sparkles className="size-3" />
                  Goal done
                </span>
              )}
            </div>
            <div
              className="grid gap-1.5"
              style={{
                gridTemplateColumns: `repeat(${Math.max(1, dailyTarget)}, minmax(0, 1fr))`,
              }}
              aria-label={`Top tasks done: ${doneAnchorsCount} of ${dailyTarget}`}
            >
              {Array.from({ length: dailyTarget }).map((_, i) => {
                const filled = i < doneAnchorsCount;
                return (
                  <div
                    key={i}
                    className={`h-1.5 rounded-full transition-colors duration-300 ${
                      filled
                        ? "bg-[var(--accent-sage)]"
                        : "bg-[var(--bg-subtle)]"
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Top 3 task cards */}
          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {anchors.length === 0 ? (
              <div className="col-span-full flex flex-col items-start justify-between gap-3 rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4 sm:flex-row sm:items-center">
                <p className="text-sm text-[var(--text-secondary)] text-pretty">
                  Add up to 3 top tasks. These are the most important tasks for today.
                </p>
                <button
                  type="button"
                  onClick={() => addTask("My top task for today", { isAnchor: true })}
                  className="btn-tactile shrink-0 rounded-full bg-[var(--text-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
                >
                  + Add top task
                </button>
              </div>
            ) : (
              anchors.map((anchor, idx) => {
                const done = anchor.status === "done";
                const isUpNext = !done && anchor.id === nextAnchorId;
                return (
                  <button
                    key={anchor.id}
                    type="button"
                    onClick={(e) => handleAnchorToggle(anchor.id, e)}
                    className={`btn-tactile card-interactive group flex flex-col justify-between rounded-2xl border p-3.5 text-left ${
                      done
                        ? "border-[var(--accent-sage)]/50 bg-[var(--accent-sage)]/12"
                        : isUpNext
                        ? "border-[var(--accent-terracotta)]/70 bg-[var(--bg-surface)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 hover:border-[var(--accent-terracotta)]/60"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)] tabular-nums">
                        Top task {idx + 1}
                        {isUpNext && (
                          <span className="rounded-full bg-[var(--accent-terracotta)]/15 px-1.5 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-[var(--accent-terracotta)]">
                            Do next
                          </span>
                        )}
                      </span>
                      <span
                        className={`anchor-check-badge flex size-5 items-center justify-center rounded-full border ${
                          done
                            ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white"
                            : "border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                        }`}
                      >
                        {done && <Check className="size-3" />}
                      </span>
                    </div>
                    <p
                      className={`mt-2.5 text-sm font-medium leading-snug line-clamp-2 ${
                        done ? "line-through text-[var(--text-secondary)]" : ""
                      }`}
                    >
                      {anchor.title}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          {/* Post-First-Win Sign-Up Nudge for Guest Users */}
          {!user && !signupPromptDismissed && state.tasks.some((t) => t.status === "done") && (
            <div className="animate-panel-in mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--accent-sage)]/35 bg-[var(--accent-sage)]/10 px-4 py-3 text-xs">
              <div className="space-y-0.5">
                <p className="font-semibold text-[var(--text-primary)]">
                  You did your first task. Do you want to save your progress on all your devices?
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  When you log in, you keep your tasks and notes.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loginWithGoogle()}
                  className="btn-tactile rounded-full bg-[var(--text-primary)] px-3.5 py-1.5 text-[11px] font-medium text-[var(--bg-canvas)]"
                >
                  Continue with Google
                </button>
                <Link
                  href="/signup"
                  className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  Use email
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.setItem("untangle_signup_nudge_dismissed_v1", "1");
                    setSignupPromptDismissed(true);
                  }}
                  aria-label="Close this message"
                  className="rounded-full p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Active days this week */}
        <div className="bento-card flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-7 lg:col-span-4">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-sm font-semibold">Active days this week</h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)] text-pretty">
                A day is active when you finish a task or a habit.
              </p>
            </div>
            <span className="text-xs font-medium text-[var(--accent-sage)] tabular-nums">
              {activeDaysCount} / 7 days
            </span>
          </div>

          <RiverStonesGraphic days={stones} labels={WEEK_DAYS} />

          <div className="mt-2 border-t border-[var(--border-hairline)] pt-3">
            <div className="mb-1 flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
              <span>Tasks done each day</span>
              <span className="tabular-nums">
                {state.tasks.filter((t) => t.status === "done").length} done this week
              </span>
            </div>
            <CalmTrendLine
              data={WEEK_DAYS.map((d, idx) => {
                const doneCount = state.tasks.filter(
                  (t) => t.dayIndex === idx && t.status === "done"
                ).length;
                return {
                  label: d[0],
                  value: doneCount,
                  detail: `${doneCount} done`,
                };
              })}
              color="var(--accent-sage)"
              height={54}
            />
          </div>

          <div className="mt-2 flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>A missed day does not reset your count.</span>
            <button
              type="button"
              onClick={() => setActiveTab("path")}
              className="font-medium text-[var(--text-primary)] hover:underline"
            >
              Open Path →
            </button>
          </div>
        </div>
      </section>

      {/* WEEKLY STRIP */}
      <div className="bento-card flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {WEEK_DAYS.map((day, idx) => {
            const active = selectedDay === idx;
            const dateNum = weekDates[idx]?.getDate() ?? idx + 1;
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDayIndex(idx)}
                className={`btn-tactile rounded-full px-3.5 py-1.5 text-xs font-medium tabular-nums ${
                  active
                    ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                    : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {day} {dateNum}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={toggleTimestamps}
          aria-pressed={state.settings.showTimestamps}
          className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <Clock className="size-3.5" />
          <span>{state.settings.showTimestamps ? "Hide times" : "Show times"}</span>
        </button>
      </div>

      {/* UNIFIED SMART CAPTURE BAR + GRADUAL TAB REVEAL */}
      <div className="space-y-2.5">
        <form
          onSubmit={handleSmartCapture}
          className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 pl-4"
        >
          <input
            ref={smartCaptureRef}
            type="text"
            value={smartCapture}
            onChange={(e) => setSmartCapture(e.target.value)}
            placeholder="Type a task or note. Examples: '4pm dentist' adds to schedule. '! pay rent' adds a reminder. Other text goes to Dump."
            className="min-w-0 flex-1 bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-none sm:text-sm"
          />
          {smartRouteBadge && (
            <span className="rounded-full bg-[var(--accent-sage)]/15 px-2.5 py-1 text-[11px] font-medium text-[var(--accent-sage)]">
              {smartRouteBadge}
            </span>
          )}
          <button
            type="submit"
            aria-disabled={!smartCapture.trim()}
            className={`btn-tactile rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)] transition-opacity ${
              smartCapture.trim() ? "opacity-100 hover:opacity-90" : "opacity-45"
            }`}
          >
            Add
          </button>
        </form>

        {(!state.settings.unlockedCalendar || !state.settings.unlockedPacks) && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
            <span>Turn on more tabs:</span>
            {!state.settings.unlockedCalendar && (
              <button
                type="button"
                onClick={() => toggleFeatureUnlock("calendar")}
                className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                + Calendar tab
              </button>
            )}
            {!state.settings.unlockedPacks && (
              <button
                type="button"
                onClick={() => toggleFeatureUnlock("packs")}
                className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                + Packs tab
              </button>
            )}
          </div>
        )}
      </div>

      {/* 3-COLUMN BENTO GRID */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* COLUMN 1: Schedule */}
        <section className="bento-card flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Schedule for this day</h2>
              <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                {dayTasks.filter((t) => t.status === "done").length}/{dayTasks.length} done
              </span>
            </div>

            {dayTasks.length > 0 && (
              <CalmStackedBar
                segments={[
                  {
                    label: "Morning",
                    value: dayTasks.filter((t) => t.timeBlock === "morning").length,
                    color: "var(--accent-ochre)",
                  },
                  {
                    label: "Afternoon",
                    value: dayTasks.filter((t) => t.timeBlock === "afternoon").length,
                    color: "var(--accent-terracotta)",
                  },
                  {
                    label: "Evening",
                    value: dayTasks.filter((t) => t.timeBlock === "evening").length,
                    color: "var(--accent-slate)",
                  },
                ]}
              />
            )}

            {dayTasks.length === 0 && yesterdayTasks.length === 0 && (
              <div className="flex items-center gap-3 rounded-2xl bg-[var(--bg-canvas)]/70 p-3.5">
                <QuietSpaceIllustration className="h-9 w-12 shrink-0" />
                <p className="text-xs text-[var(--text-secondary)] text-pretty">
                  You have no tasks for this day. Add a task below.
                </p>
              </div>
            )}

            {yesterdayTasks.length > 0 && (
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
                <p className="text-xs font-medium text-[var(--text-primary)] text-pretty">
                  You did not finish {yesterdayTasks.length} {yesterdayTasks.length === 1 ? "task" : "tasks"} yesterday. Move to today or remove.
                </p>
                <div className="mt-2.5 space-y-2">
                  {yesterdayTasks.map((yt) => (
                    <div
                      key={yt.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs"
                    >
                      <span className="truncate">{yt.title}</span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => bringYesterdayTaskForward(yt.id)}
                          className="btn-tactile rounded-full bg-[var(--text-primary)] px-2.5 py-1 text-[11px] font-medium text-[var(--bg-canvas)]"
                        >
                          Move to today
                        </button>
                        <button
                          type="button"
                          onClick={() => letGoYesterdayTask(yt.id)}
                          className="btn-tactile rounded-full px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(["morning", "afternoon", "evening"] as TimeBlock[]).map((block) => {
              const blockTasks = dayTasks.filter((t) => t.timeBlock === block);
              return (
                <div key={block} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs font-medium text-[var(--text-secondary)]">
                    <span className="capitalize">{block}</span>
                    {state.settings.showTimestamps && (
                      <span className="text-[11px] font-normal tabular-nums text-[var(--text-secondary)]/80">
                        {BLOCK_HOURS[block]}
                      </span>
                    )}
                  </div>
                  {blockTasks.length === 0 ? (
                    <p className="px-1 py-1 text-xs text-[var(--text-secondary)]/70">
                      No tasks
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {blockTasks.map((task) => {
                        const done = task.status === "done";
                        const dimmed = energy === "low" && !task.isAnchor;
                        return (
                          <div
                            key={task.id}
                            className={`group flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm transition-opacity ${
                              dimmed ? "opacity-40" : "opacity-100"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleTaskStatus(task.id)}
                              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                            >
                              <span
                                className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${
                                  done
                                    ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white"
                                    : "border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                                }`}
                              >
                                {done && <Check className="size-2.5" />}
                              </span>
                              <span
                                className={`truncate ${
                                  done ? "line-through text-[var(--text-secondary)]" : ""
                                }`}
                              >
                                {task.title}
                              </span>
                            </button>

                            <div className="flex shrink-0 items-center gap-1">
                              {state.settings.showTimestamps && task.timestamp && (
                                <span className="mr-1 text-[11px] text-[var(--text-secondary)] tabular-nums">
                                  {task.timestamp}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => toggleTaskAnchor(task.id)}
                                title={task.isAnchor ? "Remove from top tasks" : "Make top task"}
                                aria-label={task.isAnchor ? "Remove from top tasks" : "Make top task"}
                                className={`rounded p-1 transition-colors ${
                                  task.isAnchor
                                    ? "text-[var(--accent-terracotta)]"
                                    : "text-[var(--text-secondary)] opacity-45 hover:opacity-100"
                                }`}
                              >
                                <Star
                                  className="size-3"
                                  fill={task.isAnchor ? "currentColor" : "none"}
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteTask(task.id)}
                                aria-label={`Delete ${task.title}`}
                                className="rounded p-1 text-[var(--text-secondary)] opacity-45 hover:text-[var(--accent-terracotta)] hover:opacity-100"
                              >
                                <X className="size-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            <form onSubmit={handleAddTask} className="flex items-center gap-1.5 pt-1">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Type a new task"
                className="h-8 min-w-0 flex-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-xs focus:border-[var(--text-primary)] focus:outline-none"
              />
              <CustomSelect
                value={newTaskBlock}
                onChange={setNewTaskBlock}
                ariaLabel="Time of day"
                placement="top"
                options={[
                  { value: "morning", label: "Morning" },
                  { value: "afternoon", label: "Afternoon" },
                  { value: "evening", label: "Evening" },
                ]}
              />
              <button
                type="submit"
                aria-label="Add task"
                className="btn-tactile flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--text-primary)] text-[var(--bg-canvas)]"
              >
                <Plus className="size-3.5" />
              </button>
            </form>
          </div>

          <div className="mt-5 border-t border-[var(--border-hairline)] pt-3">
            <button
              type="button"
              onClick={() => {
                const count = rollOverRemainingToday();
                setRolloverToast(
                  count > 0
                    ? `Moved ${count} ${count === 1 ? "task" : "tasks"} to tomorrow`
                    : "All tasks are done. Nothing to move."
                );
                setTimeout(() => setRolloverToast(null), 2400);
              }}
              className="btn-tactile flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--border-hairline)]"
            >
              <RotateCw className="size-3.5" />
              <span>{rolloverToast || "Move tasks that are not done to tomorrow"}</span>
            </button>
          </div>
        </section>

        {/* COLUMN 2: Check-In & Active Rhythm */}
        <section className="space-y-6">
          <div className="bento-card rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Your energy level</h2>
              <kbd className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)]">
                Key: E
              </kbd>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)] text-pretty">
              Select your energy today. With low energy, only your top tasks stay bright.
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {(["low", "mid", "high"] as EnergyMode[]).map((mode) => {
                const active = energy === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setEnergyMode(mode)}
                    className={`btn-tactile rounded-2xl border py-2.5 text-xs font-medium capitalize ${
                      active
                        ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {mode === "low" ? "Low" : mode === "mid" ? "Normal" : "High"}
                  </button>
                );
              })}
            </div>

            {energy === "low" && (lowEnergyAnchor || lowEnergyRituals.length > 0) && (
              <div className="mt-4 space-y-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
                <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Low energy: do only these today
                </div>
                {lowEnergyAnchor && (
                  <button
                    type="button"
                    onClick={() => toggleTaskStatus(lowEnergyAnchor.id)}
                    className="btn-tactile flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-xs hover:bg-[var(--bg-subtle)]"
                  >
                    <span className="size-3.5 shrink-0 rounded-full border border-[var(--text-secondary)]/50" />
                    <span className="truncate font-medium">{lowEnergyAnchor.title}</span>
                  </button>
                )}
                {lowEnergyRituals.map((ritual) => {
                  const done = Boolean(ritual.weeklyLog[state.settings.selectedDayIndex]);
                  return (
                    <button
                      key={ritual.id}
                      type="button"
                      onClick={() => toggleHabitToday(ritual.id)}
                      className="btn-tactile flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-xs hover:bg-[var(--bg-subtle)]"
                    >
                      <span
                        className={`flex size-3.5 shrink-0 items-center justify-center rounded-full border ${
                          done
                            ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white"
                            : "border-[var(--border-hairline)]"
                        }`}
                      >
                        {done && <Check className="size-2.5" />}
                      </span>
                      <span
                        className={`truncate ${
                          done ? "line-through text-[var(--text-secondary)]" : ""
                        }`}
                      >
                        {ritual.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bento-card rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6 space-y-4">
            <h2 className="text-sm font-semibold">Your mood</h2>
            <div>
              <div className="mb-1.5 text-xs text-[var(--text-secondary)]">How do you feel today?</div>
              <div className="flex gap-2">
                {(["calm", "steady", "tired"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMood(m)}
                    className={`btn-tactile flex-1 rounded-full border py-1.5 text-xs capitalize ${
                      state.quickTrackers.mood === m
                        ? "border-[var(--text-primary)] bg-[var(--bg-subtle)] font-medium"
                        : "border-[var(--border-hairline)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {state.settings.activePacks.includes("money") && (
            <div className="bento-card rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Money this week</h2>
              <button
                type="button"
                onClick={() => setActiveTab("packs")}
                className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Open Packs →
              </button>
            </div>
            {state.packData.weeklyBudget === 0 && state.packData.expenses.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                You have no budget. To track your money, add a budget in the Packs tab.
              </p>
            ) : (
              <div className="mt-3 space-y-3 rounded-2xl bg-[var(--bg-canvas)] p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {state.packData.budgetPeriod === "monthly"
                        ? "Money left this month"
                        : "Money left this week"}
                    </div>
                    <div className="mt-0.5 text-2xl font-semibold tabular-nums">
                      $
                      {Math.max(
                        0,
                        state.packData.weeklyBudget -
                          state.packData.expenses.reduce((sum, e) => sum + e.amount, 0)
                      ).toFixed(2)}
                    </div>
                  </div>
                  <CalmProgressRing
                    value={state.packData.expenses.reduce((sum, e) => sum + e.amount, 0)}
                    max={Math.max(state.packData.weeklyBudget, 1)}
                    size={44}
                    strokeWidth={4}
                    color="var(--accent-terracotta)"
                    label={`${Math.min(
                      100,
                      Math.round(
                        (state.packData.expenses.reduce((sum, e) => sum + e.amount, 0) /
                          Math.max(state.packData.weeklyBudget, 1)) *
                          100
                      )
                    )}%`}
                  />
                </div>
                <CalmStackedBar
                  totalOverride={state.packData.weeklyBudget}
                  emptyLabel="No money spent this week"
                  segments={[
                    {
                      label: "Food",
                      value: state.packData.expenses
                        .filter((e) => e.category === "Food")
                        .reduce((s, e) => s + e.amount, 0),
                      color: "var(--accent-terracotta)",
                      formatted: `$${state.packData.expenses
                        .filter((e) => e.category === "Food")
                        .reduce((s, e) => s + e.amount, 0)
                        .toFixed(0)}`,
                    },
                    {
                      label: "Transit",
                      value: state.packData.expenses
                        .filter((e) => e.category === "Transit")
                        .reduce((s, e) => s + e.amount, 0),
                      color: "var(--accent-slate)",
                      formatted: `$${state.packData.expenses
                        .filter((e) => e.category === "Transit")
                        .reduce((s, e) => s + e.amount, 0)
                        .toFixed(0)}`,
                    },
                    {
                      label: "Bills",
                      value: state.packData.expenses
                        .filter((e) => e.category === "Bills")
                        .reduce((s, e) => s + e.amount, 0),
                      color: "var(--accent-ochre)",
                      formatted: `$${state.packData.expenses
                        .filter((e) => e.category === "Bills")
                        .reduce((s, e) => s + e.amount, 0)
                        .toFixed(0)}`,
                    },
                    {
                      label: "Fun",
                      value: state.packData.expenses
                        .filter((e) => e.category === "Fun")
                        .reduce((s, e) => s + e.amount, 0),
                      color: "var(--accent-sage)",
                      formatted: `$${state.packData.expenses
                        .filter((e) => e.category === "Fun")
                        .reduce((s, e) => s + e.amount, 0)
                        .toFixed(0)}`,
                    },
                  ]}
                />
              </div>
            )}
            </div>
          )}
        </section>

        {/* COLUMN 3: Coming Up, Habits & Quick Note */}
        <section className="space-y-4">
          <div className="bento-card rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Next events</h2>
              <button
                type="button"
                onClick={() => setActiveTab("calendar")}
                className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Calendar →
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {state.calendarEvents.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  You have no events. Add events in the Calendar tab.
                </p>
              ) : (
                state.calendarEvents.slice(0, 3).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between rounded-xl bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium">{ev.title}</span>
                    <span className="shrink-0 text-[var(--text-secondary)] tabular-nums">
                      Dec {ev.dayOfMonth}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div
            className={`bento-card rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6 transition-opacity ${
              energy === "low" ? "opacity-65" : "opacity-100"
            }`}
          >
            <h2 className="text-sm font-semibold">Habits this week</h2>
            <div className="mt-3 space-y-3">
              {state.habits.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  You have no habits. Add a habit in the Ritual tab.
                </p>
              ) : (
                state.habits.map((habit) => {
                const hiddenInLow = energy === "low" && !habit.showInLowEnergy;
                return (
                  <div
                    key={habit.id}
                    className={`flex items-center justify-between gap-2 ${
                      hiddenInLow ? "opacity-40" : ""
                    }`}
                  >
                    <span className="truncate text-xs">{habit.title}</span>
                    <div className="flex shrink-0 items-center gap-1">
                      {habit.weeklyLog.map((done, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => toggleHabitDay(habit.id, i)}
                          aria-label={`${habit.title} on ${WEEK_DAYS[i]}`}
                          className={`btn-tactile size-4 rounded-full border transition-colors ${
                            done
                              ? "border-[var(--accent-sage)] bg-[var(--accent-sage)]"
                              : "border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                );
                })
              )}
            </div>
            {state.habits.length > 0 && (
              <div className="mt-4 border-t border-[var(--border-hairline)] pt-3">
                <div className="mb-1 flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>Habits done each day</span>
                  <span className="tabular-nums">
                    {state.habits.reduce((s, h) => s + h.weeklyLog.filter(Boolean).length, 0)}/
                    {state.habits.length * 7}
                  </span>
                </div>
                <CalmTrendLine
                  data={WEEK_DAYS.map((d, idx) => {
                    const count = state.habits.filter((h) => h.weeklyLog[idx]).length;
                    return {
                      label: d[0],
                      value: count,
                      detail: `${count}/${state.habits.length}`,
                    };
                  })}
                  maxValue={Math.max(state.habits.length, 1)}
                  color="var(--accent-sage)"
                  height={54}
                />
              </div>
            )}
          </div>

          <div className="bento-card rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6">
            <h2 className="text-sm font-semibold">Reminders</h2>
            <div className="mt-2.5 space-y-1.5">
              {state.reminders.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 hover:bg-[var(--bg-subtle)]"
                >
                  <button
                    type="button"
                    onClick={() => toggleReminder(r.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs"
                  >
                    <span
                      className={`flex size-3.5 shrink-0 items-center justify-center rounded border ${
                        r.done
                          ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white"
                          : "border-[var(--border-hairline)]"
                      }`}
                    >
                      {r.done && <Check className="size-2.5" />}
                    </span>
                    <span className={`truncate ${r.done ? "line-through text-[var(--text-secondary)]" : ""}`}>
                      {r.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteReminder(r.id)}
                    aria-label={`Delete reminder ${r.title}`}
                    className="shrink-0 rounded p-0.5 text-[var(--text-secondary)] opacity-50 hover:text-[var(--accent-terracotta)] hover:opacity-100"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newReminder.trim()) return;
                addReminder(newReminder);
                setNewReminder("");
              }}
              className="mt-2.5 flex gap-1.5"
            >
              <input
                type="text"
                value={newReminder}
                onChange={(e) => setNewReminder(e.target.value)}
                placeholder="Type a reminder and push Enter"
                className="min-w-0 flex-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1 text-xs focus:border-[var(--text-primary)] focus:outline-none"
              />
            </form>
          </div>

          <div className="bento-card rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Note</h2>
              {noteSavedToast && (
                <span className="text-[11px] text-[var(--accent-sage)]">Saved to the Dump tab</span>
              )}
            </div>
            <textarea
              rows={2}
              value={quickNote}
              onChange={(e) => setQuickNote(e.target.value)}
              placeholder="Write a note. It goes to the Dump tab."
              className="mt-2.5 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5 text-xs focus:border-[var(--text-primary)] focus:outline-none"
            />
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={handleSaveQuickNote}
                className="btn-tactile rounded-full border border-[var(--border-hairline)] px-3 py-1 text-xs font-medium hover:bg-[var(--bg-subtle)]"
              >
                Save note
              </button>
            </div>
          </div>

          {(hour >= 17 || isClosedToday) && (
            <div className="bento-card rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MoonStar className="size-4 text-[var(--accent-ochre)]" />
                <h2 className="text-sm font-semibold">End your day</h2>
              </div>
              {isClosedToday && (
                <button
                  type="button"
                  onClick={() => {
                    setClosureWin(state.dailyClosure?.winNote ?? "");
                    setClosureLetGo(state.dailyClosure?.letGoNote ?? "");
                    setEditingClosure(true);
                  }}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Edit
                </button>
              )}
            </div>

            {isClosedToday ? (
              <div className="mt-3 space-y-2 rounded-2xl border border-[var(--accent-sage)]/35 bg-[var(--accent-sage)]/10 p-3.5">
                <p className="text-xs font-medium text-[var(--text-primary)]">
                  Done today: {state.dailyClosure?.winNote}
                </p>
                {state.dailyClosure?.letGoNote && (
                  <p className="text-xs text-[var(--text-secondary)]">
                    For tomorrow: {state.dailyClosure.letGoNote}
                  </p>
                )}
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Your day is closed. Tomorrow is a new day.
                </p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!closureWin.trim()) return;
                  saveDailyClosure(closureWin, closureLetGo);
                  setEditingClosure(false);
                }}
                className="mt-3 space-y-2.5"
              >
                <input
                  type="text"
                  value={closureWin}
                  onChange={(e) => setClosureWin(e.target.value)}
                  placeholder="Write 1 thing you did today"
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-[var(--text-primary)] focus:outline-none"
                />
                <input
                  type="text"
                  value={closureLetGo}
                  onChange={(e) => setClosureLetGo(e.target.value)}
                  placeholder="Write 1 thing for tomorrow (optional)"
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-[var(--text-primary)] focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="btn-tactile rounded-full bg-[var(--text-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
                  >
                    End my day
                  </button>
                </div>
              </form>
            )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
