"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ArrowRight,
  BatteryLow,
  BatteryMedium,
  BatteryFull,
  Check,
  CheckCircle2,
  Copy,
  ChevronDown,
  Droplets,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { LiquidGlass } from "@/components/LiquidGlass";
import { UntangleLogo } from "@/components/UntangleLogo";
import { HeroYarnStage } from "@/components/HeroYarnStage";
import {
  CalmThreadSpoolIllustration,
  DeskAtmosphereIllustration,
  PacksTrayIllustration,
  QuietSpaceIllustration,
  RitualGardenIllustration,
  RitualSparkBadge,
  RiverStonesGraphic,
  WeeklyResetIllustration,
} from "@/components/Illustrations";

gsap.registerPlugin(useGSAP);

type DemoEnergy = "low" | "mid" | "high";

interface DemoAnchor {
  id: string;
  title: string;
  track: string;
  done: boolean;
}

const INITIAL_ANCHORS: Record<DemoEnergy, DemoAnchor[]> = {
  low: [
    { id: "l1", title: "Submit 1-page internship reflection", track: "Fall Studio", done: true },
    { id: "l2", title: "15-minute walk without phone", track: "Steady Movement", done: false },
  ],
  mid: [
    { id: "m1", title: "Tighten hero copy on case study", track: "Job Search", done: true },
    { id: "m2", title: "Read Chapter 4 typography notes", track: "Fall Studio", done: false },
    { id: "m3", title: "Log weekly groceries & transit", track: "Money Check", done: false },
  ],
  high: [
    { id: "h1", title: "Export 3 mobile portfolio mockups", track: "Job Search", done: true },
    { id: "h2", title: "Draft 6-slide midterm critique deck", track: "Fall Studio", done: false },
    { id: "h3", title: "Send 2 warm alumni intro notes", track: "Job Search", done: false },
  ],
};

const ENERGY_META: Record<DemoEnergy, { label: string; subtitle: string; target: number }> = {
  low: {
    label: "Low energy",
    subtitle: "Only 1–2 essentials matter today. Everything else rests.",
    target: 1,
  },
  mid: {
    label: "Mid energy",
    subtitle: "Steady rhythm across your Top 3 Anchors.",
    target: 3,
  },
  high: {
    label: "High energy",
    subtitle: "Deep focus unlocked. Full desk open.",
    target: 3,
  },
};

const FAQS = [
  {
    q: "Do I have to spend hours setting it up like Notion?",
    a: "No. Untangle opens with a 60-second Brain Dump: write what is on your mind, pick 2–3 active Tracks, and your Today desk is ready immediately.",
  },
  {
    q: "What happens if I miss a day or burn out mid-semester?",
    a: "Nothing turns red, and no streak resets to zero. Your 7-Day Stones stay intact, and Low-Energy mode trims your day down to a single anchor.",
  },
  {
    q: "Can I use it right now without creating an account?",
    a: "Yes. Open the Live Workspace and start using it local-first in your browser immediately. Create a free account or join the Founding Beta whenever you want Cloud Sync.",
  },
  {
    q: "Where is my data stored?",
    a: "Local-first in your browser by default—and synced to your private, row-level-secured Supabase workspace when you sign in.",
  },
];

