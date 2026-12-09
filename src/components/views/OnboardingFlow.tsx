"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowRight, Plus } from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { ThreadLoader } from "@/components/ThreadLoader";
import { LiquidGlass } from "@/components/LiquidGlass";
import { DeskAtmosphereIllustration } from "@/components/Illustrations";
import { UntangleLogo } from "@/components/UntangleLogo";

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
      if (prev.length >= 3) return prev;
      return [...prev, line];
    });
  };

  const handleFinish = () => {
    const leftover = dumpLines.filter((l) => !selectedAnchors.includes(l));
    completeOnboarding(name, [], selectedAnchors, leftover);
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
      <div ref={cardRef} className="w-full max-w-xl">
        <LiquidGlass variant="panel" className="p-6 sm:p-10">
          {/* Top bar */}
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
              <UntangleLogo size="sm" showWordmark={false} badge={false} />
              <span>Quick Untangle</span>
              {step !== "loading" && (
                <span className="tabular-nums">· Step {step} of 2</span>
              )}
            </div>
            <button
              type="button"
              onClick={skipOnboarding}
              className="text-xs text-[var(--text-secondary)] underline-offset-4 hover:text-[var(--text-primary)] hover:underline"
            >
              Skip to workspace
            </button>
          </div>

          {step === 1 && (
            <div className="onb-step space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <h1 className="font-serif text-3xl font-normal tracking-tight text-balance">
                    Let&apos;s clear your desk first.
                  </h1>
                  <p className="text-sm text-[var(--text-secondary)] text-pretty">
                    Tap a few quick ideas or type whatever is on your mind—one line each.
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
                    placeholder="Alex"
                  />
                </div>
              )}

              {/* Tappable example chips — start without typing */}
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Tap to add examples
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
                  Brain dump (one per line)
                </label>
                <textarea
                  id="onb-dump"
                  rows={4}
                  value={dumpText}
                  onChange={(e) => setDumpText(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 p-4 text-sm leading-relaxed focus:border-[var(--text-primary)] focus:outline-none"
                  placeholder="Write anything weighing on you..."
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleStep1Continue}
                  className="btn-tactile inline-flex items-center gap-2 rounded-full bg-[var(--text-primary)] px-5 py-2.5 text-sm font-medium text-[var(--bg-canvas)]"
                >
                  <span>Untangle this</span>
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          )}

          {step === "loading" && (
            <div className="onb-step flex min-h-[260px] flex-col items-center justify-center">
              <ThreadLoader message="Untangling your thoughts..." />
            </div>
          )}

          {step === 2 && (
            <div className="onb-step space-y-6">
              <div className="space-y-2">
                <h1 className="font-serif text-3xl font-normal tracking-tight text-balance">
                  Pick your one thing for today.
                </h1>
                <p className="text-sm text-[var(--text-secondary)] text-pretty">
                  Start with 1 clear anchor (or up to 3). Everything else goes safely to your Dump.
                </p>
              </div>

              {dumpLines.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4 text-xs text-[var(--text-secondary)]">
                  Your desk is completely open. You can add your first anchor right on Today.
                </div>
              ) : (
                <div className="space-y-2">
                  {dumpLines.map((line, i) => {
                    const chosen = selectedAnchors.includes(line);
                    return (
                      <button
                        key={`${line}-${i}`}
                        type="button"
                        onClick={() => toggleAnchor(line)}
                        className={`btn-tactile flex w-full items-center justify-between rounded-xl border px-4 py-2.5 text-left text-sm ${
                          chosen
                            ? "border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)]/12 font-medium"
                            : "border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 hover:bg-[var(--bg-subtle)]"
                        }`}
                      >
                        <span className="truncate pr-3">{line}</span>
                        <span className="shrink-0 text-xs text-[var(--text-secondary)]">
                          {chosen ? "Today's Anchor" : "Save to Dump"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  className="btn-tactile inline-flex items-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-5 py-2.5 text-sm font-medium text-white"
                >
                  <span>Open Today</span>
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
