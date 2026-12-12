"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  BookOpen,
  Check,
  Download,
  Flag,
  Heart,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  Utensils,
  Wallet,
  X,
} from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { CustomPack, CustomPackBlock, PackId, TRACK_COLORS, TrackColor } from "@/types/untangle";
import { CustomSelect } from "@/components/CustomSelect";
import {
  CURRENCIES,
  CurrencyCode,
  DEFAULT_CURRENCY,
  currencySymbol,
  formatMoney,
  isCurrencyCode,
} from "@/lib/currency";
import { PmosPackCard } from "@/components/packs/PmosPackCard";
import {
  CalmBarChart,
  CalmProgressRing,
  CalmStackedBar,
  CalmTrendLine,
} from "@/components/CalmCharts";

const COLOR_DOT: Record<TrackColor, string> = {
  terracotta: "bg-[var(--accent-terracotta)]",
  sage: "bg-[var(--accent-sage)]",
  ochre: "bg-[var(--accent-ochre)]",
  slate: "bg-[var(--accent-slate)]",
  lavender: "bg-[var(--accent-lavender)]",
  rose: "bg-[var(--accent-rose)]",
  teal: "bg-[var(--accent-teal)]",
};

const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const COLOR_NAME: Record<TrackColor, string> = {
  terracotta: "orange",
  sage: "green",
  ochre: "yellow",
  slate: "blue",
  lavender: "lavender",
  rose: "rose",
  teal: "teal",
};

