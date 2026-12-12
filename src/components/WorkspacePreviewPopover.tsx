"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Check,
  Flower2,
  Home,
  Inbox,
  LayoutGrid,
  Moon,
  Plus,
  Route,
  Search,
  SlidersHorizontal,
  Star,
  Sun,
  X,
} from "lucide-react";
import { UntangleLogo } from "@/components/UntangleLogo";
import {
  DeskAtmosphereIllustration,
  ProfileAvatarIllustration,
} from "@/components/Illustrations";

interface WorkspacePreviewPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

type PreviewTab = "today" | "ritual" | "path" | "dump" | "calendar" | "packs";
type PreviewEnergy = "low" | "mid" | "high";
type PreviewTimeScope = "year" | "month" | "day" | "money";
type PreviewBlock = "Morning" | "Afternoon" | "Evening";

interface PreviewTask {
  id: string;
  title: string;
  done: boolean;
  isTop: boolean;
  block: PreviewBlock;
  dayIndex: number;
}

const DAYS = [
  { short: "Mon 7", full: "Mon, Dec 7" },
  { short: "Tue 8", full: "Tue, Dec 8" },
  { short: "Wed 9", full: "Wed, Dec 9" },
  { short: "Thu 10", full: "Thu, Dec 10" },
  { short: "Fri 11", full: "Fri, Dec 11" },
  { short: "Sat 12", full: "Sat, Dec 12" },
  { short: "Sun 13", full: "Sun, Dec 13" },
];

const INITIAL_TASKS: PreviewTask[] = [
  { id: "p1", title: "Tighten hero copy", done: true, isTop: true, block: "Morning", dayIndex: 5 },
  { id: "p2", title: "Read ch. 4 notes", done: true, isTop: true, block: "Morning", dayIndex: 5 },
  { id: "p3", title: "20m evening walk", done: false, isTop: true, block: "Evening", dayIndex: 5 },
  { id: "p4", title: "Review lecture slides", done: false, isTop: true, block: "Morning", dayIndex: 4 },
  { id: "p5", title: "Reply to Maya", done: true, isTop: false, block: "Afternoon", dayIndex: 5 },
];

/**
 * Large, centered, fully interactive desktop preview of /app shown on hover/click
 * over the "Try Live Workspace" CTA.
 */
