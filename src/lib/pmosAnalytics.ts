import type { EnergyMode, PmosDailyLog, PmosExperiment } from "@/types/untangle";

export type PmosPhase =
  | "menstrual"
  | "follicular"
  | "ovulatory"
  | "luteal"
  | "extended"
  | "untracked";

export interface PmosSuggestion {
  id: string;
  title: string;
  body: string;
  recommendedEnergy?: EnergyMode;
}

export interface PmosCyclePoint {
  startDate: string;
  lengthDays: number;
}

export interface PmosSeriesPoint {
  date: string;
  shortLabel: string;
  energy: number; // 1..5
  loadScore: number; // 0..5 (cravings + symptom count normalized)
  flow: PmosDailyLog["flow"];
}

export interface PmosInsights {
  cycleDay: number | null;
  latestStart: string | null;
  phase: PmosPhase;
  phaseLabel: string;
  predictionsPaused: boolean;
  cycleLengths: PmosCyclePoint[];
  avgCycleLength: number | null;
  minCycleLength: number | null;
  maxCycleLength: number | null;
  predictedWindow: {
    startIso: string;
    endIso: string;
    label: string;
    startDayOfMonth: number;
    endDayOfMonth: number;
  } | null;
  suggestions: PmosSuggestion[];
  topSignals: { label: string; count: number }[];
  recentSeries: PmosSeriesPoint[];
  avgEnergy: number | null;
}

