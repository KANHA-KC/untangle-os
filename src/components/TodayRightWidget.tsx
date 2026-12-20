"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { DEFAULT_CURRENCY, formatMoney, isCurrencyCode } from "@/lib/currency";
import { computePmosInsights, getTodayIso } from "@/lib/pmosAnalytics";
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

export function TodayRightWidget({
  doneAnchorsCount,
  dailyTarget,
  anchorsCount,
  dayTasksCount,
  activeDaysCount,
  onAddTopTask,
  setActiveTab,
}: TodayRightWidgetProps) {
  const { state } = useUntangle();
  const [mode, setMode] = useState<WidgetMode>("year");
  const [packSlideIdx, setPackSlideIdx] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const menuRef = useRef<HTMLDivElement>(null);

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
    <div className="rail-panel relative flex flex-col justify-between gap-5 p-5 lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1 lg:self-start">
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

      {/* Central Large Concentric / Pie Chart */}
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
