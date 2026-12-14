"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  Bell,
  Calendar,
  Check,
  Clock,
  GripVertical,
  Inbox,
  MoonStar,
  Plus,
  RotateCw,
  Star,
  X,
} from "lucide-react";
import { TodayRightWidget } from "@/components/TodayRightWidget";
import { useUntangle } from "@/context/UntangleContext";
import { trackEvent } from "@/lib/analytics";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { EnergyMode, TimeBlock } from "@/types/untangle";
import {
  DeskAtmosphereIllustration,
  EnergyFigureIllustration,
  QuietSpaceIllustration,
  RiverStonesGraphic,
} from "@/components/Illustrations";
import { CustomSelect } from "@/components/CustomSelect";
import { formatMoney } from "@/lib/currency";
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

// Signature moment paths (same point count so gsap can tween between them)
const THREAD_WAVY = "M0 3 C 12 0, 25 6, 37 3 S 62 0, 75 3 S 92 6, 100 3";
const THREAD_STRAIGHT = "M0 3 C 12 3, 25 3, 37 3 S 62 3, 75 3 S 92 3, 100 3";

export function TodayView() {
  const {
    state,
    user,
    loginWithGoogle,
    setEnergyLevel,
    toggleFeatureUnlock,
    setSelectedDayIndex,
    toggleTaskStatus,
    toggleTaskAnchor,
    moveTaskTimeBlock,
    reorderTask,
    deleteTask,
    addTask,
    noteAddBarUse,
    bringYesterdayTaskForward,
    letGoYesterdayTask,
    rollOverRemainingToday,
    toggleHabitDay,
    toggleHabitToday,
    toggleReminder,
    addReminder,
    deleteReminder,
    resolveCarriedNote,
    saveDailyClosure,
    addDumpNote,
    addCalendarEvent,
    setActiveTab,
  } = useUntangle();

  const containerRef = useRef<HTMLDivElement>(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  // Inline "add top task" field (replaces the old placeholder task)
  const [anchorDraft, setAnchorDraft] = useState("");
  const [isAddingAnchor, setIsAddingAnchor] = useState(false);
  const [newTaskBlock, setNewTaskBlock] = useState<TimeBlock>("morning");
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragOverBlock, setDragOverBlock] = useState<TimeBlock | null>(null);
  const [draggingAnchorId, setDraggingAnchorId] = useState<string | null>(null);
  const [dragOverAnchorId, setDragOverAnchorId] = useState<string | null>(null);
  const [smartCapture, setSmartCapture] = useState("");
  const smartCaptureRef = useRef<HTMLInputElement>(null);
  // M3/M4: id of a just-added task; its row gets a short highlight
  const [flashId, setFlashId] = useState<string | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashTask = (id: string | undefined) => {
    if (!id) return;
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    setFlashId(id);
    flashTimerRef.current = setTimeout(() => setFlashId(null), 1100);
  };
  // Signature moment: bumped when the last top task of the day is ticked
  const [untangleKey, setUntangleKey] = useState(0);
  const threadRef = useRef<SVGPathElement>(null);
  const threadClipRef = useRef<SVGRectElement>(null);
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
  const todayWeekIdx = (new Date().getDay() + 6) % 7;
  const [eventPopoverOpen, setEventPopoverOpen] = useState(false);
  const [eventTitleDraft, setEventTitleDraft] = useState("");
  const [eventDateDraft, setEventDateDraft] = useState(todayIso);
  const [eventTimeDraft, setEventTimeDraft] = useState("");
  const [isTodayHovered, setIsTodayHovered] = useState(false);
  const [energyDraft, setEnergyDraft] = useState<number | null>(null);
  const isClosedToday = state.dailyClosure?.date === todayIso && !editingClosure;
  // "Write 1 thing for tomorrow" comes back on the next day, at the top of Today
  const carriedNote =
    state.dailyClosure &&
    state.dailyClosure.date < todayIso &&
    !state.dailyClosure.carriedOver &&
    state.dailyClosure.letGoNote
      ? state.dailyClosure.letGoNote
      : null;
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

  const handleAnchorToggle = contextSafe((id: string, e: React.MouseEvent<HTMLElement>) => {
    checkGoalCompletion(id);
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
    flashTask(addTask(newTaskTitle, { isAnchor: anchors.length < 3, timeBlock: newTaskBlock }));
    trackEvent("capture_created", { source: "schedule" });
    setNewTaskTitle("");
  };

  type CaptureDestination = "auto" | "schedule" | "reminder" | "dump" | "event";

  const submitCapture = (destination: CaptureDestination) => {
    const raw = smartCapture.trim();
    if (!raw) {
      smartCaptureRef.current?.focus();
      setSmartRouteBadge("Type something first");
      setTimeout(() => setSmartRouteBadge(null), 1800);
      return;
    }

    const clock = parseClockTime(raw);
    const hasTimeWord = /\b(morning|afternoon|evening|tonight)\b/i.test(raw);
    const resolvedDest: Exclude<CaptureDestination, "auto"> =
      destination !== "auto"
        ? destination
        : raw.startsWith("!")
          ? "reminder"
          : clock || hasTimeWord
            ? "schedule"
            : "dump";

    if (resolvedDest === "reminder") {
      const clean = raw.startsWith("!") ? raw.slice(1).trim() : raw;
      if (!clean) return;
      addReminder(clean);
      trackEvent("capture_created", { source: "unified_reminder" });
      setSmartRouteBadge("Added to Reminders");
    } else if (resolvedDest === "schedule") {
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
      flashTask(
        addTask(raw, {
          isAnchor: anchors.length < 3,
          timeBlock: block,
          timestamp: clock?.label,
        })
      );
      trackEvent("capture_created", { source: "unified_schedule" });
      setSmartRouteBadge(
        clock ? `Added to ${block} schedule · ${clock.label}` : `Added to ${block} schedule`
      );
    } else if (resolvedDest === "event") {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + (state.settings.selectedDayIndex - todayWeekIdx));
      setEventTitleDraft(raw);
      setEventDateDraft(targetDate.toISOString().slice(0, 10));
      setEventTimeDraft(
        clock
          ? `${String(clock.hour24).padStart(2, "0")}:${String(
              parseInt(clock.label.split(":")[1] ?? "0", 10) || 0
            ).padStart(2, "0")}`
          : ""
      );
      setEventPopoverOpen(true);
      return;
    } else {
      addDumpNote("Quick capture", raw, "unsorted");
      trackEvent("capture_created", { source: "unified_dump" });
      setSmartRouteBadge("Saved to Dump");
    }

    setSmartCapture("");
    noteAddBarUse();
    setTimeout(() => setSmartRouteBadge(null), 2600);
  };

  const openEventComposer = () => {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + (state.settings.selectedDayIndex - todayWeekIdx));
    setEventTitleDraft(smartCapture.trim());
    setEventDateDraft(targetDate.toISOString().slice(0, 10));
    setEventTimeDraft("");
    setEventPopoverOpen((o) => !o);
  };

  const handleConfirmEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = eventTitleDraft.trim();
    if (!cleanTitle || !eventDateDraft) return;
    const [yStr, mStr, dStr] = eventDateDraft.split("-");
    const year = parseInt(yStr, 10);
    const month = parseInt(mStr, 10) - 1;
    const dayOfMonth = parseInt(dStr, 10);

    let formattedTitle = cleanTitle;
    if (eventTimeDraft) {
      const [hStr, minStr] = eventTimeDraft.split(":");
      const h24 = parseInt(hStr, 10);
      const mins = minStr ?? "00";
      const suffix = h24 >= 12 ? "pm" : "am";
      const h12 = h24 % 12 || 12;
      formattedTitle = `${cleanTitle} · ${h12}:${mins} ${suffix}`;
    }

    addCalendarEvent(formattedTitle, dayOfMonth, "slate", { year, month });
    trackEvent("capture_created", { source: "unified_event" });
    setSmartCapture("");
    setEventTitleDraft("");
    setEventTimeDraft("");
    setEventPopoverOpen(false);
    noteAddBarUse();
    setSmartRouteBadge(`Added to Calendar (${eventDateDraft})`);
    setTimeout(() => setSmartRouteBadge(null), 2600);
  };

  const setQuickEventDateOffset = (daysOffset: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    setEventDateDraft(d.toISOString().slice(0, 10));
  };

  const handleSmartCapture = (e: React.FormEvent) => {
    e.preventDefault();
    submitCapture("auto");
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

  // Sign-up nudge (Phase 7): only when cloud sync works, so "see them on your phone" is true
  const showSignupNudge =
    !user &&
    !signupPromptDismissed &&
    isSupabaseConfigured() &&
    state.tasks.some((t) => t.status === "done");
  useEffect(() => {
    if (showSignupNudge) trackEvent("signup_nudge_shown");
  }, [showSignupNudge]);

  // Signature moment trigger: this tick finishes the last open top task of the day
  const checkGoalCompletion = (id: string) => {
    const target = anchors.find((a) => a.id === id);
    if (target && target.status === "todo" && doneAnchorsCount + 1 >= dailyTarget) {
      setUntangleKey((k) => k + 1);
    }
  };

  // M2: schedule rows get the same check pop as top tasks
  const handleRowToggle = (id: string, e: React.MouseEvent<HTMLButtonElement>) => {
    checkGoalCompletion(id);
    toggleTaskStatus(id);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const check = e.currentTarget.querySelector(".row-check");
    if (check) gsap.fromTo(check, { scale: 0.7 }, { scale: 1, duration: 0.3, ease: "back.out(2.2)" });
  };

  // Signature moment: the wavy thread draws in, then straightens into one line
  useEffect(() => {
    const path = threadRef.current;
    const clip = threadClipRef.current;
    if (!untangleKey || !path || !clip) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Clip-path reveal (not stroke dashes: dashes break with non-scaling strokes)
    const tl = gsap.timeline();
    tl.set(path, { attr: { d: THREAD_WAVY } })
      .fromTo(clip, { attr: { width: 0 } }, { attr: { width: 108 }, duration: 0.5, ease: "power2.out" })
      .to(path, { attr: { d: THREAD_STRAIGHT }, duration: 0.45, ease: "sine.inOut" });
    return () => {
      tl.kill();
    };
  }, [untangleKey]);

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

  const submitAnchorDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!anchorDraft.trim()) return;
    flashTask(addTask(anchorDraft, { isAnchor: true }));
    trackEvent("capture_created", { source: "top_task" });
    setAnchorDraft("");
    setIsAddingAnchor(false);
  };

  // "+ Add top task" opens a field to type the task (no placeholder task to edit later)
  const renderAnchorComposer = () =>
    isAddingAnchor ? (
      <form onSubmit={submitAnchorDraft} className="flex w-full items-center gap-1.5">
        <input
          autoFocus
          type="text"
          value={anchorDraft}
          onChange={(e) => setAnchorDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setAnchorDraft("");
              setIsAddingAnchor(false);
            }
          }}
          placeholder="Type your top task"
          aria-label="New top task"
          className="h-9 min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-sm focus:border-[var(--text-primary)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!anchorDraft.trim()}
          className="btn-tactile h-9 shrink-0 rounded-full bg-[var(--text-primary)] px-3.5 text-xs font-medium text-[var(--bg-canvas)] disabled:opacity-40"
        >
          Add
        </button>
      </form>
    ) : (
      <button
        type="button"
        onClick={() => setIsAddingAnchor(true)}
        className="btn-tactile shrink-0 rounded-full bg-[var(--text-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
      >
        + Add top task
      </button>
    );

  // Active days card: beside the hero on desktop, after the schedule on phone
  // Extra cards under the bento grid share one full row, so it never leaves a hole
  const showMoneyCard = state.settings.activePacks.includes("money");
  const showEveningCard = hour >= 17 || isClosedToday;
  const extraSpan = showMoneyCard && showEveningCard ? "lg:col-span-6" : "lg:col-span-12";

  const renderActiveDays = (extraClass: string) => (
    <div className={`bento-card flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-7 ${extraClass}`}>
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-sm font-semibold">Active days this week</h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)] text-pretty">
            A day is active when you finish a task or a habit.
          </p>
        </div>
        <p className="shrink-0 whitespace-nowrap text-right leading-none">
          <span className="text-2xl font-semibold tabular-nums">{activeDaysCount}</span>
          <span className="text-sm font-medium text-[var(--text-secondary)] tabular-nums">/7</span>
          <span className="mt-1 block text-xs text-[var(--text-secondary)]">days</span>
        </p>
      </div>

      <RiverStonesGraphic days={stones} labels={WEEK_DAYS} />

      <div className="mt-2 border-t border-[var(--border-hairline)] pt-3">
        <div className="mb-1 flex items-center justify-between text-xs text-[var(--text-secondary)]">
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
          color="var(--text-primary)"
          height={54}
        />
      </div>

      <div className="mt-2 flex items-center justify-between text-xs text-[var(--text-secondary)]">
        <span>A missed day does not reset your count.</span>
        <button
          type="button"
          onClick={() => setActiveTab("path")}
          className="hit-44 shrink-0 whitespace-nowrap font-medium text-[var(--text-primary)] hover:underline"
        >
          Open Path →
        </button>
      </div>
    </div>
  );

  return (
    <div
      ref={containerRef}
      className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 pb-[calc(env(safe-area-inset-bottom)+9rem)] sm:px-6 md:max-w-none md:pt-3 md:pr-3 md:pb-14 md:pl-0"
    >
      {/* HERO: greeting, top tasks, add bar (the practical job first) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="bento-card rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-7 lg:col-span-8 lg:row-start-1">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <h1 className="font-display font-medium text-2xl tracking-tight text-balance sm:text-3xl">
                {timeGreeting},{" "}
                {user?.name && (!state.settings.name || state.settings.name === "Alex")
                  ? user.name
                  : state.settings.name || user?.name || "friend"}
              </h1>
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
            </div>
            {dailyGoalReached ? (
              <svg
                viewBox="0 0 100 6"
                preserveAspectRatio="none"
                className="block h-1.5 w-full overflow-visible"
                role="img"
                aria-label={`Top tasks done: ${doneAnchorsCount} of ${dailyTarget}`}
              >
                <defs>
                  <clipPath id="untangle-thread-clip">
                    <rect ref={threadClipRef} x={-4} y={-4} width={108} height={14} />
                  </clipPath>
                </defs>
                <path
                  ref={threadRef}
                  d={THREAD_STRAIGHT}
                  clipPath="url(#untangle-thread-clip)"
                  fill="none"
                  stroke="var(--accent-sage)"
                  strokeWidth={6}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            ) : (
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
            )}
          </div>

          {carriedNote && (
            <div className="animate-panel-in mt-5 flex flex-col gap-3 rounded-2xl border border-[var(--accent-ochre)]/40 bg-[var(--accent-ochre)]/10 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-[var(--text-primary)] text-pretty">
                <span className="text-[var(--text-secondary)]">From last night: </span>
                {carriedNote}
              </p>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const canBeTop = anchors.length < 3;
                    flashTask(addTask(carriedNote, { isAnchor: canBeTop }));
                    trackEvent("capture_created", { source: "carried_note" });
                    resolveCarriedNote();
                  }}
                  className="btn-tactile hit-44 rounded-full bg-[var(--text-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
                >
                  {anchors.length < 3 ? "Make it a top task" : "Add to today"}
                </button>
                <button
                  type="button"
                  onClick={resolveCarriedNote}
                  className="btn-tactile hit-44 rounded-full px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  Remove
                </button>
              </div>
            </div>
          )}

          {/* Top 3 task cards */}
          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {anchors.length === 0 ? (
              <div className="col-span-full flex flex-col items-start justify-between gap-3 rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4 sm:flex-row sm:items-center">
                <p className="text-sm text-[var(--text-secondary)] text-pretty">
                  What is the 1 task that makes today a good day? Add it here. You can add 2 more.
                </p>
                {renderAnchorComposer()}
              </div>
            ) : (
              anchors.map((anchor) => {
                const done = anchor.status === "done";
                const isUpNext = !done && anchor.id === nextAnchorId;
                const isDragging = draggingAnchorId === anchor.id;
                const isDropTarget = dragOverAnchorId === anchor.id;
                return (
                  <div
                    key={anchor.id}
                    role="button"
                    tabIndex={0}
                    draggable
                    onClick={(e) => handleAnchorToggle(anchor.id, e)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleAnchorToggle(anchor.id, e as unknown as React.MouseEvent<HTMLElement>);
                      }
                    }}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", anchor.id);
                      e.dataTransfer.effectAllowed = "move";
                      setDraggingAnchorId(anchor.id);
                    }}
                    onDragOver={(e) => {
                      if (draggingAnchorId && draggingAnchorId !== anchor.id) {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                        setDragOverAnchorId(anchor.id);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverAnchorId === anchor.id) setDragOverAnchorId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const dragId = draggingAnchorId || e.dataTransfer.getData("text/plain");
                      if (dragId && dragId !== anchor.id) {
                        reorderTask(dragId, anchor.id);
                      }
                      setDraggingAnchorId(null);
                      setDragOverAnchorId(null);
                    }}
                    onDragEnd={() => {
                      setDraggingAnchorId(null);
                      setDragOverAnchorId(null);
                    }}
                    className={`btn-tactile card-interactive group flex cursor-grab flex-col justify-between rounded-2xl border p-3.5 text-left transition-[background-color,border-color,opacity,transform] duration-200 active:cursor-grabbing ${
                      isDragging
                        ? "opacity-45"
                        : isDropTarget
                        ? "border-[var(--accent-terracotta)] bg-[var(--bg-surface)] ring-2 ring-[var(--accent-terracotta)]/40"
                        : flashId === anchor.id
                        ? "border-[var(--accent-sage)]/60 bg-[var(--accent-sage)]/12"
                        : done
                        ? "border-[var(--accent-sage)]/50 bg-[var(--accent-sage)]/12"
                        : isUpNext
                        ? "border-[var(--accent-terracotta)]/70 bg-[var(--bg-surface)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 hover:border-[var(--accent-terracotta)]/60"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span
                        aria-hidden="true"
                        className="inline-flex items-center text-[var(--text-secondary)]/45 transition-colors group-hover:text-[var(--text-secondary)]"
                      >
                        <GripVertical className="size-3.5" />
                      </span>
                      <span
                        className={`anchor-check-badge flex size-5 items-center justify-center rounded-full border ${
                          done
                            ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-[var(--on-sage)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                        }`}
                      >
                        {done && <Check className="size-3" />}
                      </span>
                    </div>
                    <p
                      className={`mt-2.5 text-base font-medium leading-snug line-clamp-2 ${
                        done ? "line-through text-[var(--text-secondary)]" : ""
                      }`}
                    >
                      {anchor.title}
                    </p>
                  </div>
                );
              })
            )}
            {anchors.length > 0 && anchors.length < 3 && (
              <div className="flex items-center justify-center rounded-2xl border border-dashed border-[var(--border-hairline)] p-3.5">
                {renderAnchorComposer()}
              </div>
            )}
          </div>

          {/* Add bar: type once, click where it goes */}
          <div className="mt-5">
            <form
              onSubmit={handleSmartCapture}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 pl-4 focus-within:border-[var(--text-primary)]"
            >
              <input
                ref={smartCaptureRef}
                type="text"
                value={smartCapture}
                onChange={(e) => setSmartCapture(e.target.value)}
                placeholder="Write a task, reminder, note, or event..."
                className="min-w-[180px] flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
              />
              {smartRouteBadge && (
                <span className="rounded-full bg-[var(--accent-sage)]/15 px-2.5 py-1 text-xs font-medium text-[var(--accent-sage)]">
                  {smartRouteBadge}
                </span>
              )}
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    { id: "schedule", label: "Schedule", icon: Clock },
                    { id: "reminder", label: "Reminder", icon: Bell },
                    { id: "dump", label: "Dump", icon: Inbox },
                    { id: "event", label: "Event", icon: Calendar },
                  ] as const
                ).map(({ id, label, icon: Icon }) => {
                  const hasText = Boolean(smartCapture.trim());
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => (id === "event" ? openEventComposer() : submitCapture(id))}
                      aria-expanded={id === "event" ? eventPopoverOpen : undefined}
                      className={`btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium transition-colors ${
                        id === "event" && eventPopoverOpen
                          ? "border-[var(--text-primary)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                          : hasText
                            ? "text-[var(--text-primary)] hover:border-[var(--text-primary)]/40 hover:bg-[var(--bg-subtle)]"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <Icon className="size-3" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </form>

            {/* Inline Event Date & Time Picker */}
            {eventPopoverOpen && (
              <form
                onSubmit={handleConfirmEvent}
                className="animate-panel-in mt-2.5 space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Schedule event
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: "Today", offset: 0 },
                      { label: "Tomorrow", offset: 1 },
                      { label: "Next week", offset: 7 },
                    ].map((preset) => {
                      const d = new Date();
                      d.setDate(d.getDate() + preset.offset);
                      const iso = d.toISOString().slice(0, 10);
                      const active = eventDateDraft === iso;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setQuickEventDateOffset(preset.offset)}
                          className={`btn-tactile rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                            active
                              ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                              : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  <input
                    type="text"
                    autoFocus={!smartCapture.trim()}
                    value={eventTitleDraft}
                    onChange={(e) => setEventTitleDraft(e.target.value)}
                    placeholder="Event title (e.g., Dentist, Midterm)..."
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none sm:col-span-6"
                    required
                  />
                  <input
                    type="date"
                    value={eventDateDraft}
                    onChange={(e) => setEventDateDraft(e.target.value)}
                    aria-label="Event date"
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] tabular-nums focus:border-[var(--text-primary)] focus:outline-none sm:col-span-3"
                    required
                  />
                  <input
                    type="time"
                    value={eventTimeDraft}
                    onChange={(e) => setEventTimeDraft(e.target.value)}
                    aria-label="Event time (optional)"
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] tabular-nums focus:border-[var(--text-primary)] focus:outline-none sm:col-span-3"
                  />
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEventPopoverOpen(false)}
                    className="rounded-full px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!eventTitleDraft.trim()}
                    className="btn-tactile rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)] disabled:opacity-40"
                  >
                    Add to Calendar
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Post-First-Win Sign-Up Nudge for Guest Users */}
          {showSignupNudge && (
            <div className="animate-panel-in mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--accent-sage)]/35 bg-[var(--accent-sage)]/10 px-4 py-3 text-xs">
              <div className="space-y-0.5">
                <p className="font-semibold text-[var(--text-primary)]">
                  You did your first top task. Keep it safe.
                </p>
                <p className="text-xs text-[var(--text-secondary)] text-pretty">
                  Now your tasks are only in this browser. Log in to keep them and see them on your phone and laptop.
                </p>
                <p className="text-xs text-[var(--text-secondary)] text-pretty">
                  If your account already has tasks, those tasks show instead.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    trackEvent("signup_nudge_clicked", { method: "google" });
                    void loginWithGoogle();
                  }}
                  className="btn-tactile rounded-full bg-[var(--text-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
                >
                  Continue with Google
                </button>
                <Link
                  href="/signup"
                  onClick={() => trackEvent("signup_nudge_clicked", { method: "email" })}
                  className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  Use email
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    trackEvent("signup_nudge_dismissed");
                    localStorage.setItem("untangle_signup_nudge_dismissed_v1", "1");
                    setSignupPromptDismissed(true);
                  }}
                  className="btn-tactile hit-44 rounded-full px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  Not now
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Customizable dark widget hub (defaults to Days/Year Pie Chart) */}
        <TodayRightWidget
          doneAnchorsCount={doneAnchorsCount}
          dailyTarget={dailyTarget}
          anchorsCount={anchors.length}
          dayTasksCount={dayTasks.length}
          activeDaysCount={activeDaysCount}
          onAddTopTask={() => setIsAddingAnchor(true)}
          setActiveTab={setActiveTab}
        />
          {/* WEEKLY STRIP: fills the width under the greeting */}
          <div className="bento-card lg:col-span-8 lg:row-start-2">
          <div className="flex w-full items-center gap-1.5 overflow-x-auto rounded-full border border-[var(--border-hairline)]/60 bg-[var(--bg-surface)]/80 p-1.5">
            {WEEK_DAYS.map((day, idx) => {
              const active = selectedDay === idx;
              const isTodayPill = idx === todayWeekIdx;
              const showTodayHint = isTodayPill && (isTodayHovered || active);
              const dateNum = weekDates[idx]?.getDate() ?? idx + 1;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDayIndex(idx)}
                  onMouseEnter={() => isTodayPill && setIsTodayHovered(true)}
                  onMouseLeave={() => isTodayPill && setIsTodayHovered(false)}
                  onFocus={() => isTodayPill && setIsTodayHovered(true)}
                  onBlur={() => isTodayPill && setIsTodayHovered(false)}
                  aria-pressed={active}
                  aria-label={isTodayPill ? `Today, ${day} ${dateNum}` : `${day} ${dateNum}`}
                  className="rail-pill-btn relative grid flex-1 shrink-0 place-items-center px-3.5 py-2 text-xs font-medium whitespace-nowrap tabular-nums"
                >
                  {isTodayPill ? (
                    <>
                      <span
                        className={`col-start-1 row-start-1 inline-flex items-center font-semibold transition-all duration-200 ease-[var(--ease-out)] ${
                          showTodayHint ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0"
                        }`}
                      >
                        <span>Today</span>
                      </span>
                      <span
                        className={`col-start-1 row-start-1 inline-flex items-center gap-1.5 transition-all duration-200 ease-[var(--ease-out)] ${
                          showTodayHint ? "translate-y-1 opacity-0" : "translate-y-0 opacity-100"
                        }`}
                      >
                        <span className="size-1.5 rounded-full bg-[var(--accent-lime)]" aria-hidden="true" />
                        <span>{day} {dateNum}</span>
                      </span>
                    </>
                  ) : (
                    <span>{day} {dateNum}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* MAIN GRID: schedule, energy, what is next */}
      <div className="grid grid-cols-1 gap-5 lg:grid-flow-row-dense lg:grid-cols-12">
        {/* COLUMN 1: Schedule */}
        {/* COLUMN 1: Schedule */}
        <section id="today-schedule" className="scroll-mt-6 bento-card lg:col-span-5 lg:row-span-2 flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6">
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
                    color: "color-mix(in srgb, var(--accent-slate) 40%, var(--bg-surface))",
                  },
                  {
                    label: "Afternoon",
                    value: dayTasks.filter((t) => t.timeBlock === "afternoon").length,
                    color: "color-mix(in srgb, var(--accent-slate) 70%, var(--bg-surface))",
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
                  {yesterdayTasks.length} {yesterdayTasks.length === 1 ? "task" : "tasks"} from yesterday {yesterdayTasks.length === 1 ? "is" : "are"} not done. Move {yesterdayTasks.length === 1 ? "it" : "them"} to today or remove {yesterdayTasks.length === 1 ? "it" : "them"}.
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
                          className="btn-tactile rounded-full bg-[var(--text-primary)] px-2.5 py-1 text-xs font-medium text-[var(--bg-canvas)]"
                        >
                          Move to today
                        </button>
                        <button
                          type="button"
                          onClick={() => letGoYesterdayTask(yt.id)}
                          className="btn-tactile rounded-full px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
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
              const isDropTarget = dragOverBlock === block && draggingTaskId !== null;
              return (
                <div
                  key={block}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (dragOverBlock !== block) setDragOverBlock(block);
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setDragOverBlock((curr) => (curr === block ? null : curr));
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const droppedId = e.dataTransfer.getData("text/plain") || draggingTaskId;
                    if (droppedId) {
                      moveTaskTimeBlock(droppedId, block);
                      flashTask(droppedId);
                    }
                    setDraggingTaskId(null);
                    setDragOverBlock(null);
                  }}
                  className={`space-y-1.5 rounded-xl transition-colors ${
                    isDropTarget
                      ? "-mx-2 bg-[var(--accent-slate)]/10 px-2 py-1.5 ring-1 ring-dashed ring-[var(--accent-slate)]/60"
                      : ""
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 text-xs font-medium text-[var(--text-secondary)]">
                    <span className="capitalize">{block}</span>
                    <span className="text-xs font-normal tabular-nums text-[var(--text-secondary)]">
                      {BLOCK_HOURS[block]}
                    </span>
                  </div>
                  {blockTasks.length === 0 ? (
                    <p className="px-1 py-1 text-xs text-[var(--text-secondary)]">
                      {isDropTarget ? `Drop to move to ${block}` : "No tasks"}
                    </p>
                  ) : (
                    <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
                      {blockTasks.map((task) => {
                        const done = task.status === "done";
                        const dimmed = energy === "low" && !task.isAnchor;
                        const isDragging = draggingTaskId === task.id;
                        return (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData("text/plain", task.id);
                              e.dataTransfer.effectAllowed = "move";
                              setDraggingTaskId(task.id);
                            }}
                            onDragEnd={() => {
                              setDraggingTaskId(null);
                              setDragOverBlock(null);
                            }}
                            className={`group -mx-2 flex cursor-grab items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm transition-[opacity,background-color] duration-700 active:cursor-grabbing ${
                              flashId === task.id
                                ? "bg-[var(--accent-sage)]/15"
                                : "hover:bg-[var(--bg-subtle)]/60"
                            } ${isDragging ? "opacity-40" : dimmed ? "opacity-40" : "opacity-100"}`}
                          >
                            <span
                              aria-hidden="true"
                              className="hidden shrink-0 text-[var(--text-secondary)]/40 transition-opacity group-hover:text-[var(--text-secondary)] sm:inline-flex"
                            >
                              <GripVertical className="size-3.5" />
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleRowToggle(task.id, e)}
                              className="flex min-w-0 flex-1 items-center gap-2.5 self-stretch text-left"
                            >
                              <span
                                className={`row-check flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 ${
                                  done
                                    ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-[var(--on-sage)]"
                                    : "border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                                }`}
                              >
                                {done && <Check className="size-2.5" />}
                              </span>
                              <span
                                className={`truncate transition-colors duration-150 ${
                                  done ? "line-through text-[var(--text-secondary)]" : ""
                                }`}
                              >
                                {task.title}
                              </span>
                            </button>

                            <div className="flex shrink-0 items-center md:gap-2">
                              {task.timestamp && (
                                <span className="mr-1 text-xs text-[var(--text-secondary)] tabular-nums">
                                  {task.timestamp}
                                </span>
                              )}
                              {(() => {
                                // Max 3 top tasks: the star is off when the day is full
                                const anchorFull = !task.isAnchor && anchors.length >= 3;
                                const starLabel = task.isAnchor
                                  ? "Remove from top tasks"
                                  : anchorFull
                                  ? "You have 3 top tasks. Remove 1 first."
                                  : "Make top task";
                                return (
                                  <button
                                    type="button"
                                    onClick={() => toggleTaskAnchor(task.id)}
                                    disabled={anchorFull}
                                    title={starLabel}
                                    aria-label={starLabel}
                                    className={`flex size-11 items-center justify-center rounded-full transition-colors md:size-8 hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:bg-transparent ${
                                      task.isAnchor
                                        ? "text-[var(--accent-terracotta)]"
                                        : "text-[var(--text-secondary)] opacity-60 hover:opacity-100"
                                    }`}
                                  >
                                    <Star
                                      className="size-3.5"
                                      fill={task.isAnchor ? "currentColor" : "none"}
                                    />
                                  </button>
                                );
                              })()}
                              <button
                                type="button"
                                onClick={() => deleteTask(task.id)}
                                aria-label={`Delete ${task.title}`}
                                title="Delete task"
                                className="flex size-11 items-center justify-center rounded-full text-[var(--text-secondary)] opacity-60 md:size-8 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] hover:opacity-100"
                              >
                                <X className="size-3.5" />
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
                placeholder="New task"
                className="h-8 min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm focus:border-[var(--text-primary)] focus:outline-none"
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
                disabled={!newTaskTitle.trim()}
                className="btn-tactile hit-44 flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--text-primary)] text-[var(--bg-canvas)] transition-opacity disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Plus className="size-3.5" />
              </button>
            </form>

            {/* Inline Event Date & Time Picker */}
            {eventPopoverOpen && (
              <form
                onSubmit={handleConfirmEvent}
                className="animate-panel-in mt-2.5 space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Schedule event
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: "Today", offset: 0 },
                      { label: "Tomorrow", offset: 1 },
                      { label: "Next week", offset: 7 },
                    ].map((preset) => {
                      const d = new Date();
                      d.setDate(d.getDate() + preset.offset);
                      const iso = d.toISOString().slice(0, 10);
                      const active = eventDateDraft === iso;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setQuickEventDateOffset(preset.offset)}
                          className={`btn-tactile rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                            active
                              ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                              : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  <input
                    type="text"
                    autoFocus={!smartCapture.trim()}
                    value={eventTitleDraft}
                    onChange={(e) => setEventTitleDraft(e.target.value)}
                    placeholder="Event title (e.g., Dentist, Midterm)..."
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none sm:col-span-6"
                    required
                  />
                  <input
                    type="date"
                    value={eventDateDraft}
                    onChange={(e) => setEventDateDraft(e.target.value)}
                    aria-label="Event date"
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] tabular-nums focus:border-[var(--text-primary)] focus:outline-none sm:col-span-3"
                    required
                  />
                  <input
                    type="time"
                    value={eventTimeDraft}
                    onChange={(e) => setEventTimeDraft(e.target.value)}
                    aria-label="Event time (optional)"
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] tabular-nums focus:border-[var(--text-primary)] focus:outline-none sm:col-span-3"
                  />
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEventPopoverOpen(false)}
                    className="rounded-full px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!eventTitleDraft.trim()}
                    className="btn-tactile rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)] disabled:opacity-40"
                  >
                    Add to Calendar
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="mt-5 border-t border-[var(--border-hairline)] pt-3">
            <button
              type="button"
              onClick={() => {
                const count = rollOverRemainingToday();
                // Success feedback (with Undo) comes from the app's undo toast
                if (count === 0) {
                  setRolloverToast("All tasks are done. Nothing to move.");
                  setTimeout(() => setRolloverToast(null), 2400);
                }
              }}
              className="btn-tactile hit-44 -ml-2 inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <RotateCw className="size-3.5 shrink-0" />
              <span>
                {rolloverToast ||
                  (selectedDay === 6
                    ? "Save tasks that are not done to Dump"
                    : "Move tasks that are not done to the next day")}
              </span>
            </button>
          </div>
        </section>

        {/* COLUMN 2: Energy Check-In (compact width) + Reminders right below */}
        <section className="flex flex-col gap-5 lg:col-span-3 lg:row-span-2">
          {(() => {
            const committedEnergyLevel =
              state.settings.energyLevel ??
              (energy === "low" ? 20 : energy === "mid" ? 55 : 90);
            const energyLevel = energyDraft ?? committedEnergyLevel;
            const displayZone: EnergyMode =
              energyLevel <= 33 ? "low" : energyLevel <= 66 ? "mid" : "high";
            const energyLabel =
              displayZone === "low" ? "Low" : displayZone === "mid" ? "Normal" : "High";
            const isDragging = energyDraft !== null;
            const triggerHaptic = (ms: number) => {
              if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
                navigator.vibrate(ms);
              }
            };

            const commitDraft = () => {
              if (energyDraft === null) return;
              const val = energyDraft;
              setEnergyDraft(null);
              if (val !== committedEnergyLevel) {
                setEnergyLevel(val);
              }
            };

            return (
              <div className="bento-card card-lime rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold">Your energy level</h2>
                    <p className="mt-1 text-xs text-[var(--text-secondary)] text-pretty">
                      Slide to set your energy from 0–100%.
                      <span className="hidden md:inline"> Shortcut: E.</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-center gap-0.5 text-[var(--text-primary)]">
                    <EnergyFigureIllustration level={displayZone} className="size-9" />
                    <span className="text-[11px] font-semibold tabular-nums opacity-80">
                      {energyLevel}%
                    </span>
                  </div>
                </div>

                {/* Smooth 120fps GPU-composited 0–100% Energy Scrubber */}
                <div className="mt-3 px-2.5">
                  <div className="relative flex h-8 touch-none items-center">
                    <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--text-primary)]/12">
                      <div
                        className={`h-full w-full origin-left rounded-full bg-[var(--energy-pill-bg)] ${
                          isDragging ? "" : "transition-transform duration-200 ease-[var(--ease-out)]"
                        }`}
                        style={{
                          transform: `scaleX(${Math.max(0.03, energyLevel / 100)})`,
                        }}
                      />
                    </div>
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-1/2 -ml-2.5 flex size-5 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--energy-pill-bg)] text-[var(--energy-pill-text)] ring-2 ring-[var(--bg-surface)] ${
                        isDragging
                          ? "scale-110"
                          : "transition-[left,transform] duration-200 ease-[var(--ease-out)]"
                      }`}
                      style={{
                        left: `${energyLevel}%`,
                      }}
                    >
                      <span className="size-1.5 rounded-full bg-current" />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={energyLevel}
                      onPointerDown={() => setEnergyDraft(committedEnergyLevel)}
                      onChange={(e) => {
                        const nextVal = Number(e.target.value);
                        const nextZone: EnergyMode =
                          nextVal <= 33 ? "low" : nextVal <= 66 ? "mid" : "high";
                        if (nextZone !== displayZone) {
                          triggerHaptic(14);
                        } else if (Math.floor(nextVal / 10) !== Math.floor(energyLevel / 10)) {
                          triggerHaptic(6);
                        }
                        setEnergyDraft(nextVal);
                      }}
                      onPointerUp={commitDraft}
                      onPointerCancel={commitDraft}
                      onBlur={commitDraft}
                      onKeyUp={commitDraft}
                      aria-label="Your energy level percentage"
                      aria-valuetext={`${energyLevel}% (${energyLabel})`}
                      className="absolute -inset-x-2.5 inset-y-0 h-full w-[calc(100%+1.25rem)] cursor-pointer opacity-0"
                    />
                  </div>
                </div>

                {energy === "low" && (lowEnergyAnchor || lowEnergyRituals.length > 0) && (
                  <div className="mt-3.5 space-y-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                    <div className="text-xs font-medium text-[var(--text-secondary)]">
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
                                ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-[var(--on-sage)]"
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
            );
          })()}

          {/* Reminders card right below Energy check-in */}
          <div className="bento-card flex-1 rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-5">
            <h2 className="text-sm font-semibold">Reminders</h2>
            <div className="mt-2.5 space-y-1.5">
              {state.reminders.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  Pin quick reminders here so they stay in sight.
                </p>
              ) : (
                state.reminders.map((r) => (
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
                            ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-[var(--on-sage)]"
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
                ))
              )}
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
                placeholder="Add a reminder"
                aria-label="Add a reminder (press Enter)"
                className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs focus:border-[var(--text-primary)] focus:outline-none"
              />
            </form>

            {/* Inline Event Date & Time Picker */}
            {eventPopoverOpen && (
              <form
                onSubmit={handleConfirmEvent}
                className="animate-panel-in mt-2.5 space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Schedule event
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: "Today", offset: 0 },
                      { label: "Tomorrow", offset: 1 },
                      { label: "Next week", offset: 7 },
                    ].map((preset) => {
                      const d = new Date();
                      d.setDate(d.getDate() + preset.offset);
                      const iso = d.toISOString().slice(0, 10);
                      const active = eventDateDraft === iso;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setQuickEventDateOffset(preset.offset)}
                          className={`btn-tactile rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                            active
                              ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                              : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  <input
                    type="text"
                    autoFocus={!smartCapture.trim()}
                    value={eventTitleDraft}
                    onChange={(e) => setEventTitleDraft(e.target.value)}
                    placeholder="Event title (e.g., Dentist, Midterm)..."
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none sm:col-span-6"
                    required
                  />
                  <input
                    type="date"
                    value={eventDateDraft}
                    onChange={(e) => setEventDateDraft(e.target.value)}
                    aria-label="Event date"
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] tabular-nums focus:border-[var(--text-primary)] focus:outline-none sm:col-span-3"
                    required
                  />
                  <input
                    type="time"
                    value={eventTimeDraft}
                    onChange={(e) => setEventTimeDraft(e.target.value)}
                    aria-label="Event time (optional)"
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] tabular-nums focus:border-[var(--text-primary)] focus:outline-none sm:col-span-3"
                  />
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEventPopoverOpen(false)}
                    className="rounded-full px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!eventTitleDraft.trim()}
                    className="btn-tactile rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)] disabled:opacity-40"
                  >
                    Add to Calendar
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>

        {/* COLUMN 3: Active days (lilac) + next events */}
        <section className="flex flex-col gap-5 lg:col-span-4 lg:row-span-2">
          {renderActiveDays("flex card-lilac")}
          <div className="bento-card flex-1 rounded-3xl border border-[var(--border-hairline)]/75 bg-[var(--bg-surface)] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Next events</h2>
              <button
                type="button"
                onClick={() => setActiveTab("calendar")}
                className="hit-44 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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
        </section>

        {showMoneyCard && (
            <div className={`bento-card ${extraSpan} rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-[0_2px_10px_rgba(20,20,20,0.03)]`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-[var(--accent-terracotta)]" />
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">Money this week</h2>
                </div>
              <button
                type="button"
                onClick={() => setActiveTab("packs")}
                className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                Open Packs →
              </button>
            </div>
            {state.packData.weeklyBudget === 0 && state.packData.expenses.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/75 p-4">
                <p className="text-xs leading-relaxed text-[var(--text-primary)]/75">
                  No budget set yet. Add a weekly or monthly cap in the Packs tab to track spending here.
                </p>
              </div>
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
                      {formatMoney(
                        Math.max(
                          0,
                          state.packData.weeklyBudget -
                            state.packData.expenses.reduce((sum, e) => sum + e.amount, 0)
                        ),
                        state.packData.currency
                      )}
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
                      formatted: formatMoney(
                        state.packData.expenses
                          .filter((e) => e.category === "Food")
                          .reduce((s, e) => s + e.amount, 0),
                        state.packData.currency,
                        { wholeNumbers: true }
                      ),
                    },
                    {
                      label: "Transit",
                      value: state.packData.expenses
                        .filter((e) => e.category === "Transit")
                        .reduce((s, e) => s + e.amount, 0),
                      color: "var(--accent-slate)",
                      formatted: formatMoney(
                        state.packData.expenses
                          .filter((e) => e.category === "Transit")
                          .reduce((s, e) => s + e.amount, 0),
                        state.packData.currency,
                        { wholeNumbers: true }
                      ),
                    },
                    {
                      label: "Bills",
                      value: state.packData.expenses
                        .filter((e) => e.category === "Bills")
                        .reduce((s, e) => s + e.amount, 0),
                      color: "var(--accent-ochre)",
                      formatted: formatMoney(
                        state.packData.expenses
                          .filter((e) => e.category === "Bills")
                          .reduce((s, e) => s + e.amount, 0),
                        state.packData.currency,
                        { wholeNumbers: true }
                      ),
                    },
                    {
                      label: "Fun",
                      value: state.packData.expenses
                        .filter((e) => e.category === "Fun")
                        .reduce((s, e) => s + e.amount, 0),
                      color: "var(--accent-sage)",
                      formatted: formatMoney(
                        state.packData.expenses
                          .filter((e) => e.category === "Fun")
                          .reduce((s, e) => s + e.amount, 0),
                        state.packData.currency,
                        { wholeNumbers: true }
                      ),
                    },
                  ]}
                />
              </div>
            )}
            </div>
          )}
          {showEveningCard && (
            <div className={`bento-card ${extraSpan} rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-[0_2px_10px_rgba(20,20,20,0.03)]`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex size-6 items-center justify-center rounded-full bg-[var(--accent-ochre)]/18 text-[var(--accent-ochre)]">
                    <MoonStar className="size-3.5" />
                  </span>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">End your day</h2>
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
              <div className="animate-panel-in mt-3 space-y-2 rounded-2xl border border-[var(--accent-sage)]/35 bg-[var(--accent-sage)]/10 p-3.5">
                <p className="text-xs font-medium text-[var(--text-primary)]">
                  Done today: {state.dailyClosure?.winNote}
                </p>
                {state.dailyClosure?.letGoNote && (
                  <p className="text-xs text-[var(--text-secondary)]">
                    For tomorrow: {state.dailyClosure.letGoNote}
                  </p>
                )}
                <p className="text-xs text-[var(--text-secondary)]">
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
                  className="w-full rounded-xl border border-[var(--text-primary)]/15 bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--text-primary)] focus:outline-none"
                />
                <input
                  type="text"
                  value={closureLetGo}
                  onChange={(e) => setClosureLetGo(e.target.value)}
                  placeholder="Write 1 thing for tomorrow (optional)"
                  className="w-full rounded-xl border border-[var(--text-primary)]/15 bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--text-primary)] focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!closureWin.trim()}
                    title={closureWin.trim() ? undefined : "Write 1 thing you did today first"}
                    className="btn-tactile hit-44 rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)] disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    End my day
                  </button>
                </div>
              </form>
            )}
            </div>
          )}
      </div>

      {/* MORE FOR TODAY: secondary cards, grouped below the main work */}
      <section aria-labelledby="more-for-today" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="more-for-today" className="text-sm font-semibold text-[var(--text-secondary)]">
            More for today
          </h2>
      {(!state.settings.unlockedCalendar || !state.settings.unlockedPacks) && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
          <span>Turn on more tabs:</span>
          {!state.settings.unlockedCalendar && (
            <button
              type="button"
              onClick={() => toggleFeatureUnlock("calendar")}
              className="btn-tactile hit-44 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              + Calendar tab
            </button>
          )}
          {!state.settings.unlockedPacks && (
            <button
              type="button"
              onClick={() => toggleFeatureUnlock("packs")}
              className="btn-tactile hit-44 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              + Packs tab
            </button>
          )}
        </div>
      )}
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div
          className={`bento-card rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-[0_2px_10px_rgba(20,20,20,0.03)] transition-opacity ${
            energy === "low" ? "opacity-65" : "opacity-100"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-[var(--accent-sage)]" />
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Habits this week</h2>
            </div>
            {state.habits.length > 0 && (
              <span className="rounded-full bg-[var(--accent-sage)]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-sage)] tabular-nums">
                {state.habits.reduce((s, h) => s + h.weeklyLog.filter(Boolean).length, 0)}/
                {state.habits.length * 7}
              </span>
            )}
          </div>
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
                  <span className="truncate text-xs font-medium text-[var(--text-primary)]">{habit.title}</span>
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
                            : "border-[var(--text-primary)]/20 bg-[var(--bg-canvas)] hover:border-[var(--text-primary)]/40"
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
              <div className="mb-1 flex items-center justify-between text-xs text-[var(--text-secondary)]">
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

        <div className="bento-card rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-[0_2px_10px_rgba(20,20,20,0.03)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-[var(--accent-slate)]" />
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Note</h2>
            </div>
            {noteSavedToast ? (
              <span className="text-xs font-medium text-[var(--accent-sage)]">Saved to the Dump tab</span>
            ) : (
              <span className="rounded-full bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                Goes to Dump
              </span>
            )}
          </div>
          <textarea
            rows={2}
            value={quickNote}
            onChange={(e) => setQuickNote(e.target.value)}
            placeholder="Write a note. It goes to the Dump tab."
            className="mt-2.5 w-full rounded-xl border border-[var(--text-primary)]/15 bg-[var(--bg-canvas)] p-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--text-primary)] focus:outline-none"
          />
          <div className="mt-2.5 flex justify-end">
            <button
              type="button"
              onClick={handleSaveQuickNote}
              disabled={!quickNote.trim()}
              className="btn-tactile hit-44 rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)] disabled:cursor-not-allowed disabled:opacity-55"
            >
              Save note
            </button>
          </div>
        </div>
        </div>
      </section>
    </div>
  );
}