export function getTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function daysBetween(isoA: string, isoB: string): number {
  const a = new Date(`${isoA}T00:00:00`);
  const b = new Date(`${isoB}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatShortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const SIGNAL_LABELS: Record<string, string> = {
  bloating: "Bloating",
  cramps: "Cramps",
  acne: "Skin / Breakout",
  hair_shedding: "Hair shedding",
  fatigue: "Fatigue",
  headache: "Headache",
  calm: "Calm",
  overwhelmed: "Overwhelmed",
  anxious: "Anxious",
  irritable: "Irritable",
  foggy: "Brain fog",
  rested: "Rested",
};

export function computePmosInsights(
  periodStarts: string[],
  logs: PmosDailyLog[],
  todayIso = getTodayIso()
): PmosInsights {
  const sortedStarts = [...new Set(periodStarts)].sort();
  const latestStart = sortedStarts.length > 0 ? sortedStarts[sortedStarts.length - 1] : null;
  const cycleDay = latestStart ? Math.max(1, daysBetween(latestStart, todayIso) + 1) : null;

  const cycleLengths: PmosCyclePoint[] = [];
  for (let i = 1; i < sortedStarts.length; i++) {
    const len = daysBetween(sortedStarts[i - 1], sortedStarts[i]);
    if (len >= 14 && len <= 120) {
      cycleLengths.push({ startDate: sortedStarts[i - 1], lengthDays: len });
    }
  }

  const avgCycleLength =
    cycleLengths.length > 0
      ? Math.round(
          cycleLengths.reduce((sum, c) => sum + c.lengthDays, 0) / cycleLengths.length
        )
      : null;
  const minCycleLength =
    cycleLengths.length > 0 ? Math.min(...cycleLengths.map((c) => c.lengthDays)) : null;
  const maxCycleLength =
    cycleLengths.length > 0 ? Math.max(...cycleLengths.map((c) => c.lengthDays)) : null;

  const predictionsPaused = cycleDay !== null && cycleDay > 38;

  let predictedWindow: PmosInsights["predictedWindow"] = null;
  if (
    latestStart &&
    avgCycleLength !== null &&
    minCycleLength !== null &&
    maxCycleLength !== null &&
    !predictionsPaused
  ) {
    const lowOffset = Math.max(21, minCycleLength - 1);
    const highOffset = Math.max(lowOffset + 3, maxCycleLength + 1);
    const startIso = addDays(latestStart, lowOffset);
    const endIso = addDays(latestStart, highOffset);
    predictedWindow = {
      startIso,
      endIso,
      label: `${formatShortDate(startIso)} – ${formatShortDate(endIso)}`,
      startDayOfMonth: Number(startIso.slice(8, 10)),
      endDayOfMonth: Number(endIso.slice(8, 10)),
    };
  }

  const todayLog = logs.find((l) => l.date === todayIso);
  let phase: PmosPhase = "untracked";
  let phaseLabel = "Symptom-first logging";

  if (cycleDay !== null) {
    if (cycleDay <= 5 || (todayLog && todayLog.flow !== "none")) {
      phase = "menstrual";
      phaseLabel = "Menstrual · Rest & iron care";
    } else if (cycleDay <= 13) {
      phase = "follicular";
      phaseLabel = "Follicular · Rising clarity";
    } else if (cycleDay <= 17) {
      phase = "ovulatory";
      phaseLabel = "Mid-cycle · Peak output window";
    } else if (cycleDay <= 38) {
      phase = "luteal";
      phaseLabel = "Luteal · Glucose & stress buffer";
    } else {
      phase = "extended";
      phaseLabel = "Extended cycle · Gentle observation";
    }
  }

  // Context-aware, non-punitive PMOS suggestions
  const suggestions: PmosSuggestion[] = [];
  if (phase === "menstrual" || (todayLog && todayLog.energy <= 2)) {
    suggestions.push({
      id: "low-energy-sync",
      title: "Lighten Today's Desk",
      body: "Switch Today to Low-Energy mode so only your essential anchors stay visible.",
      recommendedEnergy: "low",
    });
  } else if (phase === "follicular" || phase === "ovulatory") {
    suggestions.push({
      id: "follicular-sprint",
      title: "Good window for deep work",
      body: "Follicular energy tends to be steadier—great for tough assignments or strength sessions.",
      recommendedEnergy: "high",
    });
  }

  if (todayLog?.cravings === "strong" || phase === "luteal") {
    suggestions.push({
      id: "glucose-buffer",
      title: "Steady blood sugar buffer",
      body: "Pair carbs with protein/fiber first, or take a 10-minute walk after meals to smooth glucose dips.",
    });
  }

  if (predictionsPaused) {
    suggestions.push({
      id: "extended-reassurance",
      title: "Predictions gently paused",
      body: "Longer cycles are common with PMOS. Keep logging energy and symptoms—strict countdowns stay off.",
    });
  }

  if (suggestions.length === 0) {
    suggestions.push({
      id: "baseline-log",
      title: "Build your personal baseline",
      body: "Log 2+ cycle starts and a week of energy check-ins to surface your own PMOS patterns.",
    });
  }

  // Top recurring signals
  const counts = new Map<string, number>();
  for (const log of logs) {
    for (const sym of log.symptoms) {
      counts.set(sym, (counts.get(sym) ?? 0) + 1);
    }
    for (const mood of log.moodTags) {
      if (mood !== "calm" && mood !== "rested") {
        counts.set(mood, (counts.get(mood) ?? 0) + 1);
      }
    }
  }
  const topSignals = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([key, count]) => ({ label: SIGNAL_LABELS[key] || key, count }));

  // Recent 14-30 day series for SVG trendline
  const recentLogs = [...logs]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-21);

  const recentSeries: PmosSeriesPoint[] = recentLogs.map((l) => {
    const cravingWeight = l.cravings === "strong" ? 2 : l.cravings === "mild" ? 1 : 0;
    const rawLoad = l.symptoms.length * 0.8 + cravingWeight;
    return {
      date: l.date,
      shortLabel: formatShortDate(l.date),
      energy: l.energy,
      loadScore: Math.min(5, Math.round(rawLoad * 10) / 10),
      flow: l.flow,
    };
  });

  const avgEnergy =
    logs.length > 0
      ? Math.round((logs.reduce((s, l) => s + l.energy, 0) / logs.length) * 10) / 10
      : null;

  return {
    cycleDay,
    latestStart,
    phase,
    phaseLabel,
    predictionsPaused,
    cycleLengths,
    avgCycleLength,
    minCycleLength,
    maxCycleLength,
    predictedWindow,
    suggestions,
    topSignals,
    recentSeries,
    avgEnergy,
  };
}

export function buildDoctorSummaryText(
  insights: PmosInsights,
  logs: PmosDailyLog[],
  experiment?: PmosExperiment | null
): string {
  const lines = [
    "Untangle — Period and symptom summary",
    `Generated: ${getTodayIso()}`,
    `Logged daily check-ins: ${logs.length}`,
    insights.avgCycleLength !== null
      ? `Cycle length: avg ${insights.avgCycleLength} days (range ${insights.minCycleLength}–${insights.maxCycleLength} days across ${insights.cycleLengths.length} cycles)`
      : "Cycle length: < 2 completed cycles logged",
    insights.avgEnergy !== null ? `Average energy: ${insights.avgEnergy} / 5` : "Average energy: N/A",
    insights.topSignals.length > 0
      ? `Top recurring signals: ${insights.topSignals.map((s) => `${s.label} (${s.count}d)`).join(", ")}`
      : "Top recurring signals: None logged yet",
  ];
  if (experiment) {
    lines.push(
      `Active self-experiment: ${experiment.title} (started ${experiment.startDate}, ${experiment.targetWeeks}-week horizon)`
    );
  }
  return lines.join("\n");
}

export function buildPmosCsv(logs: PmosDailyLog[]): string {
  const header = "date,flow,energy,cravings,mood_tags,symptoms,care_checks,note";
  const rows = [...logs]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((l) => {
      const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
      return [
        l.date,
        l.flow,
        String(l.energy),
        l.cravings,
        esc(l.moodTags.join("; ")),
        esc(l.symptoms.join("; ")),
        esc(l.careChecks.join("; ")),
        esc(l.note ?? ""),
      ].join(",");
    });
  return [header, ...rows].join("\n");
}