export function PacksView() {
  const {
    state,
    togglePack,
    addCustomPack,
    importCustomPack,
    toggleCustomPack,
    deleteCustomPack,
    updateCustomPackBlock,
    setMoneyCap,
    setMoneyCurrency,
    addExpense,
    deleteExpense,
    addStudyAssignment,
    deleteStudyAssignment,
    updateMeal,
  } = useUntangle();

  // Custom Pack Builder & Import/Export state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [builderTitle, setBuilderTitle] = useState("");
  const [builderDesc, setBuilderDesc] = useState("");
  const [builderAuthor, setBuilderAuthor] = useState("");
  const [builderColor, setBuilderColor] = useState<TrackColor>("sage");
  const [includeChecklist, setIncludeChecklist] = useState(true);
  const [checklistSeed, setChecklistSeed] = useState("Choose your goal for this week\nFinish 1 work session");
  const [includeRotation, setIncludeRotation] = useState(false);
  const [includeCountdown, setIncludeCountdown] = useState(false);
  const [includeNotes, setIncludeNotes] = useState(true);
  const [importNotice, setImportNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDeletePackId, setConfirmDeletePackId] = useState<string | null>(null);
  const [checkDrafts, setCheckDrafts] = useState<Record<string, string>>({});
  const [countdownDrafts, setCountdownDrafts] = useState<Record<string, { label: string; days: string }>>({});

  // Pomodoro state
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  // Laps store the elapsed seconds at the moment the user selected "Lap"
  const [laps, setLaps] = useState<number[]>([]);

  // Study assignment form
  const [assignTitle, setAssignTitle] = useState("");
  const [assignSubject, setAssignSubject] = useState("");
  const [assignDays, setAssignDays] = useState("3");

  // Money form & cap editor
  const [expLabel, setExpLabel] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expCategory, setExpCategory] = useState<"Food" | "Transit" | "Bills" | "Fun">("Food");
  const budgetPeriod = state.packData.budgetPeriod ?? "weekly";
  const currency: CurrencyCode = isCurrencyCode(state.packData.currency)
    ? state.packData.currency
    : DEFAULT_CURRENCY;
  const money = (n: number) => formatMoney(n, currency);
  const symbol = currencySymbol(currency);
  const [showCapEditor, setShowCapEditor] = useState(false);
  const [capDraft, setCapDraft] = useState(
    state.packData.weeklyBudget > 0 ? String(state.packData.weeklyBudget) : ""
  );
  const [periodDraft, setPeriodDraft] = useState<"weekly" | "monthly">(budgetPeriod);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const elapsedSeconds = 25 * 60 - secondsLeft;
  const formatClock = (total: number) =>
    `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

  const totalSpent = state.packData.expenses.reduce((s, e) => s + e.amount, 0);
  const safeToSpend = Math.max(0, state.packData.weeklyBudget - totalSpent);

  const packMeta: { id: PackId; title: string; desc: string; icon: React.ReactNode }[] = [
    {
      id: "study",
      title: "Study and focus",
      desc: "A 25-minute focus timer and a list of due dates",
      icon: <BookOpen className="size-4 text-[var(--accent-slate)]" />,
    },
    {
      id: "money",
      title: "Money",
      desc: "See how much money you have left. Write down what you spend.",
      icon: <Wallet className="size-4 text-[var(--accent-terracotta)]" />,
    },
    {
      id: "meals",
      title: "Meals",
      desc: "Plan a meal for each day of the week",
      icon: <Utensils className="size-4 text-[var(--accent-sage)]" />,
    },
    {
      id: "cycling",
      title: "Self-care",
      desc: "A self-care activity for each day of the week",
      icon: <Heart className="size-4 text-[var(--accent-ochre)]" />,
    },
    {
      id: "pmos",
      title: "Period tracker",
      desc: "Track your period, symptoms and energy. Optional: extra fields for PMOS.",
      icon: <Activity className="size-4 text-[var(--accent-terracotta)]" />,
    },
  ];

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(expAmount);
    if (!expLabel.trim() || Number.isNaN(amt) || amt <= 0) return;
    addExpense(expLabel, amt, expCategory);
    setExpLabel("");
    setExpAmount("");
  };

  const handleCreateCustomPack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!builderTitle.trim()) return;
    const blocks: CustomPackBlock[] = [];
    const now = Date.now();

    if (includeChecklist) {
      const lines = checklistSeed
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      blocks.push({
        id: `blk-${now}-chk`,
        type: "checklist",
        title: "Checklist",
        items: (lines.length > 0 ? lines : ["First item"]).map((label, i) => ({
          id: `ci-${now}-${i}`,
          label,
          done: false,
        })),
      });
    }
    if (includeRotation) {
      blocks.push({
        id: `blk-${now}-rot`,
        type: "rotation",
        title: "Plan for each day",
        days: WEEK_DAYS.map((day) => ({ day, focus: "" })),
      });
    }
    if (includeCountdown) {
      blocks.push({
        id: `blk-${now}-cnt`,
        type: "countdown",
        title: "Deadlines",
        items: [{ id: `cd-${now}-0`, label: "First deadline", daysLeft: 7 }],
      });
    }
    if (includeNotes) {
      blocks.push({
        id: `blk-${now}-not`,
        type: "notes",
        title: "Notes",
        content: "",
      });
    }

    addCustomPack({
      title: builderTitle,
      description: builderDesc,
      author: builderAuthor.trim() || undefined,
      color: builderColor,
      blocks,
    });

    setBuilderTitle("");
    setBuilderDesc("");
    setBuilderAuthor("");
    setShowBuilder(false);
  };

  const handleExportPack = (pack: CustomPack) => {
    const template = {
      title: pack.title,
      description: pack.description,
      color: pack.color,
      author: pack.author,
      blocks: pack.blocks.map((b) =>
        b.type === "checklist"
          ? { ...b, items: b.items.map((it) => ({ ...it, done: false })) }
          : b
      ),
    };
    const blob = new Blob([JSON.stringify(template, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = pack.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    a.href = url;
    a.download = `${slug || "custom"}.untangle-pack.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importCustomPack(text);
    setImportNotice({
      ok: res.ok,
      text: res.ok
        ? `Added the pack "${res.title}".`
        : res.error ?? "Could not import this pack. Select a .untangle-pack.json file.",
    });
    e.target.value = "";
    setTimeout(() => setImportNotice(null), 3500);
  };

  const customPacks = state.customPacks ?? [];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 pb-[calc(env(safe-area-inset-bottom)+9rem)] sm:px-6 md:max-w-none md:pt-3 md:pr-3 md:pb-14 md:pl-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display tracking-tight font-medium text-2xl text-balance sm:text-3xl">
            Packs
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)] text-pretty">
            Turn on only the packs that you need. Packs that are off stay hidden.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--bg-subtle)]"
          >
            <Upload className="size-3.5" />
            <span>Import pack</span>
          </button>
          <button
            type="button"
            onClick={() => setShowBuilder((s) => !s)}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-canvas)]"
          >
            <Plus className="size-3.5" />
            <span>Create pack</span>
          </button>
        </div>
      </div>

      {importNotice && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-2.5 text-xs ${
            importNotice.ok
              ? "border-[var(--accent-sage)]/40 bg-[var(--accent-sage)]/10 text-[var(--text-primary)]"
              : "border-[var(--accent-terracotta)]/40 bg-[var(--accent-terracotta)]/10 text-[var(--accent-terracotta)]"
          }`}
        >
          {importNotice.text}
        </div>
      )}

      {/* Custom Pack Builder */}
      {showBuilder && (
        <form
          onSubmit={handleCreateCustomPack}
          className="animate-panel-in space-y-4 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Create your own pack</h2>
            <span className="text-xs text-[var(--text-secondary)]">
              You can save it as a .untangle-pack.json file
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={builderTitle}
              onChange={(e) => setBuilderTitle(e.target.value)}
              placeholder="Pack name (for example: Garden)"
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[var(--text-primary)] focus:outline-none"
              required
            />
            <input
              type="text"
              value={builderDesc}
              onChange={(e) => setBuilderDesc(e.target.value)}
              placeholder="Short description"
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[var(--text-primary)] focus:outline-none"
            />
            <input
              type="text"
              value={builderAuthor}
              onChange={(e) => setBuilderAuthor(e.target.value)}
              placeholder="Your name (optional)"
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[var(--text-primary)] focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              Select the parts to include
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: "Checklist", checked: includeChecklist, toggle: () => setIncludeChecklist((v) => !v) },
                { label: "Plan for each day", checked: includeRotation, toggle: () => setIncludeRotation((v) => !v) },
                { label: "Deadlines", checked: includeCountdown, toggle: () => setIncludeCountdown((v) => !v) },
                { label: "Notes", checked: includeNotes, toggle: () => setIncludeNotes((v) => !v) },
              ].map((blk) => (
                <button
                  key={blk.label}
                  type="button"
                  onClick={blk.toggle}
                  className={`btn-tactile rounded-full border px-3 py-1.5 text-xs font-medium ${
                    blk.checked
                      ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                  }`}
                >
                  {blk.label}
                </button>
              ))}
            </div>
          </div>

          {includeChecklist && (
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Checklist items (type 1 item on each line)
              </label>
              <textarea
                rows={2}
                value={checklistSeed}
                onChange={(e) => setChecklistSeed(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs focus:border-[var(--text-primary)] focus:outline-none"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-secondary)]">Color:</span>
              {TRACK_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setBuilderColor(c)}
                  aria-label={`Select the color ${COLOR_NAME[c]}`}
                  className={`size-5 rounded-full ${COLOR_DOT[c]} ${
                    builderColor === c ? "ring-2 ring-[var(--text-primary)] ring-offset-2" : ""
                  }`}
                />
              ))}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowBuilder(false)}
                className="rounded-full px-3.5 py-1.5 text-xs text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-tactile rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
              >
                Create pack
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Pack Toggles */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {packMeta.map((p) => {
          const active = state.settings.activePacks.includes(p.id);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => togglePack(p.id)}
              className={`btn-tactile flex items-start justify-between rounded-2xl border p-4 text-left ${active
                ? "border-[var(--text-primary)] bg-[var(--bg-surface)]"
                : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] opacity-70"
                }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {p.icon}
                  <span className="text-sm font-semibold">{p.title}</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">{p.desc}</p>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${active
                  ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                  : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                  }`}
              >
                {active ? "On" : "Off"}
              </span>
            </button>
          );
        })}

        {customPacks.map((cp) => {
          const isConfirming = confirmDeletePackId === cp.id;
          return (
            <div
              key={cp.id}
              className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-colors ${
                cp.enabled
                  ? "border-[var(--text-primary)] bg-[var(--bg-surface)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] opacity-75"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleCustomPack(cp.id)}
                  className="min-w-0 flex-1 space-y-1 text-left"
                >
                  <div className="flex items-center gap-2">
                    <span className={`size-2.5 shrink-0 rounded-full ${COLOR_DOT[cp.color]}`} />
                    <span className="truncate text-sm font-semibold">{cp.title}</span>
                  </div>
                  <p className="truncate text-xs text-[var(--text-secondary)]">
                    {cp.description || "Your pack"}
                  </p>
                </button>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleCustomPack(cp.id)}
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      cp.enabled
                        ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                        : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {cp.enabled ? "On" : "Off"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeletePackId(isConfirming ? null : cp.id)}
                    aria-label={`Delete ${cp.title}`}
                    title={`Delete ${cp.title}`}
                    className="btn-tactile flex size-6 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent-terracotta)]"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>

              {isConfirming && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--accent-terracotta)]/30 bg-[var(--accent-terracotta)]/10 px-2.5 py-1.5 text-xs">
                  <span className="truncate font-medium text-[var(--accent-terracotta)]">
                    Delete this pack?
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        deleteCustomPack(cp.id);
                        setConfirmDeletePackId(null);
                      }}
                      className="rounded-full bg-[var(--accent-terracotta)] px-2.5 py-0.5 font-medium text-[var(--on-terracotta)]"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeletePackId(null)}
                      className="rounded-full px-2 py-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Active Pack Modules */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {state.settings.activePacks.includes("pmos") && <PmosPackCard />}
        {state.settings.activePacks.includes("study") && (
          <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Study and focus</h2>
              <span className="text-xs text-[var(--text-secondary)]">25-minute timer</span>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-canvas)] p-4">
              <div className="text-3xl font-semibold tracking-tight tabular-nums">
                {mins}:{secs}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  aria-label={timerRunning ? "Pause timer" : "Start timer"}
                  className="btn-tactile flex size-9 items-center justify-center rounded-full bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                >
                  {timerRunning ? <Pause className="size-4" /> : <Play className="size-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setLaps((prev) => [...prev, elapsedSeconds])}
                  disabled={!timerRunning}
                  aria-label="Add lap"
                  title="Add lap"
                  className="btn-tactile flex size-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Flag className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft(25 * 60);
                    setLaps([]);
                  }}
                  aria-label="Reset timer"
                  className="btn-tactile flex size-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                >
                  <RotateCcw className="size-4" />
                </button>
              </div>
            </div>

            {laps.length > 0 && (
              <div className="rounded-2xl bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-2 flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>Laps</span>
                  <span className="tabular-nums">
                    {laps.length} {laps.length === 1 ? "lap" : "laps"}
                  </span>
                </div>
                <ol className="max-h-40 space-y-1 overflow-y-auto text-xs tabular-nums">
                  {laps
                    .map((at, i) => ({ at, i, split: at - (i > 0 ? laps[i - 1] : 0) }))
                    .reverse()
                    .map(({ at, i, split }) => (
                      <li
                        key={i}
                        className="flex items-center justify-between rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5"
                      >
                        <span className="font-medium">Lap {i + 1}</span>
                        <span>{formatClock(split)}</span>
                        <span className="text-[var(--text-secondary)]">Total {formatClock(at)}</span>
                      </li>
                    ))}
                </ol>
              </div>
            )}

            <div className="space-y-2">
              {state.packData.studyAssignments.length > 0 && (
                <div className="rounded-2xl bg-[var(--bg-canvas)] p-3.5">
                  <div className="mb-2 flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span>Days until due</span>
                    <span className="tabular-nums">
                      {state.packData.studyAssignments.length} {state.packData.studyAssignments.length === 1 ? "item" : "items"}
                    </span>
                  </div>
                  <CalmBarChart
                    data={state.packData.studyAssignments.slice(0, 5).map((a) => ({
                      label: a.subject || a.title.slice(0, 8),
                      value: a.dueInDays,
                      max: Math.max(14, ...state.packData.studyAssignments.map((x) => x.dueInDays)),
                      color:
                        a.dueInDays <= 2
                          ? "var(--accent-terracotta)"
                          : "var(--accent-slate)",
                      hint: `${a.title}: due in ${a.dueInDays} ${a.dueInDays === 1 ? "day" : "days"}`,
                    }))}
                    height={64}
                  />
                </div>
              )}

              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Due dates
              </div>
              {state.packData.studyAssignments.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{a.title}</div>
                    <div className="text-[var(--text-secondary)]">{a.subject}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-[var(--accent-slate)]/15 px-2.5 py-1 font-medium text-[var(--accent-slate)] tabular-nums">
                      In {a.dueInDays} {a.dueInDays === 1 ? "day" : "days"}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteStudyAssignment(a.id)}
                      aria-label={`Remove ${a.title}`}
                      className="rounded p-1 text-[var(--text-secondary)] hover:text-[var(--accent-terracotta)]"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!assignTitle.trim()) return;
                  addStudyAssignment(assignTitle, assignSubject, Number(assignDays) || 1);
                  setAssignTitle("");
                  setAssignSubject("");
                }}
                className="flex flex-wrap gap-1.5 pt-1"
              >
                <input
                  type="text"
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  placeholder="Assignment name"
                  className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs focus:border-[var(--text-primary)] focus:outline-none"
                />
                <input
                  type="text"
                  value={assignSubject}
                  onChange={(e) => setAssignSubject(e.target.value)}
                  placeholder="Subject"
                  className="w-24 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs focus:border-[var(--text-primary)] focus:outline-none"
                />
                <input
                  type="number"
                  min={0}
                  value={assignDays}
                  onChange={(e) => setAssignDays(e.target.value)}
                  aria-label="Days until due"
                  className="w-14 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs tabular-nums"
                />
                <button
                  type="submit"
                  aria-label="Add assignment"
                  className="btn-tactile flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                >
                  <Plus className="size-3.5" />
                </button>
              </form>
            </div>
          </section>
        )}

        {state.settings.activePacks.includes("money") && (
          <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Money</h2>
              <div className="flex items-center gap-2">
                <CustomSelect
                  value={currency}
                  onChange={setMoneyCurrency}
                  ariaLabel="Currency"
                  options={CURRENCIES.map((c) => ({
                    value: c.code,
                    label: `${c.code} (${currencySymbol(c.code)})`,
                  }))}
                />
                <button
                  type="button"
                  onClick={() => {
                    setPeriodDraft(budgetPeriod);
                    setCapDraft(
                      state.packData.weeklyBudget > 0 ? String(state.packData.weeklyBudget) : ""
                    );
                    setShowCapEditor((s) => !s);
                  }}
                  className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] tabular-nums"
                >
                  {state.packData.weeklyBudget > 0
                    ? `${budgetPeriod === "monthly" ? "Monthly" : "Weekly"} limit: ${formatMoney(state.packData.weeklyBudget, currency, { wholeNumbers: Number.isInteger(state.packData.weeklyBudget) })} · Edit`
                    : "Set a spending limit"}
                </button>
              </div>
            </div>

            {showCapEditor && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = parseFloat(capDraft);
                  if (Number.isNaN(parsed) || parsed < 0) return;
                  setMoneyCap(parsed, periodDraft);
                  setShowCapEditor(false);
                }}
                className="animate-panel-in space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text-primary)]">
                    Set a spending limit
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <CustomSelect
                      value={currency}
                      onChange={setMoneyCurrency}
                      ariaLabel="Currency"
                      options={CURRENCIES.map((c) => ({ value: c.code, label: c.label }))}
                    />
                    <div
                      className="inline-flex rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
                      role="group"
                      aria-label="Limit period"
                    >
                      {(["weekly", "monthly"] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          aria-pressed={periodDraft === p}
                          onClick={() => setPeriodDraft(p)}
                          className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors ${
                            periodDraft === p
                              ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative min-w-0 flex-1">
                    <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs text-[var(--text-secondary)]">
                      {symbol}
                    </span>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      autoFocus
                      value={capDraft}
                      onChange={(e) => setCapDraft(e.target.value)}
                      placeholder={periodDraft === "monthly" ? "400" : "120"}
                      aria-label="Spending limit amount"
                      style={{ paddingLeft: `${1.1 + symbol.length * 0.45}rem` }}
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1.5 pr-3 text-xs tabular-nums focus:border-[var(--text-primary)] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCapEditor(false)}
                    className="rounded-full px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-tactile rounded-full bg-[var(--text-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
                  >
                    Save limit
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-[var(--text-secondary)]">Select an amount:</span>
                  {(periodDraft === "monthly" ? [200, 400, 800, 1500] : [50, 100, 250, 500]).map(
                    (amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setCapDraft(String(amt))}
                        className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] tabular-nums"
                      >
                        {formatMoney(amt, currency, { wholeNumbers: true })}
                      </button>
                    )
                  )}
                </div>
              </form>
            )}

            <div className="space-y-3 rounded-2xl bg-[var(--bg-canvas)] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {budgetPeriod === "monthly"
                      ? "Money left this month"
                      : "Money left this week"}
                  </div>
                  <div className="mt-0.5 text-3xl font-semibold tabular-nums">
                    {money(safeToSpend)}
                  </div>
                </div>
                <CalmProgressRing
                  value={totalSpent}
                  max={Math.max(state.packData.weeklyBudget, 1)}
                  size={48}
                  strokeWidth={4.5}
                  color="var(--accent-terracotta)"
                  label={`${Math.min(
                    100,
                    Math.round((totalSpent / Math.max(state.packData.weeklyBudget, 1)) * 100)
                  )}%`}
                />
              </div>

              <CalmStackedBar
                totalOverride={state.packData.weeklyBudget}
                emptyLabel="Add an expense below to see what you spend money on."
                segments={[
                  {
                    label: "Food",
                    value: state.packData.expenses
                      .filter((e) => e.category === "Food")
                      .reduce((s, e) => s + e.amount, 0),
                    color: "var(--accent-terracotta)",
                    formatted: money(
                      state.packData.expenses
                        .filter((e) => e.category === "Food")
                        .reduce((s, e) => s + e.amount, 0)
                    ),
                  },
                  {
                    label: "Transit",
                    value: state.packData.expenses
                      .filter((e) => e.category === "Transit")
                      .reduce((s, e) => s + e.amount, 0),
                    color: "var(--accent-slate)",
                    formatted: money(
                      state.packData.expenses
                        .filter((e) => e.category === "Transit")
                        .reduce((s, e) => s + e.amount, 0)
                    ),
                  },
                  {
                    label: "Bills",
                    value: state.packData.expenses
                      .filter((e) => e.category === "Bills")
                      .reduce((s, e) => s + e.amount, 0),
                    color: "var(--accent-ochre)",
                    formatted: money(
                      state.packData.expenses
                        .filter((e) => e.category === "Bills")
                        .reduce((s, e) => s + e.amount, 0)
                    ),
                  },
                  {
                    label: "Fun",
                    value: state.packData.expenses
                      .filter((e) => e.category === "Fun")
                      .reduce((s, e) => s + e.amount, 0),
                    color: "var(--accent-sage)",
                    formatted: money(
                      state.packData.expenses
                        .filter((e) => e.category === "Fun")
                        .reduce((s, e) => s + e.amount, 0)
                    ),
                  },
                ]}
              />

              {state.packData.expenses.length > 1 && (
                <div className="border-t border-[var(--border-hairline)] pt-2.5">
                  <div className="mb-1 text-xs text-[var(--text-secondary)]">
                    Your last expenses
                  </div>
                  <CalmTrendLine
                    data={state.packData.expenses
                      .slice(0, 7)
                      .reverse()
                      .map((ex) => ({
                        label: ex.label.slice(0, 6),
                        value: ex.amount,
                        detail: `${ex.label}: ${money(ex.amount)}`,
                      }))}
                    color="var(--accent-terracotta)"
                    height={56}
                    unit={symbol}
                  />
                </div>
              )}
            </div>

            <form onSubmit={handleAddExpense} className="flex flex-wrap gap-2">
              <input
                type="text"
                value={expLabel}
                onChange={(e) => setExpLabel(e.target.value)}
                placeholder="What did you buy?"
                className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs focus:border-[var(--text-primary)] focus:outline-none"
              />
              <input
                type="number"
                step="0.01"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder={`${symbol} Amount`}
                aria-label={`Amount in ${currency}`}
                className="w-20 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs tabular-nums focus:border-[var(--text-primary)] focus:outline-none"
              />
              <CustomSelect
                value={expCategory}
                onChange={setExpCategory}
                ariaLabel="Expense category"
                options={[
                  { value: "Food", label: "Food" },
                  { value: "Transit", label: "Transit" },
                  { value: "Bills", label: "Bills" },
                  { value: "Fun", label: "Fun" },
                ]}
              />
              <button
                type="submit"
                className="btn-tactile rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
              >
                Add
              </button>
            </form>

            <div className="space-y-1.5">
              {state.packData.expenses.slice(0, 5).map((ex) => (
                <div
                  key={ex.id}
                  className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-xs hover:bg-[var(--bg-subtle)]/50"
                >
                  <span className="truncate">
                    {ex.label}{" "}
                    <span className="text-[var(--text-secondary)]">· {ex.category}</span>
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-medium tabular-nums">-{money(ex.amount)}</span>
                    <button
                      type="button"
                      onClick={() => deleteExpense(ex.id)}
                      aria-label={`Delete ${ex.label}`}
                      className="rounded p-0.5 text-[var(--text-secondary)] opacity-60 hover:text-[var(--accent-terracotta)] hover:opacity-100"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {state.settings.activePacks.includes("meals") && (
          <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
            <h2 className="text-sm font-semibold">Meals</h2>
            <div className="space-y-2">
              {Object.entries(state.packData.mealsByDay).map(([d, meal]) => (
                <div key={d} className="flex items-center gap-3 text-xs">
                  <span className="w-9 shrink-0 font-medium text-[var(--text-secondary)]">
                    {d}
                  </span>
                  <input
                    type="text"
                    value={meal}
                    onChange={(e) => updateMeal(d, e.target.value)}
                    className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs focus:border-[var(--text-primary)] focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {state.settings.activePacks.includes("cycling") && (
          <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
            <h2 className="text-sm font-semibold">Self-care</h2>
            <div className="space-y-2">
              {state.packData.cycleRoutines.map((c) => (
                <div
                  key={c.day}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs"
                >
                  <div>
                    <span className="font-semibold">{c.day}:</span> {c.focus}
                  </div>
                  <span className="hidden text-[var(--text-secondary)] sm:inline">{c.detail}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {customPacks
          .filter((cp) => cp.enabled)
          .map((cp) => {
            const isConfirmingDelete = confirmDeletePackId === cp.id;
            return (
              <section
                key={cp.id}
                className="space-y-4 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`size-2.5 shrink-0 rounded-full ${COLOR_DOT[cp.color]}`} />
                      <h2 className="truncate text-sm font-semibold">{cp.title}</h2>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {cp.description}
                      {cp.author ? ` · by ${cp.author}` : ""}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleExportPack(cp)}
                      title="Download this pack as a .untangle-pack.json file"
                      aria-label={`Download ${cp.title} as a file`}
                      className="btn-tactile inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-subtle)]"
                    >
                      <Download className="size-3" />
                      <span>Download</span>
                    </button>
                    {!isConfirmingDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeletePackId(cp.id)}
                        aria-label={`Delete ${cp.title}`}
                        className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent-terracotta)]"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    ) : (
                      <div className="flex items-center gap-1 rounded-full bg-[var(--accent-terracotta)]/15 px-2 py-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            deleteCustomPack(cp.id);
                            setConfirmDeletePackId(null);
                          }}
                          className="text-xs font-semibold text-[var(--accent-terracotta)]"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePackId(null)}
                          aria-label="Cancel"
                          className="text-[var(--text-secondary)]"
                        >
                          <X className="size-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {cp.blocks.map((block) => {
                  if (block.type === "checklist") {
                    const draftKey = `${cp.id}-${block.id}`;
                    return (
                      <div key={block.id} className="space-y-2">
                        <div className="text-xs font-medium text-[var(--text-secondary)]">
                          {block.title}
                        </div>
                        <div className="space-y-1.5">
                          {block.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  updateCustomPackBlock(cp.id, block.id, (b) =>
                                    b.type !== "checklist"
                                      ? b
                                      : {
                                          ...b,
                                          items: b.items.map((it) =>
                                            it.id === item.id ? { ...it, done: !it.done } : it
                                          ),
                                        }
                                  )
                                }
                                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                              >
                                <span
                                  className={`flex size-3.5 shrink-0 items-center justify-center rounded border ${
                                    item.done
                                      ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-[var(--on-sage)]"
                                      : "border-[var(--border-hairline)]"
                                  }`}
                                >
                                  {item.done && <Check className="size-2.5" />}
                                </span>
                                <span
                                  className={`truncate ${
                                    item.done ? "line-through text-[var(--text-secondary)]" : ""
                                  }`}
                                >
                                  {item.label}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateCustomPackBlock(cp.id, block.id, (b) =>
                                    b.type !== "checklist"
                                      ? b
                                      : {
                                          ...b,
                                          items: b.items.filter((it) => it.id !== item.id),
                                        }
                                  )
                                }
                                aria-label={`Remove ${item.label}`}
                                className="text-[var(--text-secondary)] hover:text-[var(--accent-terracotta)]"
                              >
                                <X className="size-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const label = (checkDrafts[draftKey] ?? "").trim();
                            if (!label) return;
                            updateCustomPackBlock(cp.id, block.id, (b) =>
                              b.type !== "checklist"
                                ? b
                                : {
                                    ...b,
                                    items: [
                                      ...b.items,
                                      { id: `ci-${Date.now()}`, label, done: false },
                                    ],
                                  }
                            );
                            setCheckDrafts((prev) => ({ ...prev, [draftKey]: "" }));
                          }}
                          className="flex gap-2"
                        >
                          <input
                            type="text"
                            value={checkDrafts[draftKey] ?? ""}
                            onChange={(e) =>
                              setCheckDrafts((prev) => ({ ...prev, [draftKey]: e.target.value }))
                            }
                            placeholder="Add an item"
                            className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs focus:border-[var(--text-primary)] focus:outline-none"
                          />
                          <button
                            type="submit"
                            aria-label="Add checklist item"
                            className="btn-tactile flex size-7 items-center justify-center rounded-full bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                          >
                            <Plus className="size-3.5" />
                          </button>
                        </form>
                      </div>
                    );
                  }

                  if (block.type === "rotation") {
                    return (
                      <div key={block.id} className="space-y-2">
                        <div className="text-xs font-medium text-[var(--text-secondary)]">
                          {block.title}
                        </div>
                        <div className="space-y-1.5">
                          {block.days.map((entry) => (
                            <div key={entry.day} className="flex items-center gap-3 text-xs">
                              <span className="w-8 shrink-0 font-medium text-[var(--text-secondary)]">
                                {entry.day}
                              </span>
                              <input
                                type="text"
                                value={entry.focus}
                                onChange={(e) =>
                                  updateCustomPackBlock(cp.id, block.id, (b) =>
                                    b.type !== "rotation"
                                      ? b
                                      : {
                                          ...b,
                                          days: b.days.map((d) =>
                                            d.day === entry.day
                                              ? { ...d, focus: e.target.value }
                                              : d
                                          ),
                                        }
                                  )
                                }
                                placeholder="Plan for this day"
                                className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs focus:border-[var(--text-primary)] focus:outline-none"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  if (block.type === "countdown") {
                    const draftKey = `${cp.id}-${block.id}`;
                    const draft = countdownDrafts[draftKey] ?? { label: "", days: "5" };
                    return (
                      <div key={block.id} className="space-y-2">
                        <div className="text-xs font-medium text-[var(--text-secondary)]">
                          {block.title}
                        </div>
                        <div className="space-y-1.5">
                          {block.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                            >
                              <span className="truncate font-medium">{item.label}</span>
                              <div className="flex shrink-0 items-center gap-2">
                                <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-xs tabular-nums">
                                  In {item.daysLeft} {item.daysLeft === 1 ? "day" : "days"}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCustomPackBlock(cp.id, block.id, (b) =>
                                      b.type !== "countdown"
                                        ? b
                                        : {
                                            ...b,
                                            items: b.items.filter((it) => it.id !== item.id),
                                          }
                                    )
                                  }
                                  aria-label={`Remove ${item.label}`}
                                  className="text-[var(--text-secondary)] hover:text-[var(--accent-terracotta)]"
                                >
                                  <X className="size-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!draft.label.trim()) return;
                            const daysLeft = Math.max(0, parseInt(draft.days, 10) || 1);
                            updateCustomPackBlock(cp.id, block.id, (b) =>
                              b.type !== "countdown"
                                ? b
                                : {
                                    ...b,
                                    items: [
                                      ...b.items,
                                      {
                                        id: `cd-${Date.now()}`,
                                        label: draft.label.trim(),
                                        daysLeft,
                                      },
                                    ],
                                  }
                            );
                            setCountdownDrafts((prev) => ({
                              ...prev,
                              [draftKey]: { label: "", days: "5" },
                            }));
                          }}
                          className="flex gap-2"
                        >
                          <input
                            type="text"
                            value={draft.label}
                            onChange={(e) =>
                              setCountdownDrafts((prev) => ({
                                ...prev,
                                [draftKey]: { ...draft, label: e.target.value },
                              }))
                            }
                            placeholder="Deadline name"
                            className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs focus:border-[var(--text-primary)] focus:outline-none"
                          />
                          <input
                            type="number"
                            min={0}
                            value={draft.days}
                            aria-label="Days left"
                            onChange={(e) =>
                              setCountdownDrafts((prev) => ({
                                ...prev,
                                [draftKey]: { ...draft, days: e.target.value },
                              }))
                            }
                            className="w-14 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-center text-xs tabular-nums focus:border-[var(--text-primary)] focus:outline-none"
                          />
                          <button
                            type="submit"
                            aria-label="Add deadline"
                            className="btn-tactile flex size-7 items-center justify-center rounded-full bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                          >
                            <Plus className="size-3.5" />
                          </button>
                        </form>
                      </div>
                    );
                  }

                  return (
                    <div key={block.id} className="space-y-1.5">
                      <div className="text-xs font-medium text-[var(--text-secondary)]">
                        {block.title}
                      </div>
                      <textarea
                        rows={2}
                        value={block.content}
                        onChange={(e) =>
                          updateCustomPackBlock(cp.id, block.id, (b) =>
                            b.type !== "notes" ? b : { ...b, content: e.target.value }
                          )
                        }
                        placeholder="Write notes for this pack"
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5 text-xs focus:border-[var(--text-primary)] focus:outline-none"
                      />
                    </div>
                  );
                })}
              </section>
            );
          })}
      </div>
    </div>
  );
}
