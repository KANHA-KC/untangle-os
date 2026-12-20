"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  BellRing,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { StudySandclock } from "@/components/StudySandclock";
import { useUntangle } from "@/context/UntangleContext";
import { DEFAULT_CURRENCY, formatMoney, isCurrencyCode } from "@/lib/currency";
import { computePmosInsights, getTodayIso } from "@/lib/pmosAnalytics";
import { isSoundEnabled, playFeedback, setSoundEnabled, unlockAudio } from "@/lib/soundEngine";
import { NavTab } from "@/types/untangle";

type WidgetMode =
  | "year"
  | "month"
  | "week"
  | "day"
  | "packs"
  | "money"
  | "pmos"
  | "study"
  | "meals"
  | "stats";

const WIDGET_STORAGE_KEY = "untangle_today_widget_v2";

interface TodayRightWidgetProps {
  doneAnchorsCount: number;
  dailyTarget: number;
  anchorsCount: number;
  dayTasksCount: number;
  activeDaysCount: number;
  onAddTopTask: () => void;
  setActiveTab: (tab: NavTab) => void;
}

interface WidgetViewModel {
  title: string;
  pct: number;
  centerTop: string;
  centerSub: string;
  note: string;
  color: string;
  actionLabel: string | null;
  onAction?: () => void;
}

type StudyWidgetTab = "timer" | "due" | "ring";

const STUDY_PRESETS = [
  { id: "15", label: "15m", seconds: 15 * 60 },
  { id: "25", label: "25m", seconds: 25 * 60 },
  { id: "50", label: "50m", seconds: 50 * 60 },
  { id: "5", label: "5m break", seconds: 5 * 60 },
] as const;

