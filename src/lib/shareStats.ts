/**
 * Numbers for the shareable progress cards (Strava-style graphics).
 *
 * Pure functions over the workspace state, so the card renderer stays dumb and these stay testable.
 * Private words (task titles, notes) are never included; habit names and the day's win note only
 * come through when the person turns "Include my words" on.
 */

import type { EnergyMode, UntangleState } from "../types/untangle.ts";
import type { VisionShareData } from "./visionBoard.ts";

export type ShareTemplate = "day" | "week" | "habits" | "vision";

export const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"] as const;

export interface ShareStat {
  label: string;
  value: string;
}

export interface DayShareData {
  kind: "day";
  kicker: string;
  headline: string;
  headlineLabel: string;
  /** Today's tasks in order, priorities first: done or not. Titles are never included. */
  knots: { done: boolean; priority: boolean }[];
  stats: ShareStat[];
  quote?: string;
}

export interface WeekShareData {
  kind: "week";
  kicker: string;
  headline: string;
  headlineLabel: string;
  /** Tasks done per day, Mon..Sun. */
  perDay: number[];
  /** Day counted as active (task, habit, or grace day), Mon..Sun. */
  active: boolean[];
  todayIndex: number;
  stats: ShareStat[];
}

export interface HabitsShareData {
  kind: "habits";
  kicker: string;
  headline: string;
  headlineLabel: string;
  rows: { name: string; week: boolean[]; lifetime: number }[];
  todayIndex: number;
  stats: ShareStat[];
}

export type ShareData = DayShareData | WeekShareData | HabitsShareData | VisionShareData;

export interface ShareOptions {
  includeWords: boolean;
  /** Vision board: which year to share */
  year?: number;
  /** Vision board: draw hidden cards as blank tiles (true) or leave them out (false) */
  showHiddenAsBlank?: boolean;
}

/** Monday = 0 .. Sunday = 6. */
export function weekdayIndex(now: Date): number {
  return (now.getDay() + 6) % 7;
}

function localIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function mondayOf(now: Date): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() - weekdayIndex(now));
  return d;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "Dec 14 – 20" or "Nov 30 – Dec 6". */
export function weekRangeLabel(now: Date): string {
  const start = mondayOf(now);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const left = `${MONTHS[start.getMonth()]} ${start.getDate()}`;
  const right =
    start.getMonth() === end.getMonth()
      ? `${end.getDate()}`
      : `${MONTHS[end.getMonth()]} ${end.getDate()}`;
  return `${left} – ${right}`;
}

function energyLabel(mode: EnergyMode, level?: number): string {
  if (typeof level === "number") {
    if (level <= 33) return "Low";
    if (level <= 66) return "Steady";
    return "High";
  }
  return mode === "low" ? "Low" : mode === "mid" ? "Steady" : "High";
}

function currentWeekKey(now: Date): string {
  return localIso(mondayOf(now));
}

function activeMask(state: UntangleState, now: Date): boolean[] {
  const today = weekdayIndex(now);
  const weekKey = currentWeekKey(now);
  // Today stores the grace week key as toISOString() of "now minus weekday", so mirror that too.
  const appKey = new Date(now);
  appKey.setDate(appKey.getDate() - today);
  const graceIdx =
    state.graceDay &&
    (state.graceDay.weekKey === weekKey ||
      state.graceDay.weekKey === appKey.toISOString().slice(0, 10))
      ? state.graceDay.dayIndex
      : null;
  return DAY_LETTERS.map((_, idx) => {
    if (idx > today) return false;
    if (graceIdx === idx) return true;
    return (
      state.tasks.some((t) => t.dayIndex === idx && t.status === "done") ||
      state.habits.some((h) => Boolean(h.weeklyLog[idx]))
    );
  });
}

