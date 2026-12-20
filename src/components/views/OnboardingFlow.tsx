"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowRight, Check, Plus } from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { ThreadLoader } from "@/components/ThreadLoader";
import { LiquidGlass } from "@/components/LiquidGlass";
import { DeskAtmosphereIllustration } from "@/components/Illustrations";
import { UntangleLogo } from "@/components/UntangleLogo";
import { trackEvent } from "@/lib/analytics";
import { DEFAULT_PRIORITY_LIMIT, PriorityLimit, TIME_OPTIONS } from "@/lib/todayFocus";

gsap.registerPlugin(useGSAP);

const EXAMPLE_CHIPS = [
  "Pay rent",
  "Email professor",
  "20m walk",
  "Finish reading",
  "Prep slides",
];

export function OnboardingFlow() {
  const { state, user, completeOnboarding, skipOnboarding } = useUntangle();
  const [step, setStep] = useState<1 | "loading" | 2>(1);
  const [name, setName] = useState(state.settings.name || user?.name || "");
  const [dumpText, setDumpText] = useState("");
  const [selectedAnchors, setSelectedAnchors] = useState<string[]>([]);
  // "How much time do you have today?" sets how many priorities fit (and counts as a done day)
  const [priorityLimit, setPriorityLimitDraft] = useState<PriorityLimit>(
    state.settings.priorityLimit ?? DEFAULT_PRIORITY_LIMIT
  );

  const cardRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from(".onb-step", {
        y: 10,
        opacity: 0,
        duration: 0.35,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });
    },
    { scope: cardRef, dependencies: [step], revertOnUpdate: true }
  );

  const dumpLines = dumpText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const toggleExampleChip = (chip: string) => {
    const exists = dumpLines.some((l) => l.toLowerCase() === chip.toLowerCase());
    if (exists) {
      setDumpText(
        dumpLines.filter((l) => l.toLowerCase() !== chip.toLowerCase()).join("\n")
      );
    } else {
      setDumpText((prev) => (prev.trim() ? `${prev.trim()}\n${chip}` : chip));
    }
  };

  const handleStep1Continue = () => {
    setStep("loading");
    setTimeout(() => {
      // Pre-select 1 clear anchor so the user has zero decision paralysis
      if (dumpLines.length > 0 && selectedAnchors.length === 0) {
        setSelectedAnchors([dumpLines[0]]);
      }
      setStep(2);
    }, 1800);
  };

  const toggleAnchor = (line: string) => {
    setSelectedAnchors((prev) => {
      if (prev.includes(line)) return prev.filter((a) => a !== line);
      if (prev.length >= priorityLimit) return prev;
      return [...prev, line];
    });
  };

  const choosePriorityLimit = (limit: PriorityLimit) => {
    setPriorityLimitDraft(limit);
    // Keep the first choices in order when the day gets shorter
    setSelectedAnchors((prev) => prev.slice(0, limit));
  };

  const handleFinish = () => {
    const leftover = dumpLines.filter((l) => !selectedAnchors.includes(l));
    trackEvent("priority_limit_set", { limit: priorityLimit, source: "setup" });
    completeOnboarding(name, [], selectedAnchors, leftover, priorityLimit);
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
      <div ref={cardRef} className="w-full max-w-xl">
        <LiquidGlass variant="panel" className="p-6 sm:p-10">
          {/* Top bar */}
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
              <UntangleLogo size="sm" showWordmark={false} badge={false} />
              <span>Quick setup</span>
              {step !== "loading" && (
                <span className="tabular-nums">· Step {step} of 2</span>
              )}
            </div>
            <button
              type="button"
              onClick={skipOnboarding}
              className="text-xs text-[var(--text-secondary)] underline-offset-4 hover:text-[var(--text-primary)] hover:underline"
            >
              Skip setup
            </button>
          </div>

          {step === 1 && (
            <div className="onb-step space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <h1 className="font-display font-medium text-3xl tracking-tight text-balance">
                    Write down your tasks
                  </h1>
                  <p className="text-sm text-[var(--text-secondary)] text-pretty">
                    Write everything you must do. Write 1 task on each line. You do not need to sort them now.
                  </p>
                </div>
                <DeskAtmosphereIllustration className="hidden h-16 w-24 shrink-0 sm:block" />
              </div>

              {!user?.name && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="onb-name"
                    className="text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Your name (optional)
                  </label>
                  <input
                    id="onb-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 px-3.5 py-2 text-sm focus:border-[var(--text-primary)] focus:outline-none"
                    placeholder="Your first name"
                  />
                </div>
              )}

              {/* Tappable example chips — start without typing */}
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Select to add an example
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {EXAMPLE_CHIPS.map((chip) => {
                    const active = dumpLines.some(
                      (l) => l.toLowerCase() === chip.toLowerCase()
                    );
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => toggleExampleChip(chip)}
                        className={`btn-tactile inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                          active
                            ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <Plus className="size-3" />
                        <span>{chip}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="onb-dump"
                  className="text-xs font-medium text-[var(--text-secondary)]"
                >
                  Your tasks (1 on each line)
                </label>
                <textarea
                  id="onb-dump"
                  rows={4}
                  value={dumpText}
                  onChange={(e) => setDumpText(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 p-4 text-sm leading-relaxed focus:border-[var(--text-primary)] focus:outline-none"
                  placeholder="Type a task, for example: Pay rent"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleStep1Continue}
                  className="btn-tactile inline-flex items-center gap-2 rounded-full bg-[var(--text-primary)] px-5 py-2.5 text-sm font-medium text-[var(--bg-canvas)]"
                >
                  <span>Next</span>
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          )}

          {step === "loading" && (
            <div className="onb-step flex min-h-[260px] flex-col items-center justify-center">
              <ThreadLoader message="Sorting your tasks..." />
            </div>
          )}

          {step === 2 && (
            <div className="onb-step space-y-6">
              <div className="space-y-2">
                <h1 className="font-display font-medium text-3xl tracking-tight text-balance">
                  Select your priorities for today
                </h1>
                <p className="text-sm text-[var(--text-secondary)] text-pretty">
                  Select the tasks that matter today. Select them in order: the first one is priority 1. We save all other tasks as notes in the Dump tab.
                </p>
              </div>

              <fieldset className="space-y-2">
                <legend className="text-xs font-medium text-[var(--text-secondary)]">
                  How much time do you have today?
                </legend>
                <div role="radiogroup" aria-label="How much time do you have today?" className="grid grid-cols-3 gap-1.5">
                  {TIME_OPTIONS.map((opt) => {
                    const active = opt.limit === priorityLimit;
                    return (
                      <button
                        key={opt.limit}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => choosePriorityLimit(opt.limit)}
                        className={`btn-tactile flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-colors ${
                          active
                            ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                        }`}
                      >
                        <span className="text-sm font-medium">{opt.label}</span>
                        <span className={`text-[11px] ${active ? "opacity-80" : "text-[var(--text-secondary)]"}`}>
                          {opt.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {dumpLines.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4 text-xs text-[var(--text-secondary)]">
                  You did not write any tasks. You can add your first priority in the Today tab.
                </div>
              ) : (
                <div className="space-y-2">
                  <p
                    aria-live="polite"
                    className="text-xs font-medium tabular-nums text-[var(--text-secondary)]"
                  >
                    {selectedAnchors.length} of {priorityLimit} {priorityLimit === 1 ? "priority" : "priorities"} selected
                    {selectedAnchors.length >= priorityLimit && dumpLines.length > priorityLimit
                      ? ". That fits your day. The rest goes to Dump."
                      : ""}
                  </p>
                  {dumpLines.map((line, i) => {
                    const chosen = selectedAnchors.includes(line);
                    const blocked = !chosen && selectedAnchors.length >= priorityLimit;
                    return (
                      <button
                        key={`${line}-${i}`}
                        type="button"
                        role="checkbox"
                        aria-checked={chosen}
                        aria-disabled={blocked}
                        onClick={() => toggleAnchor(line)}
                        className={`btn-tactile flex w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-sm ${
                          chosen
                            ? "border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)]/12 font-medium"
                            : blocked
                            ? "cursor-not-allowed border-[var(--border-hairline)] bg-[var(--bg-surface)]/60 opacity-55"
                            : "border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 hover:bg-[var(--bg-subtle)]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`flex size-4.5 shrink-0 items-center justify-center rounded-md border ${
                            chosen
                              ? "border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)] text-[var(--on-terracotta)]"
                              : "border-[var(--text-secondary)]/40 bg-[var(--bg-surface)]"
                          }`}
                        >
                          {chosen && <Check className="size-3" />}
                        </span>
                        <span className="min-w-0 flex-1 truncate">{line}</span>
                        <span className="shrink-0 text-xs text-[var(--text-secondary)]">
                          {chosen ? `P${selectedAnchors.indexOf(line) + 1}` : "Goes to Dump"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="btn-tactile rounded-full px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  className="btn-tactile inline-flex items-center gap-2 rounded-full bg-[var(--text-primary)] px-5 py-2.5 text-sm font-medium text-[var(--bg-canvas)] hover:opacity-90"
                >
                  <span>Go to Today</span>
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          )}
        </LiquidGlass>
      </div>
    </main>
  );
}
