"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  Check,
  Copy,
  Download,
  Plus,
  TrendingUp,
  X,
} from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { CustomDatePicker, formatIsoToDdMmYyyy } from "@/components/CustomDatePicker";
import {
  PmosCareCheck,
  PmosCravings,
  PmosDailyLog,
  PmosFlow,
  PmosMoodTag,
  PmosSymptom,
} from "@/types/untangle";
import {
  buildDoctorSummaryText,
  buildPmosCsv,
  computePmosInsights,
  getTodayIso,
} from "@/lib/pmosAnalytics";
import { trackEvent } from "@/lib/analytics";

const FLOW_OPTIONS: { id: PmosFlow; label: string }[] = [
  { id: "none", label: "None" },
  { id: "spotting", label: "Spotting" },
  { id: "light", label: "Light" },
  { id: "medium", label: "Medium" },
  { id: "heavy", label: "Heavy" },
];

const CRAVING_OPTIONS: { id: PmosCravings; label: string }[] = [
  { id: "none", label: "No cravings" },
  { id: "mild", label: "Mild cravings" },
  { id: "strong", label: "Strong cravings" },
];

const MOOD_OPTIONS: { id: PmosMoodTag; label: string }[] = [
  { id: "calm", label: "Calm" },
  { id: "rested", label: "Rested" },
  { id: "overwhelmed", label: "Overwhelmed" },
  { id: "anxious", label: "Anxious" },
  { id: "irritable", label: "Irritable" },
  { id: "foggy", label: "Brain fog" },
];

const SYMPTOM_OPTIONS: { id: PmosSymptom; label: string; pmosOnly?: boolean }[] = [
  { id: "bloating", label: "Bloating" },
  { id: "cramps", label: "Cramps" },
  { id: "acne", label: "Acne", pmosOnly: true },
  { id: "hair_shedding", label: "Hair shedding", pmosOnly: true },
  { id: "fatigue", label: "Tired" },
  { id: "headache", label: "Headache" },
];

const CARE_OPTIONS: { id: PmosCareCheck; label: string; pmosOnly?: boolean }[] = [
  { id: "protein_breakfast", label: "Ate protein at breakfast", pmosOnly: true },
  { id: "post_meal_walk", label: "Walked 10 minutes after a meal", pmosOnly: true },
  { id: "meds_supplements", label: "Took medicine or supplements" },
  { id: "hydrated", label: "Drank enough water" },
];