export function buildDayShare(
  state: UntangleState,
  now: Date = new Date(),
  opts: ShareOptions = { includeWords: false }
): DayShareData {
  const today = weekdayIndex(now);
  const todays = state.tasks.filter((t) => t.dayIndex === today && t.status !== "yesterday");
  const priorities = todays.filter((t) => t.isAnchor);
  const others = todays.filter((t) => !t.isAnchor);
  const ordered = [...priorities, ...others].slice(0, 9);
  const prioritiesDone = priorities.filter((t) => t.status === "done").length;
  const tasksDone = todays.filter((t) => t.status === "done").length;
  const habitsDone = state.habits.filter((h) => h.weeklyLog[today]).length;

  const usePriorities = priorities.length > 0;
  const todayIso = localIso(now);
  const winNote =
    opts.includeWords && state.dailyClosure?.date === todayIso
      ? state.dailyClosure.winNote?.trim()
      : undefined;

  return {
    kind: "day",
    kicker: `${WEEKDAYS[now.getDay()]} · ${MONTHS[now.getMonth()]} ${now.getDate()}`,
    headline: usePriorities ? `${prioritiesDone}/${priorities.length}` : `${tasksDone}`,
    headlineLabel: usePriorities
      ? priorities.length === 1
        ? "priority done"
        : "priorities done"
      : tasksDone === 1
        ? "task done"
        : "tasks done",
    knots: ordered.map((t) => ({ done: t.status === "done", priority: t.isAnchor })),
    stats: [
      { label: "Tasks done", value: String(tasksDone) },
      {
        label: "Habits",
        value: state.habits.length > 0 ? `${habitsDone}/${state.habits.length}` : "0",
      },
      { label: "Energy", value: energyLabel(state.settings.energyMode, state.settings.energyLevel) },
    ],
    quote: winNote || undefined,
  };
}

export function buildWeekShare(state: UntangleState, now: Date = new Date()): WeekShareData {
  const today = weekdayIndex(now);
  const perDay = DAY_LETTERS.map((_, idx) =>
    idx > today
      ? 0
      : state.tasks.filter((t) => t.dayIndex === idx && t.status === "done").length
  );
  const active = activeMask(state, now);
  const activeCount = active.filter(Boolean).length;
  const tasksDone = perDay.reduce((a, b) => a + b, 0);
  const prioritiesDone = state.tasks.filter(
    (t) => t.isAnchor && t.status === "done" && t.dayIndex <= today
  ).length;
  const checkIns = state.habits.reduce(
    (sum, h) => sum + h.weeklyLog.slice(0, today + 1).filter(Boolean).length,
    0
  );

  return {
    kind: "week",
    kicker: `This week · ${weekRangeLabel(now)}`,
    headline: `${activeCount}/7`,
    headlineLabel: activeCount === 1 ? "active day" : "active days",
    perDay,
    active,
    todayIndex: today,
    stats: [
      { label: "Tasks done", value: String(tasksDone) },
      { label: "Priorities", value: String(prioritiesDone) },
      { label: "Habit check-ins", value: String(checkIns) },
    ],
  };
}

export function buildHabitsShare(
  state: UntangleState,
  now: Date = new Date(),
  opts: ShareOptions = { includeWords: false }
): HabitsShareData {
  const today = weekdayIndex(now);
  const withLifetime = state.habits.map((h, i) => ({
    name: opts.includeWords ? h.title.trim() || `Habit ${i + 1}` : `Habit ${i + 1}`,
    week: DAY_LETTERS.map((_, idx) => idx <= today && Boolean(h.weeklyLog[idx])),
    lifetime: Math.max(h.totalDays ?? 0, h.weeklyLog.filter(Boolean).length),
  }));
  const checkIns = withLifetime.reduce((s, r) => s + r.week.filter(Boolean).length, 0);
  const lifetime = withLifetime.reduce((s, r) => s + r.lifetime, 0);
  const best = withLifetime.reduce((m, r) => Math.max(m, r.lifetime), 0);
  const rows = [...withLifetime].sort((a, b) => b.lifetime - a.lifetime).slice(0, 4);

  return {
    kind: "habits",
    kicker: `Rhythm · ${weekRangeLabel(now)}`,
    headline: String(checkIns),
    headlineLabel: checkIns === 1 ? "habit check-in this week" : "habit check-ins this week",
    rows,
    todayIndex: today,
    stats: [
      { label: "Habits", value: String(state.habits.length) },
      { label: "Lifetime days", value: String(lifetime) },
      { label: "Best habit", value: `${best}d` },
    ],
  };
}

export function buildShareData(
  template: Exclude<ShareTemplate, "vision">,
  state: UntangleState,
  now: Date = new Date(),
  opts: ShareOptions = { includeWords: false }
): ShareData {
  if (template === "day") return buildDayShare(state, now, opts);
  if (template === "habits") return buildHabitsShare(state, now, opts);
  // The vision card is built by buildVisionShare (src/lib/visionBoard.ts); callers pass it in
  return buildWeekShare(state, now);
}