function formatClock(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds);
  const m = String(Math.floor(safe / 60)).padStart(2, "0");
  const s = String(safe % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export function TodayRightWidget({
  doneAnchorsCount,
  dailyTarget,
  anchorsCount,
  dayTasksCount,
  activeDaysCount,
  onAddTopTask,
  setActiveTab,
}: TodayRightWidgetProps) {
  const { state, addStudyAssignment, deleteStudyAssignment } = useUntangle();
  const [mode, setMode] = useState<WidgetMode>("year");
  const [packSlideIdx, setPackSlideIdx] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const menuRef = useRef<HTMLDivElement>(null);

  // Interactive Study Pack widget state
  const [studyTab, setStudyTab] = useState<StudyWidgetTab>("timer");
  const [studyTotalSec, setStudyTotalSec] = useState(25 * 60);
  const [studyLeftSec, setStudyLeftSec] = useState(25 * 60);
  const [studyRunning, setStudyRunning] = useState(false);
  const [studyFinished, setStudyFinished] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [studyLaps, setStudyLaps] = useState<number[]>([]);
  const [newAssignTitle, setNewAssignTitle] = useState("");
  const [newAssignDays, setNewAssignDays] = useState("2");
  const [customTimerOpen, setCustomTimerOpen] = useState(false);
  const [customMinutes, setCustomMinutes] = useState("30");
  const prevTitleRef = useRef<string | null>(null);
  const studyEndAtRef = useRef<number | null>(null);

  useEffect(() => {
    const syncSound = setTimeout(() => {
      setSoundOn(isSoundEnabled());
    }, 0);
    return () => clearTimeout(syncSound);
  }, []);

  useEffect(() => {
    if (!studyRunning) {
      studyEndAtRef.current = null;
      return;
    }
    studyEndAtRef.current = Date.now() + studyLeftSec * 1000;
    const id = setInterval(() => {
      const target = studyEndAtRef.current;
      if (!target) return;
      const remaining = Math.max(0, Math.ceil((target - Date.now()) / 1000));
      setStudyLeftSec(remaining);
      if (remaining <= 0) {
        studyEndAtRef.current = null;
        setStudyRunning(false);
        setStudyFinished(true);
      }
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studyRunning]);

  // Prominent chime + tab-title alert when the study timer finishes
  useEffect(() => {
    if (!studyFinished) {
      if (prevTitleRef.current !== null && typeof document !== "undefined") {
        document.title = prevTitleRef.current;
        prevTitleRef.current = null;
      }
      return;
    }

    if (typeof document !== "undefined" && prevTitleRef.current === null) {
      prevTitleRef.current = document.title;
      document.title = "Time's up! — Untangle";
    }

    playFeedback("timerEnd");
    let repeats = 0;
    const chimeId = setInterval(() => {
      repeats += 1;
      if (repeats >= 3) {
        clearInterval(chimeId);
        return;
      }
      playFeedback("timerEnd");
    }, 2800);

    return () => {
      clearInterval(chimeId);
    };
  }, [studyFinished]);

  useEffect(() => {
    return () => {
      if (prevTitleRef.current !== null && typeof document !== "undefined") {
        document.title = prevTitleRef.current;
      }
    };
  }, []);

  useEffect(() => {
    const hydrateTimer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(WIDGET_STORAGE_KEY) as WidgetMode | null;
        if (saved) setMode(saved);
      } catch {
        // ignore
      }
    }, 0);
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => {
      clearTimeout(hydrateTimer);
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const selectMode = (next: WidgetMode) => {
    setMode(next);
    setMenuOpen(false);
    try {
      localStorage.setItem(WIDGET_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const timeData = useMemo(() => {
    const year = now.getFullYear();
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    const totalDaysInYear = isLeap ? 366 : 365;
    const startOfYear = new Date(year, 0, 1);
    const dayOfYear =
      Math.floor((now.getTime() - startOfYear.getTime()) / 86_400_000) + 1;
    const yearLeft = totalDaysInYear - dayOfYear;

    const monthIndex = now.getMonth();
    const totalDaysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const dayOfMonth = now.getDate();
    const monthLeft = totalDaysInMonth - dayOfMonth;
    const monthName = now.toLocaleString("en-US", { month: "long" });

    const dayOfWeek = ((now.getDay() + 6) % 7) + 1;
    const weekLeft = 7 - dayOfWeek;

    const hoursPassed = Math.floor(now.getHours() + now.getMinutes() / 60);
    const hoursLeft = 24 - hoursPassed;

    return {
      year: {
        title: `Year ${year}`,
        pct: Math.round((dayOfYear / totalDaysInYear) * 100),
        centerTop: `${dayOfYear}/${totalDaysInYear}`,
        centerSub: "days",
        note: `Day ${dayOfYear} of ${totalDaysInYear}. ${yearLeft} ${yearLeft === 1 ? "day remains" : "days remain"}.`,
        color: "var(--accent-lime)",
      },
      month: {
        title: `${monthName} ${year}`,
        pct: Math.round((dayOfMonth / totalDaysInMonth) * 100),
        centerTop: `${dayOfMonth}/${totalDaysInMonth}`,
        centerSub: "days",
        note: `Day ${dayOfMonth} of ${totalDaysInMonth}. ${monthLeft} ${monthLeft === 1 ? "day remains" : "days remain"}.`,
        color: "var(--accent-lilac)",
      },
      week: {
        title: "This week",
        pct: Math.round((dayOfWeek / 7) * 100),
        centerTop: `${dayOfWeek}/7`,
        centerSub: "days",
        note: `Day ${dayOfWeek} of 7. ${weekLeft} ${weekLeft === 1 ? "day remains" : "days remain"}.`,
        color: "var(--accent-sky)",
      },
      day: {
        title: "Today",
        pct: Math.round((hoursPassed / 24) * 100),
        centerTop: `${hoursPassed}/24`,
        centerSub: "hours",
        note: `${hoursPassed} hours passed. ${hoursLeft} hours remain.`,
        color: "var(--accent-coral)",
      },
    };
  }, [now]);

  // Real per-pack analytics builders (ASD-STE100)
  const packAnalytics = useMemo(() => {
    const todayIso = getTodayIso();
    const openPacks = () => setActiveTab("packs");

    // 1. Money Pack
    const currency = isCurrencyCode(state.packData.currency)
      ? state.packData.currency
      : DEFAULT_CURRENCY;
    const budget = state.packData.weeklyBudget;
    const totalSpent = state.packData.expenses.reduce((sum, e) => sum + e.amount, 0);
    const safeLeft = Math.max(0, budget - totalSpent);
    const moneyPct = budget > 0 ? Math.min(100, Math.round((totalSpent / budget) * 100)) : 0;
    const moneyView: WidgetViewModel = {
      title: "Money pack",
      pct: moneyPct,
      centerTop: budget > 0 ? formatMoney(safeLeft, currency) : "—",
      centerSub: budget > 0 ? "left" : "no limit",
      note:
        budget > 0
          ? `Spent ${formatMoney(totalSpent, currency)} of ${formatMoney(budget, currency)}.`
          : "No limit is set. Open Packs to set one.",
      color: moneyPct > 85 ? "var(--accent-coral)" : "var(--accent-lime)",
      actionLabel: budget > 0 ? "Log expense" : "Set limit",
      onAction: openPacks,
    };

    // 2. Period / Cycle / PMOS Pack
    const starts = state.packData.pmosPeriodStarts ?? [];
    const logs = state.packData.pmosLogs ?? [];
    const pmos = computePmosInsights(starts, logs, todayIso);
    const todayLog = logs.find((l) => l.date === todayIso);

    const periodView: WidgetViewModel = (() => {
      if (pmos.cycleDay === null) {
        return {
          title: "Period tracker",
          pct: todayLog ? todayLog.energy * 20 : 0,
          centerTop: todayLog ? `${todayLog.energy}/5` : "No start",
          centerSub: todayLog ? "energy" : "not set",
          note: todayLog
            ? "Energy logged today. Add your period start day in Packs."
            : "Enter today's energy and period start day in Packs.",
          color: "var(--accent-lilac)",
          actionLabel: "Log in Packs",
          onAction: openPacks,
        };
      }

      const cycleLen = pmos.avgCycleLength ?? 28;
      const pct = Math.min(100, Math.round((pmos.cycleDay / cycleLen) * 100));
      let countdownText = "";
      if (pmos.predictedWindow) {
        const diff = Math.round(
          (new Date(`${pmos.predictedWindow.startIso}T00:00:00`).getTime() -
            new Date(`${todayIso}T00:00:00`).getTime()) /
            86_400_000
        );
        if (diff > 0) {
          countdownText = `Next window in ${diff} ${diff === 1 ? "day" : "days"}.`;
        } else if (diff === 0) {
          countdownText = "Next window starts today.";
        }
      }
      const energyText = todayLog
        ? `Energy ${todayLog.energy}/5 today.`
        : "Enter today's energy in Packs.";

      return {
        title: "Period tracker",
        pct,
        centerTop: `Day ${pmos.cycleDay}`,
        centerSub: `of ${cycleLen}`,
        note: `${energyText}${countdownText ? ` ${countdownText}` : ""}`,
        color: "var(--accent-lilac)",
        actionLabel: todayLog ? "View cycle" : "Log energy",
        onAction: openPacks,
      };
    })();

    // 3. Study Pack
    const assignments = state.packData.studyAssignments;
    const sortedStudy = [...assignments].sort((a, b) => a.dueInDays - b.dueInDays);
    const soonest = sortedStudy[0];
    const urgentCount = assignments.filter((a) => a.dueInDays <= 3).length;
    const studyView: WidgetViewModel = {
      title: "Study pack",
      pct: assignments.length > 0 ? Math.max(15, Math.round((urgentCount / assignments.length) * 100)) : 0,
      centerTop: String(assignments.length),
      centerSub: assignments.length === 1 ? "task due" : "tasks due",
      note: soonest
        ? `Next: ${soonest.title} in ${soonest.dueInDays}d.`
        : "No study tasks are due. Add one in Packs.",
      color: "var(--accent-sky)",
      actionLabel: "Open Study",
      onAction: openPacks,
    };

    // 4. Meals Pack
    const weekdayName = now.toLocaleString("en-US", { weekday: "short" });
    const mealsCount = Object.values(state.packData.mealsByDay).filter((v) => v.trim()).length;
    const todayMeal =
      state.packData.mealsByDay[weekdayName] ||
      state.packData.mealsByDay[now.toLocaleString("en-US", { weekday: "long" })] ||
      "";
    const mealsView: WidgetViewModel = {
      title: "Meals pack",
      pct: Math.round((mealsCount / 7) * 100),
      centerTop: `${mealsCount}/7`,
      centerSub: "days set",
      note: todayMeal
        ? `Today: ${todayMeal}.`
        : "No meal is set for today. Plan meals in Packs.",
      color: "var(--accent-coral)",
      actionLabel: "Plan meals",
      onAction: openPacks,
    };

    // 5. Custom Packs
    const customViews: WidgetViewModel[] = (state.customPacks ?? [])
      .filter((cp) => cp.enabled)
      .map((cp) => {
        const checklist = cp.blocks.find((b) => b.type === "checklist");
        if (checklist && checklist.type === "checklist") {
          const done = checklist.items.filter((i) => i.done).length;
          const total = checklist.items.length;
          return {
            title: cp.title,
            pct: total > 0 ? Math.round((done / total) * 100) : 0,
            centerTop: `${done}/${total}`,
            centerSub: "items done",
            note: total > 0 ? `${done} of ${total} items complete.` : "Add items in Packs.",
            color: "var(--accent-lime)",
            actionLabel: "Open Pack",
            onAction: openPacks,
          };
        }
        return {
          title: cp.title,
          pct: 100,
          centerTop: String(cp.blocks.length),
          centerSub: cp.blocks.length === 1 ? "block" : "blocks",
          note: cp.description || "Custom pack is active.",
          color: "var(--accent-lime)",
          actionLabel: "Open Pack",
          onAction: openPacks,
        };
      });

    return {
      money: moneyView,
      pmos: periodView,
      cycling: periodView,
      study: studyView,
      meals: mealsView,
      customViews,
    };
  }, [state.packData, state.customPacks, now, setActiveTab]);

  // Build active pack slides for the "Active packs" mode
  const activePackSlides = useMemo(() => {
    const slides: WidgetViewModel[] = [];
    const seenPeriod = new Set<string>();

    for (const id of state.settings.activePacks) {
      if (id === "pmos" || id === "cycling") {
        if (!seenPeriod.has("period")) {
          seenPeriod.add("period");
          slides.push(packAnalytics.pmos);
        }
      } else if (id === "money") {
        slides.push(packAnalytics.money);
      } else if (id === "study") {
        slides.push(packAnalytics.study);
      } else if (id === "meals") {
        slides.push(packAnalytics.meals);
      }
    }
    slides.push(...packAnalytics.customViews);
    return slides;
  }, [state.settings.activePacks, packAnalytics]);

  const radius = 86;
  const circumference = 2 * Math.PI * radius;
  const isConcentricTimeMode =
    mode === "year" || mode === "month" || mode === "week" || mode === "day";

  const taskPct =
    dailyTarget > 0 ? Math.min(100, Math.round((doneAnchorsCount / dailyTarget) * 100)) : 0;

  const view: WidgetViewModel = (() => {
    if (mode === "money") return packAnalytics.money;
    if (mode === "pmos") return packAnalytics.pmos;
    if (mode === "study") return packAnalytics.study;
    if (mode === "meals") return packAnalytics.meals;
    if (mode === "packs") {
      if (activePackSlides.length === 0) {
        return {
          title: "Active packs",
          pct: 0,
          centerTop: "0",
          centerSub: "packs",
          note: "No packs are active. Open Packs to add one.",
          color: "var(--accent-lilac)",
          actionLabel: "Open Packs",
          onAction: () => setActiveTab("packs"),
        };
      }
      return activePackSlides[packSlideIdx % activePackSlides.length];
    }
    if (mode === "stats") {
      return {
        title: "Task counts",
        pct: taskPct,
        centerTop: anchorsCount === 0 ? "0" : `${doneAnchorsCount}/${dailyTarget}`,
        centerSub: "priorities",
        note: `${dayTasksCount} tasks today. ${state.dumpNotes.length} notes in Dump. ${activeDaysCount} active days.`,
        color: "var(--accent-sky)",
        actionLabel: "Add priority",
        onAction: onAddTopTask,
      };
    }
    return {
      ...timeData[mode],
      actionLabel: null,
    };
  })();

  const dashOffset = circumference * (1 - Math.min(100, Math.max(0, view.pct)) / 100);
  const isStudyActive =
    mode === "study" || (mode === "packs" && view.title === "Study pack");

  const studyElapsedSec = Math.max(0, studyTotalSec - studyLeftSec);
  const studyProgress = studyTotalSec > 0 ? studyElapsedSec / studyTotalSec : 0;
  const isBreakPreset = studyTotalSec === 5 * 60;

  const handleSelectStudyPreset = (seconds: number) => {
    setStudyRunning(false);
    setStudyFinished(false);
    setStudyTotalSec(seconds);
    setStudyLeftSec(seconds);
    setStudyLaps([]);
    playFeedback("tap");
  };

  const handleResetStudyTimer = () => {
    setStudyRunning(false);
    setStudyFinished(false);
    setStudyLeftSec(studyTotalSec);
    setStudyLaps([]);
    playFeedback("tap");
  };

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) {
      unlockAudio();
      playFeedback("celebrate");
    }
  };

  const handleAddStudyItem = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newAssignTitle.trim();
    if (!title) return;
    const days = Math.max(0, Math.min(365, Number(newAssignDays) || 1));
    addStudyAssignment(title, "Study", days);
    setNewAssignTitle("");
    setNewAssignDays("2");
  };

  const sortedStudyAssignments = useMemo(
    () => [...state.packData.studyAssignments].sort((a, b) => a.dueInDays - b.dueInDays),
    [state.packData.studyAssignments]
  );

  const menuOptions: { id: WidgetMode | "time"; label: string }[] = [
    { id: "time", label: "Time" },
    { id: "packs", label: "Active packs" },
    { id: "money", label: "Money pack" },
    { id: "pmos", label: "Period tracker" },
    { id: "study", label: "Study pack" },
    { id: "meals", label: "Meals pack" },
    { id: "stats", label: "Task counts" },
  ];

  return (
    <div
      className={`rail-panel relative flex flex-col justify-between gap-5 p-5 transition-all duration-300 lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1 lg:self-start ${
        studyFinished
          ? isBreakPreset
            ? "ring-2 ring-[var(--accent-lilac)] shadow-[0_0_40px_rgba(196,187,250,0.28)]"
            : "ring-2 ring-[var(--accent-lime)] shadow-[0_0_40px_rgba(212,243,74,0.28)]"
          : ""
      }`}
    >
      {/* Top bar: title + optional pack pager + quiet constant widget switcher */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[var(--rail-muted)]">{view.title}</span>
          {mode === "packs" && activePackSlides.length > 1 && (
            <div className="inline-flex items-center gap-0.5 rounded-full bg-white/[0.06] px-1 py-0.5">
              <button
                type="button"
                onClick={() =>
                  setPackSlideIdx((i) => (i - 1 + activePackSlides.length) % activePackSlides.length)
                }
                aria-label="Previous active pack"
                className="flex size-5 items-center justify-center rounded-full text-[var(--rail-muted)] hover:text-[var(--rail-ink)]"
              >
                <ChevronLeft className="size-3" />
              </button>
              <span className="px-1 text-[10px] tabular-nums text-[var(--rail-muted)]">
                {(packSlideIdx % activePackSlides.length) + 1}/{activePackSlides.length}
              </span>
              <button
                type="button"
                onClick={() => setPackSlideIdx((i) => (i + 1) % activePackSlides.length)}
                aria-label="Next active pack"
                className="flex size-5 items-center justify-center rounded-full text-[var(--rail-muted)] hover:text-[var(--rail-ink)]"
              >
                <ChevronRight className="size-3" />
              </button>
            </div>
          )}
        </div>

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Change widget"
            aria-expanded={menuOpen}
            className="flex size-7 items-center justify-center rounded-full bg-white/[0.06] text-[var(--rail-muted)] transition-colors hover:bg-white/[0.12] hover:text-[var(--rail-ink)]"
          >
            <SlidersHorizontal className="size-3.5" />
          </button>

          {menuOpen && (
            <div className="animate-panel-in absolute right-0 top-full z-40 mt-2 w-44 rounded-2xl bg-[var(--rail-tile)] p-1.5 shadow-xl ring-1 ring-white/10">
              {menuOptions.map((opt) => {
                const selected =
                  opt.id === "time" ? isConcentricTimeMode : opt.id === mode;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      selectMode(
                        opt.id === "time"
                          ? isConcentricTimeMode
                            ? mode
                            : "year"
                          : opt.id
                      )
                    }
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs transition-colors ${
                      selected
                        ? "bg-[var(--accent-lime)] font-medium text-[var(--on-accent)]"
                        : "text-[var(--rail-ink)] hover:bg-white/[0.08]"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {selected && <Check className="size-3 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Study Pack Interactive Widget Body */}
      {isStudyActive ? (
        <div className="my-auto flex flex-col gap-3">
          {/* Compact segmented switcher like a mobile widget */}
          <div
            role="tablist"
            aria-label="Study pack views"
            className="grid grid-cols-3 gap-1 rounded-full bg-white/[0.06] p-1"
          >
            {(
              [
                { id: "timer", label: "Timer" },
                { id: "due", label: `Due (${state.packData.studyAssignments.length})` },
                { id: "ring", label: "Ring" },
              ] as const
            ).map((tab) => {
              const active = studyTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStudyTab(tab.id)}
                  className={`rounded-full px-2 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? "bg-[var(--accent-lime)] text-[var(--on-accent)]"
                      : "text-[var(--rail-muted)] hover:text-[var(--rail-ink)]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {studyTab === "timer" && (
            <div className="flex flex-col gap-4 pt-1">
              {/* Hero: hourglass + readout */}
              <div className="grid grid-cols-[120px_minmax(0,1fr)] items-center gap-5 py-1">
                <StudySandclock
                  progress={studyProgress}
                  running={studyRunning}
                  finished={studyFinished}
                  isBreak={isBreakPreset}
                />

                <div className="flex min-w-0 flex-col justify-center gap-3.5">
                  {/* Countdown */}
                  <div>
                    <div
                      className={`text-[46px] font-semibold leading-[0.9] tracking-[-0.03em] tabular-nums ${
                        studyFinished
                          ? isBreakPreset
                            ? "text-[var(--accent-lilac)]"
                            : "text-[var(--accent-lime)]"
                          : "text-[var(--rail-ink)]"
                      }`}
                    >
                      {studyFinished ? "00:00" : formatClock(studyLeftSec)}
                    </div>
                    {studyFinished && (
                      <div
                        className={`mt-1.5 text-xs font-semibold ${
                          isBreakPreset ? "text-[var(--accent-lilac)]" : "text-[var(--accent-lime)]"
                        }`}
                      >
                        Time&apos;s up!
                      </div>
                    )}
                  </div>

                  {studyFinished ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const nextSec = isBreakPreset ? 25 * 60 : 5 * 60;
                          setStudyFinished(false);
                          setStudyTotalSec(nextSec);
                          setStudyLeftSec(nextSec);
                          setStudyLaps([]);
                          setStudyRunning(true);
                          playFeedback("toggle");
                        }}
                        className="btn-tactile flex h-9 items-center justify-center gap-1.5 rounded-full bg-[var(--accent-lime)] px-3.5 text-xs font-semibold text-[var(--on-accent)]"
                      >
                        <BellRing className="size-3.5" />
                        {isBreakPreset ? "Start 25m" : "Start 5m break"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStudyFinished(false);
                          setStudyLeftSec(studyTotalSec);
                          playFeedback("tap");
                        }}
                        className="flex h-9 items-center justify-center rounded-full bg-white/[0.08] px-3.5 text-xs font-medium text-[var(--rail-ink)] transition-colors hover:bg-white/[0.14]"
                      >
                        Dismiss
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {/* Duration presets wrapped cleanly beside the hourglass */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {[...STUDY_PRESETS]
                          .sort((x, y) => x.seconds - y.seconds)
                          .map((preset) => {
                            const selected = studyTotalSec === preset.seconds && !customTimerOpen;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => {
                                  setCustomTimerOpen(false);
                                  handleSelectStudyPreset(preset.seconds);
                                }}
                                className={`h-7 rounded-full px-2.5 text-[11px] font-medium tabular-nums transition-colors ${
                                  selected
                                    ? "bg-white/[0.16] text-[var(--rail-ink)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                                    : "bg-white/[0.06] text-[var(--rail-muted)] hover:bg-white/[0.1] hover:text-[var(--rail-ink)]"
                                }`}
                              >
                                {preset.id === "5" ? "5m" : preset.label}
                              </button>
                            );
                          })}
                        {(() => {
                          const isCustomActive = !STUDY_PRESETS.some((p) => p.seconds === studyTotalSec);
                          return (
                            <button
                              type="button"
                              onClick={() => setCustomTimerOpen((o) => !o)}
                              className={`h-7 rounded-full px-2.5 text-[11px] font-medium tabular-nums transition-colors ${
                                customTimerOpen || isCustomActive
                                  ? "bg-white/[0.16] text-[var(--rail-ink)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                                  : "bg-white/[0.06] text-[var(--rail-muted)] hover:bg-white/[0.1] hover:text-[var(--rail-ink)]"
                              }`}
                            >
                              {isCustomActive ? `${Math.round(studyTotalSec / 60)}m` : "Custom"}
                            </button>
                          );
                        })()}
                      </div>

                      {customTimerOpen && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const mins = Math.min(180, Math.max(1, parseInt(customMinutes, 10) || 25));
                            handleSelectStudyPreset(mins * 60);
                            setCustomTimerOpen(false);
                          }}
                          className="animate-panel-in flex w-fit items-center gap-2 rounded-full bg-white/[0.08] py-1 pl-3 pr-1"
                        >
                          <input
                            autoFocus
                            type="number"
                            min={1}
                            max={180}
                            value={customMinutes}
                            onChange={(e) => setCustomMinutes(e.target.value)}
                            aria-label="Custom timer minutes"
                            className="w-10 bg-transparent text-xs font-medium text-[var(--rail-ink)] tabular-nums focus:outline-none"
                          />
                          <span className="text-[11px] text-[var(--rail-muted)]">min</span>
                          <button
                            type="submit"
                            className="h-6 rounded-full bg-[var(--accent-lime)] px-2.5 text-[11px] font-semibold text-[var(--on-accent)]"
                          >
                            Set
                          </button>
                        </form>
                      )}

                      {/* Controls: primary + utilities inside right column */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            unlockAudio();
                            if (studyLeftSec === 0) {
                              setStudyFinished(false);
                              setStudyLeftSec(studyTotalSec);
                            }
                            setStudyRunning((r) => !r);
                            playFeedback("toggle");
                          }}
                          aria-label={studyRunning ? "Pause study timer" : "Start study timer"}
                          className="btn-tactile flex h-9 min-w-[110px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--accent-lime)] px-3.5 text-xs font-semibold text-[var(--on-accent)] transition-opacity hover:opacity-90"
                        >
                          {studyRunning ? (
                            <>
                              <Pause className="size-3.5 fill-current" />
                              Pause
                            </>
                          ) : (
                            <>
                              <Play className="size-3.5 fill-current" />
                              {studyElapsedSec > 0 ? "Resume" : "Flip & start"}
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStudyLaps((prev) => [...prev, studyElapsedSec]);
                            playFeedback("add");
                          }}
                          disabled={!studyRunning}
                          aria-label="Add lap"
                          title="Add lap"
                          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-[var(--rail-ink)] transition-colors hover:bg-white/[0.14] disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Flag className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleResetStudyTimer}
                          aria-label="Reset study timer"
                          title="Reset timer"
                          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-[var(--rail-ink)] transition-colors hover:bg-white/[0.14]"
                        >
                          <RotateCcw className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleToggleSound}
                          aria-label={soundOn ? "Mute timer chime" : "Enable timer chime"}
                          title={soundOn ? "Chime sound on" : "Chime sound muted"}
                          className={`flex size-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                            soundOn
                              ? "bg-white/[0.08] text-[var(--rail-ink)] hover:bg-white/[0.14]"
                              : "bg-white/[0.04] text-[var(--rail-muted)] hover:bg-white/[0.1]"
                          }`}
                        >
                          {soundOn ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Compact laps readout */}
              {studyLaps.length > 0 && (
                <div className="w-full space-y-1 rounded-2xl bg-white/[0.05] px-3 py-2 text-[11px] tabular-nums">
                  {studyLaps
                    .map((at, i) => ({
                      i,
                      at,
                      split: at - (i > 0 ? studyLaps[i - 1] : 0),
                    }))
                    .slice(-3)
                    .reverse()
                    .map(({ i, at, split }) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-[var(--rail-muted)]"
                      >
                        <span className="font-medium text-[var(--rail-ink)]">Lap {i + 1}</span>
                        <span>+{formatClock(split)}</span>
                        <span>{formatClock(at)}</span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {studyTab === "due" && (
            <div className="flex flex-col gap-2.5">
              {sortedStudyAssignments.length === 0 ? (
                <div className="rounded-2xl bg-white/[0.04] px-3 py-6 text-center text-xs text-[var(--rail-muted)]">
                  No assignments due yet.
                </div>
              ) : (
                <ul className="max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
                  {sortedStudyAssignments.map((a) => (
                    <li
                      key={a.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.06] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-[var(--rail-ink)]">{a.title}</div>
                        {a.subject && (
                          <div className="truncate text-[10px] text-[var(--rail-muted)]">
                            {a.subject}
                          </div>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium tabular-nums ${
                            a.dueInDays <= 2
                              ? "bg-[var(--accent-coral)]/20 text-[var(--accent-coral)]"
                              : "bg-[var(--accent-sky)]/20 text-[var(--accent-sky)]"
                          }`}
                        >
                          {a.dueInDays === 0 ? "Today" : `${a.dueInDays}d`}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteStudyAssignment(a.id)}
                          aria-label={`Remove ${a.title}`}
                          className="flex size-5 items-center justify-center rounded-full text-[var(--rail-muted)] transition-colors hover:bg-white/[0.1] hover:text-[var(--rail-ink)]"
                        >
                          <X className="size-3" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleAddStudyItem} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newAssignTitle}
                  onChange={(e) => setNewAssignTitle(e.target.value)}
                  placeholder="Add assignment..."
                  aria-label="Assignment name"
                  className="min-w-0 flex-1 rounded-xl bg-white/[0.07] px-2.5 py-1.5 text-xs text-[var(--rail-ink)] placeholder:text-[var(--rail-muted)] focus:bg-white/[0.11] focus:outline-none"
                />
                <input
                  type="number"
                  min={0}
                  max={365}
                  value={newAssignDays}
                  onChange={(e) => setNewAssignDays(e.target.value)}
                  aria-label="Days until due"
                  title="Days until due"
                  className="w-12 rounded-xl bg-white/[0.07] px-2 py-1.5 text-center text-xs tabular-nums text-[var(--rail-ink)] focus:bg-white/[0.11] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Add assignment"
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-lime)] text-[var(--on-accent)] transition-opacity hover:opacity-90"
                >
                  <Plus className="size-3.5" />
                </button>
              </form>
            </div>
          )}

          {studyTab === "ring" && (
            <div className="flex flex-col items-center justify-center py-2">
              <div className="relative flex size-48 items-center justify-center">
                <svg className="size-full -rotate-90" viewBox="0 0 220 220" aria-hidden="true">
                  <circle
                    cx="110"
                    cy="110"
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="16"
                  />
                  <circle
                    cx="110"
                    cy="110"
                    r={radius}
                    fill="none"
                    stroke={view.color}
                    strokeWidth="16"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-[stroke-dashoffset] duration-500 ease-out"
                  />
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-lg font-semibold tracking-tight tabular-nums text-[var(--rail-ink)] sm:text-xl">
                    {view.centerTop}
                  </span>
                  <span className="mt-0.5 text-[11px] font-medium text-[var(--rail-muted)]">
                    {view.pct}% · {view.centerSub}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Central Large Concentric / Pie Chart */
        <div className="my-auto flex flex-col items-center justify-center gap-2.5 py-2">
        <div className="relative flex size-56 items-center justify-center sm:size-64">
          <svg className="size-full -rotate-90" viewBox="0 0 220 220" aria-hidden="true">
            {isConcentricTimeMode ? (
              (
                [
                  { id: "year", r: 98, pct: timeData.year.pct, color: "var(--accent-lime)" },
                  { id: "month", r: 84, pct: timeData.month.pct, color: "#4ECDC4" },
                  { id: "week", r: 70, pct: timeData.week.pct, color: "var(--accent-sky)" },
                  { id: "day", r: 56, pct: timeData.day.pct, color: "#F27B58" },
                ] as const
              ).map((ring) => {
                const c = 2 * Math.PI * ring.r;
                const offset = c * (1 - Math.min(100, Math.max(0, ring.pct)) / 100);
                const isFocused = mode === ring.id;
                return (
                  <g key={ring.id} opacity={isFocused ? 1 : 0.72}>
                    <circle
                      cx="110"
                      cy="110"
                      r={ring.r}
                      fill="none"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="9"
                    />
                    <circle
                      cx="110"
                      cy="110"
                      r={ring.r}
                      fill="none"
                      stroke={ring.color}
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={c}
                      strokeDashoffset={offset}
                      className="transition-[stroke-dashoffset,opacity] duration-500 ease-out"
                    />
                  </g>
                );
              })
            ) : (
              <>
                <circle
                  cx="110"
                  cy="110"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="16"
                />
                <circle
                  cx="110"
                  cy="110"
                  r={radius}
                  fill="none"
                  stroke={view.color}
                  strokeWidth="16"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-[stroke-dashoffset] duration-500 ease-out"
                />
              </>
            )}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-lg font-semibold tracking-tight tabular-nums text-[var(--rail-ink)] sm:text-xl">
              {view.centerTop}
            </span>
            <span className="mt-0.5 text-[11px] font-medium text-[var(--rail-muted)]">
              {view.pct}% · {view.centerSub}
            </span>
          </div>
        </div>

        {isConcentricTimeMode && (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {(
              [
                { id: "year", label: "Year", pct: timeData.year.pct, dot: "var(--accent-lime)" },
                { id: "month", label: "Month", pct: timeData.month.pct, dot: "#4ECDC4" },
                { id: "week", label: "Week", pct: timeData.week.pct, dot: "var(--accent-sky)" },
                { id: "day", label: "Day", pct: timeData.day.pct, dot: "#F27B58" },
              ] as const
            ).map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectMode(item.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium tabular-nums transition-colors ${
                    active
                      ? "bg-white/[0.14] text-[var(--rail-ink)]"
                      : "text-[var(--rail-muted)] hover:bg-white/[0.06] hover:text-[var(--rail-ink)]"
                  }`}
                >
                  <span
                    className="size-1.5 rounded-full"
                    style={{ backgroundColor: item.dot }}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                  <span className="opacity-75">{item.pct}%</span>
                </button>
              );
            })}
          </div>
        )}
        </div>
      )}

      {/* Minimal ASD-STE100 footer line */}
      <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
        <p className="text-xs text-[var(--rail-muted)] tabular-nums">{view.note}</p>
        {view.actionLabel && view.onAction && (
          <button
            type="button"
            onClick={view.onAction}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--accent-lime)] hover:underline"
          >
            <span>{view.actionLabel}</span>
            <ArrowUpRight className="size-3" />
          </button>
        )}
      </div>
    </div>
  );
}