export function WorkspacePreviewPopover({
  isOpen,
  onClose,
  onMouseEnter,
  onMouseLeave,
}: WorkspacePreviewPopoverProps) {
  const [tab, setTab] = useState<PreviewTab>("today");
  const [darkMode, setDarkMode] = useState(false);
  const [energy, setEnergy] = useState<PreviewEnergy>("mid");
  const [selectedDay, setSelectedDay] = useState(5); // Sat 12
  const [timeScope, setTimeScope] = useState<PreviewTimeScope>("year");
  const [tasks, setTasks] = useState<PreviewTask[]>(INITIAL_TASKS);
  const [quickInput, setQuickInput] = useState("");
  const [scheduleInput, setScheduleInput] = useState("");
  const [scheduleBlock, setScheduleBlock] = useState<PreviewBlock>("Morning");
  const [activeDays, setActiveDays] = useState<boolean[]>([true, true, true, true, true, false, false]);
  const [habits, setHabits] = useState([
    { id: "h1", title: "Morning sunlight", done: true },
    { id: "h2", title: "20m reading", done: false },
    { id: "h3", title: "Stretch & water", done: true },
  ]);
  const [tracks, setTracks] = useState([
    {
      id: "tr1",
      title: "Design Portfolio",
      color: "var(--accent-terracotta)",
      steps: [
        { id: "s1", label: "Case study outline", done: true },
        { id: "s2", label: "Record prototype demo", done: false },
      ],
    },
    {
      id: "tr2",
      title: "Fall Studio",
      color: "var(--accent-slate)",
      steps: [
        { id: "s3", label: "Ch. 4 reading notes", done: true },
        { id: "s4", label: "Midterm critique deck", done: false },
      ],
    },
  ]);
  const [dumpLines, setDumpLines] = useState([
    "Email Prof. Lin about office hours",
    "Order analog film roll",
    "Plan Sunday reset",
  ]);
  const [calDay, setCalDay] = useState(12);
  const [calEvents, setCalEvents] = useState([
    { id: "ce1", day: 10, title: "Coffee with Maya", color: "var(--accent-terracotta)" },
    { id: "ce2", day: 12, title: "Studio review", color: "var(--accent-slate)" },
    { id: "ce3", day: 15, title: "Portfolio check-in", color: "var(--accent-sage)" },
  ]);
  const [enabledPacks, setEnabledPacks] = useState<Record<string, boolean>>({
    money: true,
    study: true,
    meals: false,
    pmos: true,
  });

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const dayTasks = tasks.filter((t) => t.dayIndex === selectedDay);
  const topTasks = dayTasks.filter((t) => t.isTop).slice(0, 3);
  const dailyTarget = energy === "low" ? 1 : 3;
  const doneTopCount = topTasks.filter((t) => t.done).length;
  const goalDone = doneTopCount >= dailyTarget;
  const doneScheduleCount = dayTasks.filter((t) => t.done).length;
  const activeDaysCount = activeDays.filter(Boolean).length;

  const toggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextDone = !t.done;
        if (nextDone) {
          setActiveDays((days) => days.map((v, i) => (i === selectedDay ? true : v)));
        }
        return { ...t, done: nextDone };
      })
    );
  };

  const toggleStar = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, isTop: !t.isTop } : t)));
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = quickInput.trim();
    if (!clean) return;
    setTasks((prev) => [
      ...prev,
      {
        id: `p-${Date.now()}`,
        title: clean,
        done: false,
        isTop: topTasks.length < 3,
        block: "Afternoon",
        dayIndex: selectedDay,
      },
    ]);
    setQuickInput("");
  };

  const handleScheduleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = scheduleInput.trim();
    if (!clean) return;
    setTasks((prev) => [
      ...prev,
      {
        id: `s-${Date.now()}`,
        title: clean,
        done: false,
        isTop: false,
        block: scheduleBlock,
        dayIndex: selectedDay,
      },
    ]);
    setScheduleInput("");
  };

  const sendDumpToToday = (line: string) => {
    setTasks((prev) => [
      ...prev,
      {
        id: `d-${Date.now()}`,
        title: line,
        done: false,
        isTop: topTasks.length < 3,
        block: "Afternoon",
        dayIndex: selectedDay,
      },
    ]);
    setDumpLines((prev) => prev.filter((l) => l !== line));
    setTab("today");
  };

  const timeView = {
    year: { title: "Year 2026", top: "346/365", sub: "95% · days", note: "Day 346 of 365. 19 days remain." },
    month: { title: "December 2026", top: "12/31", sub: "39% · days", note: "Day 12 of 31. 19 days remain." },
    day: { title: "Today", top: "14/24", sub: "58% · hours", note: "14 hours passed. 10 hours remain." },
    money: { title: "Money pack", top: "$78", sub: "65% · left", note: "Spent $42 of $120 this week." },
  }[timeScope];

  const cycleTimeScope = () => {
    const order: PreviewTimeScope[] = ["year", "month", "day", "money"];
    setTimeScope(order[(order.indexOf(timeScope) + 1) % order.length]);
  };

  const cycleBlock = () => {
    const order: PreviewBlock[] = ["Morning", "Afternoon", "Evening"];
    setScheduleBlock(order[(order.indexOf(scheduleBlock) + 1) % order.length]);
  };

  const navItems: { id: PreviewTab; label: string; icon: typeof Home }[] = [
    { id: "today", label: "Today", icon: Home },
    { id: "ritual", label: "Ritual", icon: Flower2 },
    { id: "path", label: "Path", icon: Route },
    { id: "dump", label: "Dump", icon: Inbox },
    { id: "calendar", label: "Calendar", icon: CalendarDays },
    { id: "packs", label: "Packs", icon: LayoutGrid },
  ];

  return (
    <div
      className="animate-overlay-in fixed inset-0 z-50 flex items-center justify-center bg-black/20 p-4 sm:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Interactive live workspace preview"
    >
      <div
        data-theme={darkMode ? "dark" : "light"}
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        className="animate-panel-in w-full max-w-[1000px] overflow-hidden rounded-[28px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-left text-[var(--text-primary)] shadow-[0_32px_90px_rgba(20,20,20,0.28)]"
      >
        {/* Window Chrome */}
        <div className="mb-2.5 flex items-center justify-between px-2">
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#FF5F57]" />
            <span className="size-2.5 rounded-full bg-[#FEBC2E]" />
            <span className="size-2.5 rounded-full bg-[#28C840]" />
          </div>
          <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
            Interactive preview · Click anything to try
          </span>
          <div className="flex items-center gap-2">
            <Link
              href="/app"
              className="btn-tactile rounded-full bg-[var(--text-primary)] px-3 py-1 text-[10px] font-medium text-[var(--bg-canvas)] hover:opacity-90"
            >
              Open full workspace →
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="flex size-6 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="size-3.5" />
            </button>
          </div>
        </div>

        {/* Interactive Desktop App Shell */}
        <div className="flex gap-3 rounded-2xl bg-[var(--bg-canvas)] p-1.5">
          {/* Left Dark Rail */}
          <aside className="flex w-14 shrink-0 flex-col items-center justify-between rounded-[24px] bg-[#18191B] py-3.5 text-[#9B9FA6]">
            <div className="flex flex-col items-center gap-3.5">
              <button
                type="button"
                onClick={() => setTab("today")}
                aria-label="Go to Today"
                className="flex size-9 items-center justify-center rounded-xl bg-[var(--accent-lime)] text-[var(--on-accent)] transition-transform active:scale-95"
              >
                <UntangleLogo size="sm" showWordmark={false} badge={false} interactive={false} />
              </button>

              <nav className="flex flex-col items-center gap-2" aria-label="Preview navigation">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      title={item.label}
                      aria-label={item.label}
                      className={`flex size-9 items-center justify-center rounded-full transition-colors ${
                        active
                          ? "bg-[var(--accent-lime)] text-[var(--on-accent)]"
                          : "bg-white/[0.06] text-[#9B9FA6] hover:bg-white/[0.12] hover:text-white"
                      }`}
                    >
                      <Icon className="size-4" strokeWidth={active ? 2.1 : 1.85} />
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => setTab("dump")}
                title="Dump notes"
                aria-label="Quick note"
                className="flex size-9 items-center justify-center rounded-full bg-white/[0.06] hover:bg-white/[0.12] hover:text-white"
              >
                <Search className="size-4" strokeWidth={1.85} />
              </button>
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                title={darkMode ? "Light mode" : "Dark mode"}
                aria-label="Toggle theme"
                className="flex size-9 items-center justify-center rounded-full bg-white/[0.06] hover:bg-white/[0.12] hover:text-white"
              >
                {darkMode ? (
                  <Sun className="size-4" strokeWidth={1.85} />
                ) : (
                  <Moon className="size-4" strokeWidth={1.85} />
                )}
              </button>
              <span className="mt-1 flex size-9 items-center justify-center overflow-hidden rounded-full ring-1 ring-white/15">
                <ProfileAvatarIllustration signedIn className="size-full" />
              </span>
            </div>
          </aside>

          {/* Main Interactive Content */}
          <div className="flex min-h-[425px] min-w-0 flex-1 flex-col gap-3">
            {tab === "today" && (
              <>
                <div className="grid grid-cols-12 gap-3">
                  {/* Greeting + Top Tasks + Quick Add */}
                  <div className="col-span-8 flex flex-col justify-between rounded-[24px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-lg font-medium tracking-tight text-[var(--text-primary)]">
                          Good afternoon, Kanha
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                          {DAYS[selectedDay].full} ·{" "}
                          {energy === "low"
                            ? "Low energy. Do only 1 top task today."
                            : energy === "high"
                            ? "High energy. All tools are open."
                            : "Normal energy"}
                        </div>
                      </div>
                      <DeskAtmosphereIllustration className="h-10 w-16 shrink-0" />
                    </div>

                    {/* Live Progress Bar */}
                    <div className="mt-2.5 space-y-1">
                      <div
                        className={`text-[10px] font-medium ${
                          goalDone ? "text-[var(--accent-sage)]" : "text-[var(--text-secondary)]"
                        }`}
                      >
                        {goalDone
                          ? "Goal done. You did all your top tasks today."
                          : `${doneTopCount} of ${dailyTarget} top ${dailyTarget === 1 ? "task" : "tasks"} done.`}
                      </div>
                      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${dailyTarget}, minmax(0, 1fr))` }}>
                        {Array.from({ length: dailyTarget }).map((_, i) => (
                          <span
                            key={i}
                            className={`h-1.5 rounded-full transition-colors ${
                              i < doneTopCount ? "bg-[var(--accent-sage)]" : "bg-[var(--bg-subtle)]"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Interactive Top 3 Task Cards */}
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {[0, 1, 2].map((slot) => {
                        const item = topTasks[slot];
                        if (!item) {
                          return (
                            <div
                              key={slot}
                              className="flex flex-col justify-end rounded-xl border border-dashed border-[var(--border-hairline)] p-2.5 text-[var(--text-secondary)]"
                            >
                              <span className="text-[10px] opacity-60">Empty slot</span>
                            </div>
                          );
                        }
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => toggleTask(item.id)}
                            className={`btn-tactile rounded-xl border p-2.5 text-left transition-colors ${
                              item.done
                                ? "border-[var(--accent-sage)]/45 bg-[var(--accent-sage)]/10"
                                : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--text-primary)]/30"
                            }`}
                          >
                            <div className="flex items-center justify-end">
                              <span
                                className={`flex size-3.5 items-center justify-center rounded-full ${
                                  item.done
                                    ? "bg-[var(--accent-sage)] text-white"
                                    : "border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                                }`}
                              >
                                {item.done && <Check className="size-2.5" />}
                              </span>
                            </div>
                            <div
                              className={`mt-1.5 truncate text-[11px] font-medium ${
                                item.done ? "line-through text-[var(--text-secondary)]" : "text-[var(--text-primary)]"
                              }`}
                            >
                              {item.title}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Working Quick Add */}
                    <form
                      onSubmit={handleQuickAdd}
                      className="mt-2.5 flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1"
                    >
                      <input
                        type="text"
                        value={quickInput}
                        onChange={(e) => setQuickInput(e.target.value)}
                        placeholder="Add a task, reminder or note"
                        className="min-w-0 flex-1 bg-transparent text-[10px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!quickInput.trim()}
                        className="rounded-full bg-[var(--text-primary)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--bg-canvas)] disabled:opacity-40"
                      >
                        Add
                      </button>
                    </form>
                  </div>

                  {/* Interactive Concentric Time Pie Widget */}
                  <div className="col-span-4 flex flex-col justify-between rounded-[24px] bg-[#18191B] p-4 text-[#F4F4F1]">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-medium text-[#9B9FA6]">{timeView.title}</span>
                      <button
                        type="button"
                        onClick={cycleTimeScope}
                        title="Switch widget"
                        aria-label="Switch widget"
                        className="flex size-5 items-center justify-center rounded-full bg-white/[0.07] text-[#9B9FA6] hover:bg-white/[0.15] hover:text-white"
                      >
                        <SlidersHorizontal className="size-2.5" />
                      </button>
                    </div>

                    <div className="my-2 flex flex-col items-center">
                      <div className="relative flex size-24 items-center justify-center">
                        <svg className="size-full -rotate-90" viewBox="0 0 100 100">
                          <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5.5" />
                          <circle
                            cx="50"
                            cy="50"
                            r="42"
                            fill="none"
                            stroke="var(--accent-lime)"
                            strokeWidth="5.5"
                            strokeLinecap="round"
                            strokeDasharray="264"
                            strokeDashoffset={timeScope === "money" ? 92 : 14}
                          />
                          <circle cx="50" cy="50" r="34" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5.5" />
                          <circle
                            cx="50"
                            cy="50"
                            r="34"
                            fill="none"
                            stroke="#4ECDC4"
                            strokeWidth="5.5"
                            strokeLinecap="round"
                            strokeDasharray="214"
                            strokeDashoffset="130"
                          />
                          <circle cx="50" cy="50" r="26" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5.5" />
                          <circle
                            cx="50"
                            cy="50"
                            r="26"
                            fill="none"
                            stroke="#F27B58"
                            strokeWidth="5.5"
                            strokeLinecap="round"
                            strokeDasharray="163"
                            strokeDashoffset="68"
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-xs font-semibold tabular-nums">{timeView.top}</span>
                          <span className="text-[8px] text-[#9B9FA6]">{timeView.sub}</span>
                        </div>
                      </div>

                      <div className="mt-2 flex items-center gap-1 text-[9px] text-[#9B9FA6]">
                        {(
                          [
                            { id: "year", label: "Year 95%", dot: "var(--accent-lime)" },
                            { id: "month", label: "Mo 39%", dot: "#4ECDC4" },
                            { id: "day", label: "Day 58%", dot: "#F27B58" },
                          ] as const
                        ).map((pill) => (
                          <button
                            key={pill.id}
                            type="button"
                            onClick={() => setTimeScope(pill.id)}
                            className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 transition-colors ${
                              timeScope === pill.id
                                ? "bg-white/[0.12] text-white"
                                : "hover:bg-white/[0.06] hover:text-white"
                            }`}
                          >
                            <span className="size-1.5 rounded-full" style={{ backgroundColor: pill.dot }} />
                            {pill.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-white/[0.08] pt-2 text-[9px] text-[#9B9FA6]">
                      {timeView.note}
                    </div>
                  </div>
                </div>

                {/* Interactive Day Strip */}
                <div className="flex items-center gap-1 rounded-full border border-[var(--border-hairline)]/60 bg-[var(--bg-surface)] p-1">
                  {DAYS.map((d, idx) => (
                    <button
                      key={d.short}
                      type="button"
                      onClick={() => setSelectedDay(idx)}
                      className={`flex-1 rounded-full py-1 text-center text-[10px] font-medium tabular-nums transition-colors ${
                        idx === selectedDay
                          ? "bg-[var(--accent-lime)] text-[var(--on-accent)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {d.short}
                    </button>
                  ))}
                </div>

                {/* Bottom 3 Interactive Bento Cards */}
                <div className="grid flex-1 grid-cols-3 gap-3">
                  {/* Schedule */}
                  <div className="flex flex-col justify-between rounded-[22px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          Schedule for this day
                        </span>
                        <span className="text-[10px] tabular-nums text-[var(--text-secondary)]">
                          {doneScheduleCount}/{dayTasks.length} done
                        </span>
                      </div>
                      <div className="mt-2.5 max-h-24 space-y-1.5 overflow-y-auto pr-1">
                        {dayTasks.length === 0 ? (
                          <p className="py-3 text-center text-[10px] text-[var(--text-secondary)]">
                            No tasks on {DAYS[selectedDay].short}. Add one below.
                          </p>
                        ) : (
                          dayTasks.map((t) => {
                            const dimmed = energy === "low" && !t.isTop && !t.done;
                            return (
                              <div
                                key={t.id}
                                className={`flex items-center justify-between gap-2 text-[10px] transition-opacity ${
                                  dimmed ? "opacity-45" : ""
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => toggleTask(t.id)}
                                  className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                                >
                                  <span
                                    className={`flex size-3.5 shrink-0 items-center justify-center rounded-full ${
                                      t.done
                                        ? "bg-[var(--accent-sage)] text-white"
                                        : "border border-[var(--border-hairline)]"
                                    }`}
                                  >
                                    {t.done && <Check className="size-2" />}
                                  </span>
                                  <span
                                    className={`truncate ${
                                      t.done
                                        ? "line-through text-[var(--text-secondary)]"
                                        : "text-[var(--text-primary)]"
                                    }`}
                                  >
                                    {t.title}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleStar(t.id)}
                                  aria-label="Toggle top task"
                                  className="shrink-0"
                                >
                                  <Star
                                    className={`size-3 ${
                                      t.isTop
                                        ? "fill-[var(--accent-terracotta)] text-[var(--accent-terracotta)]"
                                        : "text-[var(--text-secondary)]/40"
                                    }`}
                                  />
                                </button>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    <form onSubmit={handleScheduleAdd} className="mt-3 flex items-center gap-1">
                      <input
                        type="text"
                        value={scheduleInput}
                        onChange={(e) => setScheduleInput(e.target.value)}
                        placeholder="New task"
                        className="min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-[9px] text-[var(--text-primary)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={cycleBlock}
                        className="rounded-full bg-[var(--bg-subtle)] px-2 py-1 text-[9px] font-medium hover:opacity-80"
                      >
                        {scheduleBlock}
                      </button>
                      <button
                        type="submit"
                        disabled={!scheduleInput.trim()}
                        aria-label="Add scheduled task"
                        className="flex size-5 items-center justify-center rounded-full bg-[var(--text-primary)] text-[var(--bg-canvas)] disabled:opacity-40"
                      >
                        <Plus className="size-3" />
                      </button>
                    </form>
                  </div>

                  {/* Interactive Energy Level */}
                  <div className="flex flex-col justify-between rounded-[22px] bg-[var(--accent-lime)] p-3.5 text-[var(--on-accent)]">
                    <div>
                      <div className="text-xs font-semibold">Your energy level</div>
                      <p className="mt-1 text-[10px] leading-snug opacity-80">
                        {energy === "low"
                          ? "Low mode keeps only your top tasks bright."
                          : energy === "high"
                          ? "High mode shows your full workspace."
                          : "Steady daily pace. 3 top tasks."}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center gap-1 rounded-full bg-black/10 p-1 text-[10px] font-medium">
                      {(
                        [
                          { id: "low", label: "Low" },
                          { id: "mid", label: "Normal" },
                          { id: "high", label: "High" },
                        ] as const
                      ).map((lvl) => (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() => setEnergy(lvl.id)}
                          className={`flex-1 rounded-full py-1 text-center transition-colors ${
                            energy === lvl.id
                              ? "bg-[#18191B] text-white"
                              : "hover:bg-black/10"
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Interactive Active Days */}
                  <div className="flex flex-col justify-between rounded-[22px] bg-[#B9AEF8] p-3.5 text-[#18191B]">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-xs font-semibold">Active days this week</div>
                        <div className="mt-0.5 text-[10px] opacity-75">
                          Click any stone to toggle.
                        </div>
                      </div>
                      <span className="text-sm font-semibold tabular-nums">{activeDaysCount}/7</span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-1">
                      {["M", "T", "W", "T", "F", "S", "S"].map((day, idx) => {
                        const active = activeDays[idx];
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setActiveDays((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                            }
                            aria-label={`Toggle ${DAYS[idx].short}`}
                            className="flex flex-col items-center gap-1"
                          >
                            <span
                              className={`h-3 w-4 rounded-full transition-colors ${
                                active ? "bg-[#18191B]" : "bg-white/45 hover:bg-white/75"
                              }`}
                            />
                            <span className="text-[9px] font-medium opacity-75">{day}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}

            {tab === "ritual" && (
              <div className="flex flex-1 flex-col justify-between rounded-[24px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
                <div>
                  <h3 className="text-base font-semibold">Daily Rituals</h3>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Check off a habit to keep your rhythm going.
                  </p>
                  <div className="mt-4 space-y-2">
                    {habits.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() =>
                          setHabits((prev) =>
                            prev.map((item) => (item.id === h.id ? { ...item, done: !item.done } : item))
                          )
                        }
                        className="flex w-full items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-left text-xs"
                      >
                        <span className={h.done ? "line-through text-[var(--text-secondary)]" : "font-medium"}>
                          {h.title}
                        </span>
                        <span
                          className={`flex size-5 items-center justify-center rounded-full ${
                            h.done ? "bg-[var(--accent-sage)] text-white" : "border border-[var(--border-hairline)]"
                          }`}
                        >
                          {h.done && <Check className="size-3" />}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  {habits.filter((h) => h.done).length} of {habits.length} completed today.
                </p>
              </div>
            )}

            {tab === "path" && (
              <div className="grid flex-1 grid-cols-2 gap-3">
                {tracks.map((tr) => {
                  const done = tr.steps.filter((s) => s.done).length;
                  const pct = Math.round((done / tr.steps.length) * 100);
                  return (
                    <div
                      key={tr.id}
                      className="flex flex-col justify-between rounded-[24px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-2 text-sm font-semibold">
                            <span className="size-2.5 rounded-full" style={{ backgroundColor: tr.color }} />
                            {tr.title}
                          </span>
                          <span className="text-xs tabular-nums text-[var(--text-secondary)]">{pct}%</span>
                        </div>
                        <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--bg-subtle)]">
                          <div
                            className="h-1.5 rounded-full transition-all"
                            style={{ width: `${pct}%`, backgroundColor: tr.color }}
                          />
                        </div>
                        <div className="mt-4 space-y-2">
                          {tr.steps.map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() =>
                                setTracks((prev) =>
                                  prev.map((track) =>
                                    track.id !== tr.id
                                      ? track
                                      : {
                                          ...track,
                                          steps: track.steps.map((s) =>
                                            s.id === st.id ? { ...s, done: !s.done } : s
                                          ),
                                        }
                                  )
                                )
                              }
                              className="flex w-full items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-left text-xs"
                            >
                              <span
                                className={`flex size-4 items-center justify-center rounded-full ${
                                  st.done
                                    ? "bg-[var(--accent-sage)] text-white"
                                    : "border border-[var(--border-hairline)]"
                                }`}
                              >
                                {st.done && <Check className="size-2.5" />}
                              </span>
                              <span className={st.done ? "line-through text-[var(--text-secondary)]" : ""}>
                                {st.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === "dump" && (
              <div className="flex flex-1 flex-col justify-between rounded-[24px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
                <div>
                  <h3 className="text-base font-semibold">Notes Dump</h3>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Send any stray line straight to Today.
                  </p>
                  <div className="mt-4 space-y-2">
                    {dumpLines.length === 0 ? (
                      <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                        All lines sorted to Today.
                      </p>
                    ) : (
                      dumpLines.map((line) => (
                        <div
                          key={line}
                          className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 text-xs"
                        >
                          <span>{line}</span>
                          <button
                            type="button"
                            onClick={() => sendDumpToToday(line)}
                            className="rounded-full bg-[var(--text-primary)] px-3 py-1 text-[10px] font-medium text-[var(--bg-canvas)]"
                          >
                            Send to Today
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === "calendar" && (
              <div className="grid flex-1 grid-cols-12 gap-3">
                <div className="col-span-7 rounded-[24px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
                  <div className="mb-2 text-xs font-semibold">December 2026</div>
                  <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-[var(--text-secondary)]">
                    {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                      <span key={i} className="py-1">{d}</span>
                    ))}
                    <span />
                    {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => {
                      const hasEv = calEvents.some((e) => e.day === d);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setCalDay(d)}
                          className={`flex flex-col items-center rounded-lg py-1.5 text-[10px] tabular-nums ${
                            calDay === d
                              ? "bg-[var(--text-primary)] text-[var(--bg-canvas)] font-semibold"
                              : "hover:bg-[var(--bg-subtle)]"
                          }`}
                        >
                          <span>{d}</span>
                          {hasEv && <span className="mt-0.5 size-1 rounded-full bg-[var(--accent-terracotta)]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="col-span-5 flex flex-col justify-between rounded-[24px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
                  <div>
                    <div className="text-xs font-semibold">Dec {calDay}, 2026</div>
                    <div className="mt-3 space-y-2">
                      {calEvents.filter((e) => e.day === calDay).length === 0 ? (
                        <p className="text-xs text-[var(--text-secondary)]">No events on Dec {calDay}.</p>
                      ) : (
                        calEvents
                          .filter((e) => e.day === calDay)
                          .map((ev) => (
                            <div
                              key={ev.id}
                              className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                            >
                              <span className="size-2 rounded-full" style={{ backgroundColor: ev.color }} />
                              <span>{ev.title}</span>
                            </div>
                          ))
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setCalEvents((prev) => [
                        ...prev,
                        { id: `ce-${Date.now()}`, day: calDay, title: "New milestone", color: "var(--accent-sage)" },
                      ])
                    }
                    className="rounded-full bg-[var(--text-primary)] px-3 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
                  >
                    + Add milestone on Dec {calDay}
                  </button>
                </div>
              </div>
            )}

            {tab === "packs" && (
              <div className="grid flex-1 grid-cols-2 gap-3">
                {[
                  { id: "money", title: "Money", desc: "$78 safe to spend this week." },
                  { id: "study", title: "Study", desc: "2 assignments due soon." },
                  { id: "meals", title: "Meals", desc: "Plan simple weekly dinners." },
                  { id: "pmos", title: "Period tracker", desc: "Cycle day & daily energy log." },
                ].map((pack) => {
                  const on = enabledPacks[pack.id];
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => setEnabledPacks((p) => ({ ...p, [pack.id]: !p[pack.id] }))}
                      className={`flex flex-col justify-between rounded-[24px] border p-4 text-left transition-colors ${
                        on
                          ? "border-[var(--text-primary)] bg-[var(--bg-surface)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 opacity-70"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{pack.title}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
                            on
                              ? "bg-[var(--accent-lime)] text-[var(--on-accent)]"
                              : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                          }`}
                        >
                          {on ? "On" : "Off"}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">{pack.desc}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
