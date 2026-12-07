"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowRight, Check } from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { ThreadLoader } from "@/components/ThreadLoader";
import { LiquidGlass } from "@/components/LiquidGlass";
import { DeskAtmosphereIllustration } from "@/components/Illustrations";
import { UntangleLogo } from "@/components/UntangleLogo";

gsap.registerPlugin(useGSAP);

export function OnboardingFlow() {
  const { state, completeOnboarding, skipOnboarding } = useUntangle();
  const [step, setStep] = useState<1 | "loading" | 2 | 3>(1);
  const [name, setName] = useState(state.settings.name || "Kanha");
  const [dumpText, setDumpText] = useState(
    "Finish design portfolio case study\nStudy for visual systems midterm\n25-minute evening walk\nReply to Maya about coffee\nOrganize analog film rolls"
  );
  const [selectedTracks, setSelectedTracks] = useState<string[]>([
    "Design Portfolio",
    "Fall Semester Studio",
    "Steady Movement",
  ]);
  const [customTrack, setCustomTrack] = useState("");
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

  const handleStep1Continue = () => {
    setStep("loading");
    setTimeout(() => {
      if (selectedAnchors.length === 0) {
        setSelectedAnchors(dumpLines.slice(0, 3));
      }
      setStep(2);
    }, 2800);
  };

  const toggleTrack = (title: string) => {
    setSelectedTracks((prev) => {
      if (prev.includes(title)) return prev.filter((t) => t !== title);
      if (prev.length >= 3) return prev;
      return [...prev, title];
    });
  };

  const addCustomTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customTrack.trim();
    if (!clean || selectedTracks.length >= 3 || selectedTracks.includes(clean)) return;
    setSelectedTracks((prev) => [...prev, clean]);
    setCustomTrack("");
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
    completeOnboarding(name, selectedTracks, selectedAnchors, leftover);
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
      <div ref={cardRef} className="w-full max-w-xl">
        <LiquidGlass variant="panel" className="p-6 sm:p-10">
          {/* Top bar */}
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
              <UntangleLogo size="sm" showWordmark={false} badge={false} />
              <span>3-Minute Untangle</span>
              {step !== "loading" && (
                <span className="tabular-nums">· Step {step} of 3</span>
              )}
            </div>
            <button
              type="button"
              onClick={skipOnboarding}
              className="text-xs text-[var(--text-secondary)] underline-offset-4 hover:text-[var(--text-primary)] hover:underline"
            >
              Skip to sample workspace
            </button>
          </div>

          {step === 1 && (
            <div className="onb-step space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <h1 className="font-serif text-3xl font-normal tracking-tight text-balance">
                    Let’s clear your desk first.
                  </h1>
                  <p className="text-sm text-[var(--text-secondary)] text-pretty">
                    Write down everything currently weighing on your mind—school, work, errands, random ideas. One thought per line.
                  </p>
                </div>
                <DeskAtmosphereIllustration className="hidden h-16 w-24 shrink-0 sm:block" />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="onb-name" className="text-xs font-medium text-[var(--text-secondary)]">
                  Your name
                </label>
                <input
                  id="onb-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 px-3.5 py-2 text-sm focus:border-[var(--text-primary)] focus:outline-none"
                  placeholder="Kanha"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="onb-dump" className="text-xs font-medium text-[var(--text-secondary)]">
                  Brain dump (one per line)
                </label>
                <textarea
                  id="onb-dump"
                  rows={5}
                  value={dumpText}
                  onChange={(e) => setDumpText(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 p-4 text-sm leading-relaxed focus:border-[var(--text-primary)] focus:outline-none"
                  placeholder="Write anything on your mind..."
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
            <div className="onb-step flex min-h-[280px] flex-col items-center justify-center">
              <ThreadLoader />
            </div>
          )}

          {step === 2 && (
            <div className="onb-step space-y-6">
              <div className="space-y-2">
                <h1 className="font-serif text-3xl font-normal tracking-tight text-balance">
                  Pick up to 3 active life tracks.
                </h1>
                <p className="text-sm text-[var(--text-secondary)] text-pretty">
                  Keeping your lanes capped at 3 protects your focus. Everything else safely waits in your Parking Lot.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  "Design Portfolio",
                  "Fall Semester Studio",
                  "Steady Movement",
                  "Money & Bills",
                  "Side Project",
                  "Rest & Reading",
                ].map((preset) => {
                  const active = selectedTracks.includes(preset);
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => toggleTrack(preset)}
                      className={`btn-tactile inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm ${
                        active
                          ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      {active && <Check className="size-3.5" />}
                      <span>{preset}</span>
                    </button>
                  );
                })}
              </div>

              <form onSubmit={addCustomTrack} className="flex gap-2">
                <input
                  type="text"
                  value={customTrack}
                  onChange={(e) => setCustomTrack(e.target.value)}
                  placeholder="Or add a custom track..."
                  className="flex-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 px-4 py-2 text-sm focus:border-[var(--text-primary)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={selectedTracks.length >= 3}
                  className="btn-tactile rounded-full border border-[var(--border-hairline)] px-4 py-2 text-sm font-medium disabled:opacity-40"
                >
                  Add
                </button>
              </form>

              <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                {selectedTracks.length} / 3 tracks selected
              </p>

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
                  onClick={() => setStep(3)}
                  className="btn-tactile inline-flex items-center gap-2 rounded-full bg-[var(--text-primary)] px-5 py-2.5 text-sm font-medium text-[var(--bg-canvas)]"
                >
                  <span>Choose 3 anchors</span>
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="onb-step space-y-6">
              <div className="space-y-2">
                <h1 className="font-serif text-3xl font-normal tracking-tight text-balance">
                  Set today’s 3 anchors.
                </h1>
                <p className="text-sm text-[var(--text-secondary)] text-pretty">
                  Pick 3 small, realistic actions that would make today feel enough.
                </p>
              </div>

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
                        {chosen ? "Anchor" : "Park"}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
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