export function LandingPage() {
  const pageRef = useRef<HTMLDivElement>(null);
  const { contextSafe } = useGSAP({ scope: pageRef });

  const [energy, setEnergy] = useState<DemoEnergy>("mid");
  const [anchorsByEnergy, setAnchorsByEnergy] = useState(INITIAL_ANCHORS);
  const [quickDumpInput, setQuickDumpInput] = useState("");
  const [dumpFeedback, setDumpFeedback] = useState("");

  // Interactive Pack micro-widgets
  const [pomoRunning, setPomoRunning] = useState(false);
  const [pomoSeconds, setPomoSeconds] = useState(25 * 60);
  const [safeToSpend, setSafeToSpend] = useState(142);
  const [waterGlasses, setWaterGlasses] = useState(4);

  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Waitlist & WTP form state
  const [email, setEmail] = useState("");
  const [segment, setSegment] = useState("college-early-career");
  const [wtpTier, setWtpTier] = useState("4-mo");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState<{
    referralCode: string;
    message: string;
    alreadyRegistered: boolean;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Entrance & thread-draw choreography
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      gsap.from(".hero-stagger", {
        y: 14,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
    },
    { scope: pageRef }
  );

  // Live Pomodoro micro-timer in Study Pack card
  useEffect(() => {
    if (!pomoRunning) return;
    const id = setInterval(() => {
      setPomoSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [pomoRunning]);

  const pomoMins = String(Math.floor(pomoSeconds / 60)).padStart(2, "0");
  const pomoSecs = String(pomoSeconds % 60).padStart(2, "0");

  const activeAnchors = anchorsByEnergy[energy];
  const doneCount = activeAnchors.filter((a) => a.done).length;
  const targetCount = ENERGY_META[energy].target;
  const goalReached = doneCount >= targetCount;

  const toggleDemoAnchor = contextSafe((id: string, e: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorsByEnergy((prev) => ({
      ...prev,
      [energy]: prev[energy].map((a) => (a.id === id ? { ...a, done: !a.done } : a)),
    }));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const badge = e.currentTarget.querySelector(".demo-check-badge");
    if (badge) {
      gsap.fromTo(
        badge,
        { scale: 0.7 },
        { scale: 1, duration: 0.35, ease: "back.out(2.4)" }
      );
    }
  });

  const handleEnergySwitch = contextSafe((nextEnergy: DemoEnergy) => {
    setEnergy(nextEnergy);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      ".demo-anchor-card",
      { y: 6, opacity: 0.7 },
      { y: 0, opacity: 1, duration: 0.25, stagger: 0.04, ease: "power2.out", clearProps: "transform,opacity" }
    );
  });

  const handleQuickDump = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = quickDumpInput.trim();
    if (!clean) return;
    setAnchorsByEnergy((prev) => ({
      ...prev,
      [energy]: [
        ...prev[energy].slice(0, 2),
        { id: `d-${Date.now()}`, title: clean, track: "Quick Dump", done: false },
      ],
    }));
    setQuickDumpInput("");
    setDumpFeedback("Added to your desk");
    setTimeout(() => setDumpFeedback(""), 1800);
  };

  const handleWaterTap = contextSafe((e: React.MouseEvent<HTMLButtonElement>) => {
    setWaterGlasses((g) => (g >= 8 ? 1 : g + 1));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const drop = e.currentTarget.querySelector(".water-drop-icon");
    if (drop) {
      gsap.fromTo(drop, { y: -4, scale: 1.2 }, { y: 0, scale: 1, duration: 0.3, ease: "power2.out" });
    }
  });

  async function handleWaitlistSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);
    const referredBy =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("ref") || ""
        : "";
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, segment, wtpTier, referredBy }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Something went wrong. Please try again.");
      } else {
        setResult({
          referralCode: data.referralCode,
          message: data.message,
          alreadyRegistered: Boolean(data.alreadyRegistered),
        });
      }
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function copyReferralLink() {
    if (!result || typeof window === "undefined") return;
    const url = `${window.location.origin}/?ref=${result.referralCode}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div ref={pageRef} className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Floating Liquid Glass Nav Pill */}
      <header className="sticky top-0 z-30 px-4 pt-3 pb-1 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <LiquidGlass
            variant="pill"
            options={{
              scale: -85,
              chroma: 4.5,
              border: 0.09,
              blur: 3,
              saturate: 1.5,
              fallbackBlur: 18,
            }}
            className="flex min-h-[64px] items-center px-6 py-4"
          >
            <div className="flex w-full items-center justify-between gap-4">
              <Link
                href="/"
                className="flex items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
              >
                <UntangleLogo size="sm" wordmark="Untangle" animateOnMount />
              </Link>

              <nav className="hidden items-center gap-7 text-sm font-medium text-[var(--text-secondary)] md:flex">
                <a href="#contrast" className="transition-colors hover:text-[var(--text-primary)]">
                  Why Untangle
                </a>
                <a href="#packs" className="transition-colors hover:text-[var(--text-primary)]">
                  Life Packs
                </a>
                <a href="#pricing" className="transition-colors hover:text-[var(--text-primary)]">
                  Pricing
                </a>
                <a href="#faq" className="transition-colors hover:text-[var(--text-primary)]">
                  FAQ
                </a>
              </nav>

              <div className="flex items-center gap-2.5">
                <Link
                  href="/login"
                  className="hidden rounded-full px-3.5 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] sm:inline-block"
                >
                  Log in
                </Link>
                <Link
                  href="/app"
                  className="btn-tactile rounded-full bg-[var(--text-primary)] px-5 py-2 text-sm font-medium text-[var(--bg-canvas)] hover:opacity-90"
                >
                  Open Desk
                </Link>
              </div>
            </div>
          </LiquidGlass>
        </div>
      </header>

      <main>
        {/* EDITORIAL HERO (ABOVE THE FOLD) */}
        <section className="relative mx-auto flex min-h-[calc(100dvh-76px)] max-w-6xl flex-col justify-center px-4 py-10 sm:px-6 sm:py-14">
          {/* Soft ambient wash behind the hero */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-24 -z-10 h-[640px] bg-[radial-gradient(60%_50%_at_50%_0%,color-mix(in_oklab,var(--accent-terracotta)_10%,transparent),transparent_70%)]"
          />
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="hero-stagger font-serif text-4xl leading-[1.08] tracking-[-0.02em] text-balance text-[var(--text-primary)] sm:text-5xl lg:text-[3.5rem]">
              A calm daily desk that{" "}
              <span className="italic text-[var(--accent-terracotta)]">
                adapts to your energy.
              </span>
            </h1>

            <div className="hero-stagger mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/app"
                className="btn-tactile inline-flex items-center gap-2 rounded-full bg-[var(--text-primary)] px-6 py-3 text-sm font-medium text-[var(--bg-canvas)] hover:opacity-90"
              >
                <span>Try Live Workspace</span>
                <ArrowRight className="size-4" />
              </Link>
              <a
                href="#waitlist"
                className="btn-tactile inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                Reserve Founding Beta
              </a>
            </div>

          </div>

          {/* Signature hero visual: tangled yarn -> one calm line */}
          <HeroYarnStage />
        </section>

        {/* INTERACTIVE MINIATURE UNTANGLE DESK */}
        <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6 sm:pb-28">
          <div className="hero-stagger">
            <LiquidGlass variant="card" className="p-5 sm:p-7">
              {/* Top Bar of Desk */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
                <div className="flex items-center gap-4">
                  <DeskAtmosphereIllustration className="hidden h-12 w-20 shrink-0 sm:block" />
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="font-serif text-xl font-normal tracking-tight sm:text-2xl">
                        Today&apos;s Desk
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums transition-colors ${
                          goalReached
                            ? "bg-[var(--accent-sage)]/18 text-[var(--accent-sage)]"
                            : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {doneCount} / {targetCount} {energy === "low" ? "anchor goal" : "anchors"}
                      </span>
                      <RitualSparkBadge done={goalReached} className="size-6" />
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {ENERGY_META[energy].subtitle}
                    </p>
                  </div>
                </div>

                {/* Energy Mode Switcher */}
                <div
                  className="inline-flex rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
                  role="group"
                  aria-label="Try Energy Mode"
                >
                  {(
                    [
                      { id: "low", label: "Low", icon: BatteryLow },
                      { id: "mid", label: "Mid", icon: BatteryMedium },
                      { id: "high", label: "High", icon: BatteryFull },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = energy === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleEnergySwitch(item.id)}
                        className={`btn-tactile inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                          active
                            ? "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <Icon className="size-3.5" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Clickable Anchors + Quick Dump + 7-Day Stones */}
              <div className="mt-5 grid gap-6 lg:grid-cols-12">
                <div className="min-w-0 space-y-3 lg:col-span-8">
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                    <span>Tap any anchor to check it off</span>
                    {goalReached && (
                      <span className="inline-flex items-center gap-1 font-medium text-[var(--accent-sage)]">
                        <Sparkles className="size-3" />
                        Enough for today
                      </span>
                    )}
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {activeAnchors.map((anchor, idx) => (
                      <button
                        key={anchor.id}
                        type="button"
                        onClick={(e) => toggleDemoAnchor(anchor.id, e)}
                        className={`demo-anchor-card btn-tactile card-interactive flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-colors ${
                          anchor.done
                            ? "border-[var(--accent-sage)]/50 bg-[var(--accent-sage)]/10"
                            : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent-terracotta)]/60"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-secondary)] tabular-nums">
                            0{idx + 1} · {anchor.track}
                          </span>
                          <span
                            className={`demo-check-badge flex size-4 items-center justify-center rounded-full border ${
                              anchor.done
                                ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white"
                                : "border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                            }`}
                          >
                            {anchor.done && <Check className="size-2.5" />}
                          </span>
                        </div>
                        <p
                          className={`mt-3 text-sm font-medium leading-snug ${
                            anchor.done ? "line-through text-[var(--text-secondary)]" : ""
                          }`}
                        >
                          {anchor.title}
                        </p>
                      </button>
                    ))}
                  </div>

                  {/* Interactive Quick Brain Dump */}
                  <form onSubmit={handleQuickDump} className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={quickDumpInput}
                      onChange={(e) => setQuickDumpInput(e.target.value)}
                      placeholder="Try typing a quick thought (e.g. Email Prof. Chen)..."
                      className="h-9 flex-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--text-primary)] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="btn-tactile inline-flex h-9 items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <Plus className="size-3.5" />
                      <span>{dumpFeedback || "Dump"}</span>
                    </button>
                  </form>
                </div>

                {/* Live River Stones */}
                <div className="min-w-0 flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 lg:col-span-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">7-Day Stones</span>
                    <span className="text-xs font-medium text-[var(--accent-sage)] tabular-nums">
                      {doneCount > 0 ? "5 of 7 days" : "4 of 7 days"}
                    </span>
                  </div>
                  <RiverStonesGraphic
                    days={[true, true, false, true, true, false, doneCount > 0]}
                    labels={["M", "T", "W", "T", "F", "S", "S"]}
                  />
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Grace days protected · Missing a day never resets your stack.
                  </p>
                </div>
              </div>
            </LiquidGlass>
          </div>
        </section>

        {/* EDITORIAL CONTRAST + ILLUSTRATIONS */}
        <section id="contrast" className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="grid gap-10 md:grid-cols-2 md:gap-14">
              <div className="space-y-4">
                <h2 className="font-serif text-3xl leading-tight tracking-tight">
                  Traditional apps punish you for having an irregular week.
                </h2>
                <ul className="space-y-3 pt-2 text-sm text-[var(--text-secondary)]">
                  <li className="flex items-baseline gap-3 border-b border-[var(--border-hairline)] pb-3">
                    <span className="font-mono text-xs text-[var(--accent-terracotta)]">24 overdue</span>
                    <span>Red badges pile up after one busy exam week or sick day.</span>
                  </li>
                  <li className="flex items-baseline gap-3 border-b border-[var(--border-hairline)] pb-3">
                    <span className="font-mono text-xs text-[var(--accent-terracotta)]">0d streak</span>
                    <span>Missing Sunday resets weeks of quiet consistency back to zero.</span>
                  </li>
                  <li className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-[var(--accent-terracotta)]">3 hrs setup</span>
                    <span>Blank-canvas templates turn planning into another chore.</span>
                  </li>
                </ul>
              </div>

              <div className="flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6 sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <h3 className="font-serif text-2xl leading-snug">
                    Pick 2–3 life tracks. Park the rest without guilt.
                  </h3>
                  <CalmThreadSpoolIllustration className="h-14 w-16 shrink-0" />
                </div>

                <ol className="mt-6 space-y-4 text-sm">
                  <li className="flex gap-3">
                    <span className="tabular-nums font-semibold text-[var(--accent-terracotta)]">01</span>
                    <div>
                      <span className="font-medium">Dump the noise</span> — offload thoughts in{" "}
                      <kbd className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px]">⌘D</kbd>{" "}
                      before sorting.
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="tabular-nums font-semibold text-[var(--accent-sage)]">02</span>
                    <div>
                      <span className="font-medium">Protect 3 Anchors</span> — only three things need
                      to move today.
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="tabular-nums font-semibold text-[var(--accent-slate)]">03</span>
                    <div>
                      <span className="font-medium">Sync Google or Work Calendar</span> — pull real
                      commitments into one calm month.
                    </div>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* ASYMMETRIC BENTO LIFE PACKS WITH LIVE MICROINTERACTIONS */}
        <section id="packs" className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">
                Modular Life Packs
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Interactive tools that only appear when you need them. Try them right here.
              </p>
            </div>
            <Link
              href="/app"
              className="text-xs font-medium text-[var(--text-primary)] underline underline-offset-4 hover:opacity-80"
            >
              Open Packs in workspace →
            </Link>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-12">
            {/* Pack 1: Live Pomodoro Timer */}
            <div className="card-interactive flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 md:col-span-7">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold">Study &amp; Deep Work</h3>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-[var(--accent-slate)]/15 px-3 py-1 font-mono text-xs font-semibold text-[var(--accent-slate)] tabular-nums">
                      {pomoMins}:{pomoSecs}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPomoRunning((r) => !r)}
                      aria-label={pomoRunning ? "Pause focus timer" : "Start focus timer"}
                      className="btn-tactile flex size-7 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      {pomoRunning ? <Pause className="size-3" /> : <Play className="size-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPomoRunning(false);
                        setPomoSeconds(25 * 60);
                      }}
                      aria-label="Reset focus timer"
                      className="btn-tactile flex size-7 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <RotateCcw className="size-3" />
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  Built-in Pomodoro timer and exam countdowns without noisy productivity dashboards.
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-xs">
                <span className="font-medium">Typography Midterm Critique</span>
                <span className="text-[var(--accent-terracotta)] tabular-nums">In 3 days</span>
              </div>
            </div>

            {/* Pack 2: Live Money Safe-to-Spend */}
            <div className="card-interactive flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 md:col-span-5">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold">Money Reality Check</h3>
                  <span className="rounded-full bg-[var(--accent-terracotta)]/15 px-3 py-1 text-xs font-semibold text-[var(--accent-terracotta)] tabular-nums">
                    ${safeToSpend} left
                  </span>
                </div>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  A gentle weekly safe-to-spend check-in across Food, Transit, Bills, and Fun.
                </p>
              </div>
              <div className="mt-5 space-y-2.5">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent-terracotta)] transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.round((safeToSpend / 220) * 100))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    onClick={() => setSafeToSpend((s) => Math.max(0, s - 6))}
                    className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 font-medium hover:bg-[var(--bg-subtle)]"
                  >
                    − $6 Coffee
                  </button>
                  <button
                    type="button"
                    onClick={() => setSafeToSpend(142)}
                    className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>

            {/* Pack 3: Health & Live Growing Garden */}
            <div className="card-interactive flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 md:col-span-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold">Health &amp; Rituals</h3>
                  <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                    Tap hydration and low-energy habits—watch your garden grow quietly.
                  </p>
                </div>
                <RitualGardenIllustration
                  ratio={waterGlasses / 8}
                  className="h-16 w-24 shrink-0"
                />
              </div>

              <div className="mt-4 flex items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
                <span className="text-xs font-medium tabular-nums">
                  {waterGlasses} / 8 glasses today
                </span>
                <button
                  type="button"
                  onClick={handleWaterTap}
                  className="btn-tactile inline-flex items-center gap-1 rounded-full bg-[var(--accent-sage)]/15 px-3 py-1 text-xs font-medium text-[var(--accent-sage)] hover:bg-[var(--accent-sage)]/25"
                >
                  <Droplets className="water-drop-icon size-3.5" />
                  <span>+1 glass</span>
                </button>
              </div>
            </div>

            {/* Pack 4: Custom Packs & Weekly Reset Illustrations */}
            <div className="card-interactive flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 md:col-span-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold">Self-Care, Weekly Reset &amp; Custom Packs</h3>
                  <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                    Rotate 7-day self-care rhythms, reflect on Sunday with a 5-minute Weekly Reset,
                    or build your own custom Life Packs for internships and side projects.
                  </p>
                </div>
                <PacksTrayIllustration className="hidden h-14 w-24 shrink-0 sm:block" />
              </div>

              <div className="mt-5 flex items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3">
                <div className="flex items-center gap-3">
                  <WeeklyResetIllustration className="h-8 w-12 shrink-0" />
                  <span className="text-xs text-[var(--text-secondary)]">
                    Shareable Weekly Wins · Zero burnout guilt
                  </span>
                </div>
                <Link
                  href="/app"
                  className="text-xs font-medium text-[var(--text-primary)] hover:underline"
                >
                  Try it →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* PRICING & WAITLIST */}
        <section id="pricing" className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
              {/* Left: Clean 2-Tier Pricing */}
              <div className="space-y-6 lg:col-span-6">
                <div>
                  <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">
                    Free local desk.{" "}
                    <span className="text-[var(--text-secondary)]">Pro when you sync.</span>
                  </h2>
                  <p className="mt-2 text-sm text-[var(--text-secondary)]">
                    Use the full local-first workspace today at $0. Founding Beta members lock 50%
                    off Cloud Sync &amp; Mobile Companion for life.
                  </p>
                </div>

                <div className="divide-y divide-[var(--border-hairline)] rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                  <div className="p-5">
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm font-semibold">Desk (Local-First)</span>
                      <span className="tabular-nums text-lg font-semibold">$0 forever</span>
                    </div>
                    <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                      Energy Modes, Top 3 Anchors, 7-Day Stones, Calendar &amp; .ics sync, and
                      browser storage.
                    </p>
                  </div>

                  <div className="p-5">
                    <div className="flex items-baseline justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">Flow Pro</span>
                        <span className="rounded-full bg-[var(--accent-terracotta)]/15 px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-terracotta)]">
                          $4/mo Student
                        </span>
                      </div>
                      <span className="tabular-nums text-lg font-semibold">$7 / mo</span>
                    </div>
                    <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                      Encrypted Supabase Cloud Sync across laptop &amp; mobile PWA, unlimited Tracks,
                      custom Life Packs, and Weekly Reset history.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: Founding Beta Waitlist Card */}
              <div id="waitlist" className="lg:col-span-6">
                <LiquidGlass variant="panel" className="p-6 sm:p-7">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-serif text-2xl tracking-tight">
                        Reserve Founding Beta access
                      </h3>
                      <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                        Lock in 50% off Flow Pro for life (first 500 members). No credit card needed.
                      </p>
                    </div>
                    <QuietSpaceIllustration className="h-10 w-14 shrink-0" />
                  </div>

                  {result ? (
                    <div className="mt-5 rounded-2xl border border-[var(--accent-sage)]/40 bg-[var(--bg-canvas)] p-4">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <CheckCircle2 className="size-4 text-[var(--accent-sage)]" />
                        {result.message}
                      </div>
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">
                        Share your invite link with a classmate to move up the queue:
                      </p>
                      <div className="mt-3 flex items-center gap-2">
                        <code className="flex-1 truncate rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs">
                          {typeof window !== "undefined"
                            ? `${window.location.origin}/?ref=${result.referralCode}`
                            : `/?ref=${result.referralCode}`}
                        </code>
                        <button
                          type="button"
                          onClick={copyReferralLink}
                          className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-[var(--text-primary)] px-3 py-2 text-xs font-medium text-[var(--bg-canvas)]"
                        >
                          <Copy className="size-3.5" />
                          {copied ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleWaitlistSubmit} className="mt-5 space-y-3.5">
                      <div>
                        <label htmlFor="waitlist-email" className="block text-xs font-medium text-[var(--text-secondary)]">
                          Email (.edu or personal)
                        </label>
                        <input
                          id="waitlist-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="alex@university.edu"
                          className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--text-primary)]"
                        />
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="waitlist-segment" className="block text-xs font-medium text-[var(--text-secondary)]">
                            What are you untangling?
                          </label>
                          <select
                            id="waitlist-segment"
                            value={segment}
                            onChange={(e) => setSegment(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs outline-none focus:border-[var(--text-primary)]"
                          >
                            <option value="college-early-career">Classes &amp; Internships</option>
                            <option value="career-pivot">Career &amp; Side Projects</option>
                            <option value="adhd-overwhelm">Daily Overwhelm &amp; Focus</option>
                            <option value="student-teen">High School / Under 18</option>
                          </select>
                        </div>

                        <div>
                          <label htmlFor="waitlist-wtp" className="block text-xs font-medium text-[var(--text-secondary)]">
                            Fair price for Cloud Sync?
                          </label>
                          <select
                            id="waitlist-wtp"
                            value={wtpTier}
                            onChange={(e) => setWtpTier(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs outline-none focus:border-[var(--text-primary)]"
                          >
                            <option value="4-mo">$4 / mo (Student)</option>
                            <option value="7-mo">$7 / mo (Pro)</option>
                            <option value="39-founding">$39 once (Founding lock)</option>
                            <option value="free">$0 (Local-first only)</option>
                          </select>
                        </div>
                      </div>

                      {errorMsg && (
                        <p className="text-xs font-medium text-[var(--accent-terracotta)]">
                          {errorMsg}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="btn-tactile w-full rounded-full bg-[var(--text-primary)] py-2.5 text-sm font-medium text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-60"
                      >
                        {submitting ? "Reserving..." : "Reserve Founding Spot"}
                      </button>
                    </form>
                  )}
                </LiquidGlass>
              </div>
            </div>
          </div>
        </section>

        {/* QUIET ACCORDION FAQ */}
        <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <h2 className="font-serif text-3xl tracking-tight">Common questions</h2>
          <div className="mt-6 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-medium"
                    aria-expanded={isOpen}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`size-4 shrink-0 text-[var(--text-secondary)] transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-hairline)] py-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 text-xs text-[var(--text-secondary)] sm:flex-row sm:px-6">
          <UntangleLogo size="sm" wordmark="Untangle" />
          <div className="flex items-center gap-6">
            <Link href="/app" className="hover:text-[var(--text-primary)]">
              Workspace
            </Link>
            <Link href="/login" className="hover:text-[var(--text-primary)]">
              Log in
            </Link>
            <a href="#pricing" className="hover:text-[var(--text-primary)]">
              Pricing
            </a>
            <a href="#waitlist" className="hover:text-[var(--text-primary)]">
              Beta
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