function toggleInList<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function PmosPackCard() {
  const {
    state,
    logPmosPeriodStart,
    removePmosPeriodStart,
    upsertPmosLog,
    removePmosLog,
    setPmosEnabled,
  } = useUntangle();
  const pmosEnabled = state.packData.pmosEnabled ?? false;

  const todayIso = getTodayIso();
  const periodStarts = useMemo(
    () => state.packData.pmosPeriodStarts ?? [],
    [state.packData.pmosPeriodStarts]
  );
  const logs = useMemo(() => state.packData.pmosLogs ?? [], [state.packData.pmosLogs]);
  const experiment = state.packData.pmosExperiment ?? null;

  const insights = useMemo(
    () => computePmosInsights(periodStarts, logs, todayIso),
    [periodStarts, logs, todayIso]
  );

  // Check-in stepper state
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [logDate, setLogDate] = useState(todayIso);
  const existingForDate = logs.find((l) => l.date === logDate);

  const [flow, setFlow] = useState<PmosFlow>(existingForDate?.flow ?? "none");
  const [energy, setEnergy] = useState<1 | 2 | 3 | 4 | 5>(existingForDate?.energy ?? 3);
  const [cravings, setCravings] = useState<PmosCravings>(existingForDate?.cravings ?? "none");
  const [moodTags, setMoodTags] = useState<PmosMoodTag[]>(existingForDate?.moodTags ?? []);
  const [symptoms, setSymptoms] = useState<PmosSymptom[]>(existingForDate?.symptoms ?? []);
  const [careChecks, setCareChecks] = useState<PmosCareCheck[]>(existingForDate?.careChecks ?? []);
  const [note, setNote] = useState(existingForDate?.note ?? "");
  const [savedToast, setSavedToast] = useState("");

  // Past period start picker
  const [pastStartInput, setPastStartInput] = useState("");
  const [showPastPicker, setShowPastPicker] = useState(false);

  const [copiedSummary, setCopiedSummary] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const loadDateIntoForm = (nextDate: string) => {
    setLogDate(nextDate);
    const match = logs.find((l) => l.date === nextDate);
    setFlow(match?.flow ?? "none");
    setEnergy(match?.energy ?? 3);
    setCravings(match?.cravings ?? "none");
    setMoodTags(match?.moodTags ?? []);
    setSymptoms(match?.symptoms ?? []);
    setCareChecks(match?.careChecks ?? []);
    setNote(match?.note ?? "");
  };

  const handleSaveCheckIn = () => {
    const payload: PmosDailyLog = {
      date: logDate,
      flow,
      energy,
      cravings,
      moodTags,
      symptoms,
      careChecks,
      note: note.trim() || undefined,
    };
    upsertPmosLog(payload);
    if (flow !== "none" && !periodStarts.includes(logDate)) {
      // Only auto-suggest if no start in last 14 days
      const recentStart = periodStarts.some((s) => {
        const diff =
          (new Date(`${logDate}T00:00:00`).getTime() -
            new Date(`${s}T00:00:00`).getTime()) /
          (1000 * 60 * 60 * 24);
        return Math.abs(diff) <= 10;
      });
      if (!recentStart) {
        logPmosPeriodStart(logDate);
      }
    }
    setSavedToast(`Saved for ${formatIsoToDdMmYyyy(logDate)}.`);
    trackEvent("pmos_checkin_saved", { step });
    setTimeout(() => setSavedToast(""), 2400);
  };

  const handleCopyDoctorSummary = () => {
    const text = buildDoctorSummaryText(insights, logs, experiment);
    navigator.clipboard.writeText(text);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2200);
  };

  const handleExportCsv = () => {
    const csv = buildPmosCsv(logs);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `untangle-pmos-logs-${todayIso}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // SVG Chart 1: Energy vs Symptom/Craving Load (last up to 21 logs)
  const series = insights.recentSeries;
  const chartW = 520;
  const chartH = 140;
  const padX = 18;
  const padY = 16;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;

  const toChartX = (idx: number, total: number) =>
    total <= 1 ? padX + innerW / 2 : padX + (idx / (total - 1)) * innerW;
  const toChartY = (val: number) => padY + innerH - ((val - 0) / 5) * innerH;

  const energyPath =
    series.length >= 2
      ? series
          .map((p, i) => `${i === 0 ? "M" : "L"} ${toChartX(i, series.length)} ${toChartY(p.energy)}`)
          .join(" ")
      : "";
  const loadPath =
    series.length >= 2
      ? series
          .map(
            (p, i) => `${i === 0 ? "M" : "L"} ${toChartX(i, series.length)} ${toChartY(p.loadScore)}`
          )
          .join(" ")
      : "";

  // SVG Chart 2: Cycle Length Trendline
  const cLengths = insights.cycleLengths;
  const cycW = 360;
  const cycH = 110;
  const cycMin = Math.min(20, ...(cLengths.map((c) => c.lengthDays)));
  const cycMax = Math.max(45, ...(cLengths.map((c) => c.lengthDays)));
  const toCycX = (idx: number, total: number) =>
    total <= 1 ? cycW / 2 : 20 + (idx / (total - 1)) * (cycW - 40);
  const toCycY = (len: number) =>
    16 + (cycH - 32) - ((len - cycMin) / Math.max(1, cycMax - cycMin)) * (cycH - 32);

  const cyclePath =
    cLengths.length >= 2
      ? cLengths
          .map((c, i) => `${i === 0 ? "M" : "L"} ${toCycX(i, cLengths.length)} ${toCycY(c.lengthDays)}`)
          .join(" ")
      : "";

  const activeHover = hoveredIdx !== null ? series[hoveredIdx] : null;

  return (
    <section className="lg:col-span-2 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-6">
      {/* 1. Header & Non-Punitive Cycle Status */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Activity className="size-4 text-[var(--accent-terracotta)]" />
            <h2 className="font-display font-medium text-xl tracking-tight">
              Period tracker
            </h2>
            {pmosEnabled && (
              <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                PMOS fields on
              </span>
            )}
          </div>
          <label className="flex w-fit cursor-pointer items-center gap-2 py-1 text-xs text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={pmosEnabled}
              onChange={(e) => setPmosEnabled(e.target.checked)}
              className="size-4 cursor-pointer accent-[var(--accent-terracotta)]"
            />
            <span>
              I have PMOS{" "}
              <span className="text-[var(--text-secondary)]">
                (Polyendocrine Metabolic Ovarian Syndrome). Shows extra fields for PMOS.
              </span>
            </span>
          </label>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
            {insights.cycleDay !== null ? (
              <>
                <span>
                  <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                    Day {insights.cycleDay} of your cycle
                  </span>{" "}
                  · {insights.phaseLabel}
                </span>
                {insights.latestStart && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] tabular-nums">
                    Period started {formatIsoToDdMmYyyy(insights.latestStart)}
                    <button
                      type="button"
                      onClick={() => removePmosPeriodStart(insights.latestStart!)}
                      aria-label={`Remove period start date ${formatIsoToDdMmYyyy(insights.latestStart)}`}
                      title="Remove this period start date"
                      className="text-[var(--text-secondary)] hover:text-[var(--accent-terracotta)]"
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                )}
              </>
            ) : (
              <span>Add a daily check-in or the date your period started. You can do this at any time.</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {periodStarts.includes(todayIso) ? (
            <button
              type="button"
              onClick={() => removePmosPeriodStart(todayIso)}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-terracotta)]/40 bg-[var(--accent-terracotta)]/12 px-3.5 py-1.5 text-xs font-medium text-[var(--accent-terracotta)]"
            >
              <Check className="size-3.5" />
              <span>Period started today · Remove</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => logPmosPeriodStart(todayIso)}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-terracotta)] px-3.5 py-1.5 text-xs font-medium text-white"
            >
              <Plus className="size-3.5" />
              <span>My period started today</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowPastPicker((v) => !v)}
            className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            {showPastPicker ? "Hide dates" : "Add an earlier start date"}
          </button>
        </div>
      </div>

      {/* Optional Past Period Start Picker & Logged Starts */}
      {showPastPicker && (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <CustomDatePicker
              value={pastStartInput}
              onChange={setPastStartInput}
              maxDate={todayIso}
              align="left"
              placeholder="Select a date (DD/MM/YYYY)"
              ariaLabel="Past period start date"
            />
            <button
              type="button"
              disabled={!pastStartInput}
              onClick={() => {
                if (!pastStartInput) return;
                logPmosPeriodStart(pastStartInput);
                setPastStartInput("");
              }}
              className="btn-tactile rounded-full bg-[var(--text-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg-canvas)] disabled:opacity-40"
            >
              Add start date
            </button>
          </div>
          {periodStarts.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[var(--text-secondary)]">Period start dates:</span>
              {periodStarts.map((d) => (
                <span
                  key={d}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] tabular-nums"
                >
                  {formatIsoToDdMmYyyy(d)}
                  <button
                    type="button"
                    onClick={() => removePmosPeriodStart(d)}
                    aria-label={`Remove ${formatIsoToDdMmYyyy(d)}`}
                    className="text-[var(--text-secondary)] hover:text-[var(--accent-terracotta)]"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. 15-Second Guided Check-In */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">Daily check-in</h3>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Record your bleeding, energy and symptoms. Your cycle does not have to be regular.
              </p>
            </div>
            <CustomDatePicker
              value={logDate}
              onChange={loadDateIntoForm}
              maxDate={todayIso}
              align="right"
              ariaLabel="Date of the check-in"
            />
          </div>

          {/* Stepper Pills */}
          <div className="grid grid-cols-3 gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
            {[
              { id: 1 as const, label: "1. Bleeding" },
              { id: 2 as const, label: "2. Symptoms" },
              { id: 3 as const, label: "3. Self-care" },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`btn-tactile rounded-full py-1.5 text-xs font-medium transition-colors ${
                  step === s.id
                    ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Step 1: Flow */}
          {step === 1 && (
            <div className="space-y-4 pt-1">
              <div>
                <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                  Bleeding today
                </div>
                <div className="flex flex-wrap gap-2">
                  {FLOW_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFlow(opt.id)}
                      className={`btn-tactile rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                        flow === opt.id
                          ? "border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)]/15 text-[var(--accent-terracotta)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                  Your energy level (1 = very low, 5 = high)
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {([1, 2, 3, 4, 5] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setEnergy(lvl)}
                      className={`btn-tactile rounded-xl border py-2 text-xs font-semibold tabular-nums ${
                        energy === lvl
                          ? "border-[var(--accent-sage)] bg-[var(--accent-sage)]/15 text-[var(--accent-sage)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveCheckIn}
                    className="btn-tactile rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
                  >
                    Save
                  </button>
                  {savedToast && (
                    <span className="text-xs font-medium text-[var(--accent-sage)]">
                      {savedToast}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  Add more details →
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Metabolic, Mood & Endocrine Signals */}
          {step === 2 && (
            <div className="space-y-4 pt-1">
              {pmosEnabled && (
              <div>
                <div className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  Food and sugar cravings
                </div>
                <div className="flex flex-wrap gap-2">
                  {CRAVING_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCravings(opt.id)}
                      className={`btn-tactile rounded-full border px-3 py-1.5 text-xs font-medium ${
                        cravings === opt.id
                          ? "border-[var(--accent-ochre)] bg-[var(--accent-ochre)]/20 text-[var(--text-primary)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              )}

              <div>
                <div className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  Mood
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {MOOD_OPTIONS.map((m) => {
                    const active = moodTags.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMoodTags((prev) => toggleInList(prev, m.id))}
                        className={`btn-tactile rounded-full border px-3 py-1 text-xs ${
                          active
                            ? "border-[var(--accent-slate)] bg-[var(--accent-slate)]/15 font-medium text-[var(--accent-slate)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  Body symptoms
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SYMPTOM_OPTIONS.filter((o) => pmosEnabled || !o.pmosOnly).map((s) => {
                    const active = symptoms.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSymptoms((prev) => toggleInList(prev, s.id))}
                        className={`btn-tactile rounded-full border px-3 py-1 text-xs ${
                          active
                            ? "border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)]/15 font-medium text-[var(--accent-terracotta)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="btn-tactile rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
                >
                  Next: Self-care →
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Supportive Care & Note */}
          {step === 3 && (
            <div className="space-y-4 pt-1">
              <div>
                <div className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  Healthy habits today (select all that you did)
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {CARE_OPTIONS.filter((o) => pmosEnabled || !o.pmosOnly).map((c) => {
                    const checked = careChecks.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCareChecks((prev) => toggleInList(prev, c.id))}
                        className={`btn-tactile flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs ${
                          checked
                            ? "border-[var(--accent-sage)]/60 bg-[var(--accent-sage)]/12 font-medium text-[var(--text-primary)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                        }`}
                      >
                        <span
                          className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${
                            checked
                              ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white"
                              : "border-[var(--border-hairline)]"
                          }`}
                        >
                          {checked && <Check className="size-2.5" />}
                        </span>
                        <span>{c.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Note (optional). For example: sleep, stress or a lab test"
                className="w-full rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs focus:border-[var(--text-primary)] focus:outline-none"
              />

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  ← Back
                </button>
                <div className="flex items-center gap-2">
                  {savedToast && (
                    <span className="text-xs font-medium text-[var(--accent-sage)]">
                      {savedToast}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveCheckIn}
                    className="btn-tactile rounded-full bg-[var(--text-primary)] px-5 py-2 text-xs font-medium text-[var(--bg-canvas)]"
                  >
                    Save check-in
                  </button>
                </div>
              </div>
            </div>
          )}

          {logs.length > 0 && (
            <div className="border-t border-[var(--border-hairline)] pt-3">
              <div className="mb-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                Saved check-ins. Select a date to change it. Select × to delete it.
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[...logs]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .slice(0, 7)
                  .map((l) => (
                    <span
                      key={l.date}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] tabular-nums ${
                        l.date === logDate
                          ? "border-[var(--text-primary)] bg-[var(--bg-surface)] font-medium"
                          : "border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 text-[var(--text-secondary)]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => loadDateIntoForm(l.date)}
                        className="hover:text-[var(--text-primary)]"
                      >
                        {formatIsoToDdMmYyyy(l.date)} · Energy {l.energy}
                      </button>
                      <button
                        type="button"
                        onClick={() => removePmosLog(l.date)}
                        aria-label={`Delete check-in for ${formatIsoToDdMmYyyy(l.date)}`}
                        className="text-[var(--text-secondary)] hover:text-[var(--accent-terracotta)]"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
              </div>
            </div>
          )}
      </div>

      {/* 3. Data Analytics & SVG Trendlines */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Energy vs Symptom/Craving Load Trendline */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5 lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="size-4 text-[var(--accent-sage)]" />
              <h3 className="text-sm font-semibold">Energy and symptoms over time</h3>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1">
                <span className="size-2 rounded-full bg-[var(--accent-sage)]" /> Energy
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="size-2 rounded-full bg-[var(--accent-terracotta)]" /> Symptoms
              </span>
            </div>
          </div>

          {series.length < 2 ? (
            <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
              Add 2 or more daily check-ins to see this chart.
            </p>
          ) : (
            <div>
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="h-36 w-full overflow-visible"
                role="img"
                aria-label="Chart of energy and symptoms over time"
              >
                {[1, 3, 5].map((tick) => (
                  <line
                    key={tick}
                    x1={padX}
                    y1={toChartY(tick)}
                    x2={chartW - padX}
                    y2={toChartY(tick)}
                    stroke="var(--border-hairline)"
                    strokeDasharray="3 4"
                  />
                ))}
                <path
                  d={loadPath}
                  fill="none"
                  stroke="var(--accent-terracotta)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={energyPath}
                  fill="none"
                  stroke="var(--accent-sage)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {series.map((p, i) => {
                  const x = toChartX(i, series.length);
                  return (
                    <g
                      key={p.date}
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="cursor-pointer"
                    >
                      <circle cx={x} cy={toChartY(p.loadScore)} r={3} fill="var(--accent-terracotta)" />
                      <circle cx={x} cy={toChartY(p.energy)} r={3.5} fill="var(--accent-sage)" />
                    </g>
                  );
                })}
              </svg>
              <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--text-secondary)] tabular-nums">
                <span>
                  {activeHover
                    ? `${activeHover.shortLabel}: Energy ${activeHover.energy}/5 · Symptoms ${activeHover.loadScore}/5 · Bleeding: ${FLOW_OPTIONS.find((f) => f.id === activeHover.flow)?.label ?? activeHover.flow}`
                    : `${series[0].shortLabel} → ${series[series.length - 1].shortLabel} (${series.length} days)`}
                </span>
                {insights.avgEnergy !== null && <span>Average energy {insights.avgEnergy}/5</span>}
              </div>
            </div>
          )}
        </div>

        {/* Cycle Variability Trendline + Doctor Export */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5 lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Length of your cycles</h3>
              {insights.avgCycleLength !== null && (
                <span className="text-xs font-medium text-[var(--accent-slate)] tabular-nums">
                  Average {insights.avgCycleLength} days
                </span>
              )}
            </div>

            {cLengths.length < 2 ? (
              <p className="py-4 text-xs text-[var(--text-secondary)]">
                Add 3 period start dates to see this chart. 3 dates give 2 full cycles.
              </p>
            ) : (
              <svg viewBox={`0 0 ${cycW} ${cycH}`} className="h-28 w-full overflow-visible">
                <path
                  d={cyclePath}
                  fill="none"
                  stroke="var(--accent-slate)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {cLengths.map((c, i) => (
                  <g key={c.startDate}>
                    <circle
                      cx={toCycX(i, cLengths.length)}
                      cy={toCycY(c.lengthDays)}
                      r={3.5}
                      fill="var(--accent-slate)"
                    />
                    <text
                      x={toCycX(i, cLengths.length)}
                      y={toCycY(c.lengthDays) - 8}
                      textAnchor="middle"
                      fontSize="10"
                      fill="var(--text-secondary)"
                    >
                      {c.lengthDays}d
                    </text>
                  </g>
                ))}
              </svg>
            )}

            {insights.topSignals.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Most common symptoms
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {insights.topSignals.map((sig) => (
                    <span
                      key={sig.label}
                      className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] tabular-nums"
                    >
                      {sig.label} · {sig.count} {sig.count === 1 ? "day" : "days"}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyDoctorSummary}
                className="btn-tactile inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
              >
                <Copy className="size-3.5" />
                <span>{copiedSummary ? "Summary copied" : "Copy summary for your doctor"}</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={logs.length === 0}
                className="btn-tactile inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)] disabled:opacity-40"
              >
                <Download className="size-3.5" />
                <span>Download CSV</span>
              </button>
            </div>
            <p className="text-[10px] text-[var(--text-secondary)]">
              This is for your own records only. It is not medical advice. Talk to a doctor about your health.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
