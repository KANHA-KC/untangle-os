"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  ArrowRight,
  Check,
  Copy,
  ChevronDown,
  Droplets,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from "lucide-react";
import { LandingNavbar } from "@/components/LandingNavbar";
import {
  CurrencyCode,
  DEFAULT_CURRENCY,
  detectLocalCurrency,
  formatMoney,
} from "@/lib/currency";
import { LiquidGlass } from "@/components/LiquidGlass";
import { UntangleLogo } from "@/components/UntangleLogo";
import { HeroYarnStage } from "@/components/HeroYarnStage";
import {
  DeskAtmosphereIllustration,
  EnergyFigureIllustration,
  FocusTracksIllustration,
  PacksTrayIllustration,
  QuietSpaceIllustration,
  RitualGardenIllustration,
  RiverStonesGraphic,
  WeeklyResetIllustration,
} from "@/components/Illustrations";

gsap.registerPlugin(useGSAP, ScrollTrigger);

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
    a: "Yes. Click Start Free or Try without sign-up to explore the guest workspace immediately. Create a free account anytime to save your desk and keep it synced across devices.",
  },
  {
    q: "Where is my data stored?",
    a: "When you sign in, your desk is stored and synced in your private cloud storage. Before signing up, guest trial sessions are kept temporarily in your browser.",
  },
];

const MONEY_DEMO_PRESETS: Record<
  CurrencyCode,
  { initial: number; budget: number; coffee: number }
> = {
  USD: { initial: 142, budget: 220, coffee: 6 },
  EUR: { initial: 130, budget: 200, coffee: 5 },
  GBP: { initial: 112, budget: 175, coffee: 4 },
  INR: { initial: 3550, budget: 5500, coffee: 150 },
  CAD: { initial: 190, budget: 300, coffee: 7 },
  AUD: { initial: 210, budget: 330, coffee: 7 },
  NZD: { initial: 230, budget: 360, coffee: 7 },
  SGD: { initial: 190, budget: 300, coffee: 7 },
  AED: { initial: 520, budget: 800, coffee: 22 },
  JPY: { initial: 21000, budget: 33000, coffee: 650 },
  CNY: { initial: 1000, budget: 1550, coffee: 35 },
  KRW: { initial: 190000, budget: 300000, coffee: 5500 },
  CHF: { initial: 125, budget: 195, coffee: 6 },
  SEK: { initial: 1450, budget: 2250, coffee: 55 },
  BRL: { initial: 750, budget: 1150, coffee: 18 },
  MXN: { initial: 2500, budget: 3900, coffee: 85 },
  ZAR: { initial: 2500, budget: 3900, coffee: 65 },
  NGN: { initial: 45000, budget: 70000, coffee: 2500 },
  PHP: { initial: 7800, budget: 12000, coffee: 180 },
};

export function LandingPage() {
  const pageRef = useRef<HTMLDivElement>(null);
  const { contextSafe } = useGSAP({ scope: pageRef });

  const [energy, setEnergy] = useState<DemoEnergy>("mid");
  const [demoEnergyPct, setDemoEnergyPct] = useState(55);
  const [isDemoDragging, setIsDemoDragging] = useState(false);
  const [anchorsByEnergy, setAnchorsByEnergy] = useState(INITIAL_ANCHORS);
  const [quickDumpInput, setQuickDumpInput] = useState("");
  const [dumpFeedback, setDumpFeedback] = useState("");

  // Interactive Pack micro-widgets
  const [pomoRunning, setPomoRunning] = useState(false);
  const [pomoSeconds, setPomoSeconds] = useState(25 * 60);
  const [demoCurrency, setDemoCurrency] = useState<CurrencyCode>(DEFAULT_CURRENCY);
  const [safeToSpend, setSafeToSpend] = useState(MONEY_DEMO_PRESETS[DEFAULT_CURRENCY].initial);
  const [waterGlasses, setWaterGlasses] = useState(4);

  useEffect(() => {
    const detected = detectLocalCurrency();
    if (detected !== DEFAULT_CURRENCY) {
      setDemoCurrency(detected);
      setSafeToSpend(MONEY_DEMO_PRESETS[detected].initial);
    }
  }, []);

  const moneyPreset = MONEY_DEMO_PRESETS[demoCurrency];

  const [openFaqs, setOpenFaqs] = useState<number[]>([0]);

  const toggleFaq = (idx: number) => {
    setOpenFaqs((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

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

      // Smooth ScrollTrigger reveals for sections below the hero (triggered per item near viewport center)
      gsap.utils.toArray<HTMLElement>(".scroll-reveal-item").forEach((item) => {
        const isBottomFaq = Boolean(item.closest("#faq"));
        gsap.from(item, {
          y: 22,
          scale: 0.985,
          opacity: 0,
          duration: 0.65,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: item,
            start: isBottomFaq ? "top 80%" : "top 62%",
            once: true,
          },
        });
      });

      // Concentric Year / Month / Day rings draw-in on scroll
      const ringArcs = gsap.utils.toArray<SVGCircleElement>(".concentric-ring-arc");
      if (ringArcs.length > 0) {
        gsap.from(ringArcs, {
          strokeDashoffset: (_idx: number, el: SVGCircleElement) =>
            Number(el.getAttribute("stroke-dasharray") || 300),
          duration: 0.95,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".concentric-rings-card",
            start: "top 62%",
            once: true,
          },
        });
      }

      // Focus Tracks illustration + 01-03 steps staggered entrance
      const focusCard = pageRef.current?.querySelector(".focus-tracks-card");
      if (focusCard) {
        const focusTl = gsap.timeline({
          scrollTrigger: {
            trigger: focusCard,
            start: "top 60%",
            once: true,
          },
        });
        focusTl
          .from(".focus-track-active", {
            x: -10,
            opacity: 0,
            duration: 0.45,
            stagger: 0.08,
            ease: "power2.out",
            clearProps: "transform,opacity",
          })
          .from(
            ".focus-track-paused",
            {
              x: 8,
              opacity: 0,
              duration: 0.4,
              stagger: 0.06,
              ease: "power2.out",
              clearProps: "transform,opacity",
            },
            "-=0.25"
          )
          .from(
            ".focus-track-sun",
            {
              scale: 0.4,
              opacity: 0,
              transformOrigin: "center center",
              duration: 0.45,
              ease: "back.out(2)",
              clearProps: "transform,opacity",
            },
            "-=0.3"
          )
          .from(
            ".focus-step-item",
            {
              y: 10,
              opacity: 0,
              duration: 0.4,
              stagger: 0.08,
              ease: "power2.out",
              clearProps: "transform,opacity",
            },
            "-=0.35"
          );
      }

      // Pointer-driven quickTo micro-parallax for the Desk illustration
      const deskCard = pageRef.current?.querySelector<HTMLElement>(".desk-card-interactive");
      const deskIllus = pageRef.current?.querySelector<HTMLElement>(".desk-illustration-float");
      if (deskCard && deskIllus && window.matchMedia("(pointer: fine)").matches) {
        const xTo = gsap.quickTo(deskIllus, "x", { duration: 0.45, ease: "power3.out" });
        const yTo = gsap.quickTo(deskIllus, "y", { duration: 0.45, ease: "power3.out" });
        const onMove = (e: PointerEvent) => {
          const rect = deskCard.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          xTo(nx * 8);
          yTo(ny * 6);
        };
        const onLeave = () => {
          xTo(0);
          yTo(0);
        };
        deskCard.addEventListener("pointermove", onMove);
        deskCard.addEventListener("pointerleave", onLeave);
        return () => {
          deskCard.removeEventListener("pointermove", onMove);
          deskCard.removeEventListener("pointerleave", onLeave);
        };
      }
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

  const handleQuickDump = contextSafe((e: React.FormEvent) => {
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
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      ".dump-plus-icon",
      { rotation: 90, scale: 1.25 },
      { rotation: 0, scale: 1, duration: 0.35, ease: "back.out(2)" }
    );
    requestAnimationFrame(() => {
      const cards = pageRef.current?.querySelectorAll(".demo-anchor-card");
      const last = cards?.[cards.length - 1];
      if (last) {
        gsap.fromTo(
          last,
          { y: 8, scale: 0.96, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.32, ease: "power2.out", clearProps: "transform,opacity" }
        );
      }
    });
  });

  const handleWaterTap = contextSafe((e: React.MouseEvent<HTMLButtonElement>) => {
    setWaterGlasses((g) => (g >= 8 ? 1 : g + 1));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const drop = e.currentTarget.querySelector(".water-drop-icon");
    if (drop) {
      gsap.fromTo(drop, { y: -4, scale: 1.2 }, { y: 0, scale: 1, duration: 0.3, ease: "power2.out" });
    }
  });

  const handlePomoToggle = contextSafe(() => {
    setPomoRunning((r) => !r);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      ".pomo-readout",
      { scale: 1.08 },
      { scale: 1, duration: 0.28, ease: "back.out(2)" }
    );
  });

  const handlePomoReset = contextSafe(() => {
    setPomoRunning(false);
    setPomoSeconds(25 * 60);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      ".pomo-reset-icon",
      { rotation: -180 },
      { rotation: 0, duration: 0.4, ease: "back.out(1.7)" }
    );
  });

  const animateMoneyChange = contextSafe((nextAmount: number) => {
    setSafeToSpend(nextAmount);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      ".money-left-pill",
      { scale: 0.92 },
      { scale: 1, duration: 0.3, ease: "back.out(2.2)" }
    );
    gsap.to(".money-progress-fill", {
      scaleX: Math.min(1, Math.max(0, nextAmount / moneyPreset.budget)),
      duration: 0.35,
      ease: "power2.out",
    });
  });

  return (
    <div ref={pageRef} className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Floating Liquid Glass Nav Pill */}
      <LandingNavbar isHome />

      <main>
        {/* EDITORIAL HERO (ABOVE THE FOLD) */}
        <section className="relative mx-auto flex min-h-[calc(100dvh-76px)] max-w-6xl flex-col justify-center px-4 pt-6 pb-12 sm:px-6 sm:pt-8 sm:pb-16">
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="hero-stagger -mt-4 font-display font-medium text-5xl leading-[1.06] tracking-[-0.025em] text-balance text-[var(--text-primary)] sm:-mt-6 sm:text-6xl lg:text-[4.25rem]">
              Too much{" "}
              <span className="text-[var(--accent-terracotta)]/80">
                on your mind?
              </span>
            </h1>

            <p className="hero-stagger mx-auto mt-4 max-w-xl text-base text-[var(--text-secondary)] text-pretty sm:text-lg">
              Untangle your thoughts in a minute and track your life in one place.
            </p>

            <div className="hero-stagger mt-7 flex flex-wrap items-center justify-center gap-3 sm:mt-8">
              <Link
                href="/app?guest=1"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile inline-flex items-center gap-2 rounded-full bg-[var(--text-primary)] px-6 py-3 text-sm font-medium text-[var(--bg-canvas)] hover:opacity-90"
              >
                <span>Try without sign-up</span>
                <ArrowRight className="size-4" />
              </Link>
            </div>

          </div>

          {/* Signature hero visual: tangled yarn -> one calm line */}
          <HeroYarnStage />
        </section>

        {/* INTERACTIVE MINIATURE UNTANGLE DESK (Matches Current Bento UI) */}
        <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6 sm:pb-28">
          <div className="hero-stagger">
            <LiquidGlass variant="panel" className="flex gap-4 p-4 sm:p-5">
              {/* Sleek Dark Left Rail */}
              <div className="hidden w-12 shrink-0 flex-col items-center justify-between rounded-2xl bg-[#111214] py-4 md:flex">
                <div className="flex flex-col items-center gap-3">
                  <span className="size-6 rounded-lg bg-[var(--accent-lime)]" />
                  <span className="mt-1 size-5 rounded-full bg-white/15" />
                  <span className="size-5 rounded-full bg-white/10" />
                  <span className="size-5 rounded-full bg-white/10" />
                  <span className="size-5 rounded-full bg-white/10" />
                </div>
                <span className="size-6 rounded-full bg-[var(--accent-terracotta)]/90" />
              </div>

              {/* Bento Workspace Grid */}
              <div className="min-w-0 flex-1 space-y-4">
                {/* Top Row: Today's Desk Hero (8 cols) + Dark Concentric Ring (4 cols) */}
                <div className="grid gap-4 lg:grid-cols-12">
                  <div className="desk-card-interactive flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-8">
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h2 className="font-display text-xl font-medium tracking-tight sm:text-2xl">
                            Today&apos;s Desk
                          </h2>
                          <p className="mt-0.5 min-h-[2rem] text-xs leading-4 text-[var(--text-secondary)]">
                            {ENERGY_META[energy].subtitle}
                          </p>
                        </div>
                        <DeskAtmosphereIllustration className="desk-illustration-float hidden h-12 w-16 shrink-0 will-change-transform sm:block" />
                      </div>

                      {/* Interactive Top 3 Anchors */}
                      <div className="mt-4 grid min-h-[112px] gap-2.5 sm:grid-cols-3">
                        {activeAnchors.map((anchor, idx) => (
                          <button
                            key={anchor.id}
                            type="button"
                            onClick={(e) => toggleDemoAnchor(anchor.id, e)}
                            className={`demo-anchor-card btn-tactile card-interactive flex min-h-[112px] flex-col justify-between rounded-2xl border p-3.5 text-left transition-colors ${
                              anchor.done
                                ? "border-[var(--accent-sage)]/50 bg-[var(--accent-sage)]/10"
                                : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent-terracotta)]/60"
                            }`}
                          >
                            <div className="flex w-full items-center justify-between gap-2">
                              <span className="truncate text-[10px] font-medium uppercase tracking-wider text-[var(--text-secondary)] tabular-nums">
                                0{idx + 1} · {anchor.track}
                              </span>
                              <span
                                className={`demo-check-badge flex size-4 shrink-0 items-center justify-center rounded-full border ${
                                  anchor.done
                                    ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-[var(--on-sage)]"
                                    : "border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                                }`}
                              >
                                {anchor.done && <Check className="size-2.5" />}
                              </span>
                            </div>
                            <p
                              className={`mt-2.5 line-clamp-2 text-xs font-medium leading-snug sm:text-sm ${
                                anchor.done ? "line-through text-[var(--text-secondary)]" : ""
                              }`}
                            >
                              {anchor.title}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Interactive Quick Brain Dump */}
                    <form onSubmit={handleQuickDump} className="mt-4 flex items-center gap-2">
                      <input
                        type="text"
                        value={quickDumpInput}
                        onChange={(e) => setQuickDumpInput(e.target.value)}
                        placeholder="Try typing a quick thought (e.g. Email Prof. Chen)..."
                        className="h-9 flex-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--text-primary)] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="btn-tactile inline-flex h-9 items-center gap-1 rounded-full bg-[var(--text-primary)] px-3.5 text-xs font-medium text-[var(--bg-canvas)] hover:opacity-90"
                      >
                        <Plus className="dump-plus-icon size-3.5" />
                        <span>{dumpFeedback || "Dump"}</span>
                      </button>
                    </form>
                  </div>

                  {/* Dark Concentric Year / Month / Day Ring Card */}
                  <div className="concentric-rings-card rail-panel flex flex-col justify-between p-5 lg:col-span-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[var(--rail-muted)]">Year 2026</span>
                      <span className="text-[11px] font-medium text-[var(--rail-muted)]">
                        Year · Month · Day
                      </span>
                    </div>
                    <div className="relative my-3 flex items-center justify-center">
                      <svg className="size-36 -rotate-90" viewBox="0 0 140 140" aria-hidden="true">
                        <circle cx="70" cy="70" r="60" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
                        <circle
                          className="concentric-ring-arc"
                          cx="70"
                          cy="70"
                          r="60"
                          fill="none"
                          stroke="var(--accent-lime)"
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeDasharray="377"
                          strokeDashoffset="20"
                        />
                        <circle cx="70" cy="70" r="49" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
                        <circle
                          className="concentric-ring-arc"
                          cx="70"
                          cy="70"
                          r="49"
                          fill="none"
                          stroke="#4ECDC4"
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeDasharray="308"
                          strokeDashoffset="188"
                        />
                        <circle cx="70" cy="70" r="38" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
                        <circle
                          className="concentric-ring-arc"
                          cx="70"
                          cy="70"
                          r="38"
                          fill="none"
                          stroke="#F27B58"
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeDasharray="239"
                          strokeDashoffset="100"
                        />
                      </svg>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-base font-semibold tracking-tight tabular-nums text-[var(--rail-ink)]">
                          346/365
                        </span>
                        <span className="text-[10px] text-[var(--rail-muted)]">95% · days</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-center gap-3 text-[11px] text-[var(--rail-muted)] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <span className="size-1.5 rounded-full bg-[var(--accent-lime)]" />
                        Year 95%
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="size-1.5 rounded-full bg-[#4ECDC4]" />
                        Month 39%
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="size-1.5 rounded-full bg-[#F27B58]" />
                        Day 58%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Row: Soft Lime Energy Slider Card + Lilac Active Days Card */}
                <div className="grid gap-4 md:grid-cols-2">
                  {/* Soft Lime Energy Card with Monocolor Human Figure & 0-100% Scrubber */}
                  <div className="card-lime flex flex-col justify-between rounded-3xl p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold">Your energy level</h3>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          Slide from 0–100% — watch your anchors adapt live.
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-center gap-0.5 text-[var(--text-primary)]">
                        <EnergyFigureIllustration level={energy} className="size-9" />
                        <span className="text-[11px] font-semibold tabular-nums opacity-80">
                          {demoEnergyPct}%
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 px-2.5">
                      <div className="relative flex h-8 touch-none items-center">
                        <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--text-primary)]/12">
                          <div
                            className={`h-full w-full origin-left rounded-full bg-[var(--energy-pill-bg)] ${
                              isDemoDragging ? "" : "transition-transform duration-200 ease-[var(--ease-out)]"
                            }`}
                            style={{ transform: `scaleX(${Math.max(0.03, demoEnergyPct / 100)})` }}
                          />
                        </div>
                        <div
                          aria-hidden="true"
                          className={`pointer-events-none absolute top-1/2 -ml-2.5 flex size-5 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--energy-pill-bg)] text-[var(--energy-pill-text)] ring-2 ring-[var(--bg-surface)] ${
                            isDemoDragging
                              ? "scale-110"
                              : "transition-[left,transform] duration-200 ease-[var(--ease-out)]"
                          }`}
                          style={{ left: `${demoEnergyPct}%` }}
                        >
                          <span className="size-1.5 rounded-full bg-current" />
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={demoEnergyPct}
                          onPointerDown={() => setIsDemoDragging(true)}
                          onPointerUp={() => setIsDemoDragging(false)}
                          onPointerCancel={() => setIsDemoDragging(false)}
                          onBlur={() => setIsDemoDragging(false)}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setDemoEnergyPct(val);
                            const nextZone: DemoEnergy =
                              val <= 33 ? "low" : val <= 66 ? "mid" : "high";
                            if (nextZone !== energy) handleEnergySwitch(nextZone);
                          }}
                          aria-label="Try interactive energy slider"
                          className="absolute -inset-x-2.5 inset-y-0 h-full w-[calc(100%+1.25rem)] cursor-pointer opacity-0"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Lilac Active Days Card */}
                  <div className="card-lilac flex flex-col justify-between rounded-3xl p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-sm font-semibold">Active days this week</h3>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          Grace days protected · Missing a day never resets your stack.
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">
                        {doneCount > 0 ? "5/7" : "4/7"} days
                      </span>
                    </div>
                    <RiverStonesGraphic
                      days={[true, true, false, true, true, false, doneCount > 0]}
                      labels={["M", "T", "W", "T", "F", "S", "S"]}
                    />
                  </div>
                </div>
              </div>
            </LiquidGlass>
          </div>
        </section>

        {/* EDITORIAL CONTRAST + ILLUSTRATIONS */}
        <section id="contrast" className="scroll-reveal-group border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="grid gap-10 md:grid-cols-2 md:gap-14">
              <div className="scroll-reveal-item space-y-4">
                <h2 className="font-display font-medium text-3xl leading-tight tracking-tight">
                  A workspace that{" "}
                  <span className="text-[var(--text-primary)]/40">adapts to your energy.</span>
                </h2>
                <ul className="space-y-3 pt-2 text-sm text-[var(--text-secondary)]/85">
                  <li className="grid grid-cols-[6.75rem_minmax(0,1fr)] items-baseline gap-4 border-b border-[var(--border-hairline)] pb-3">
                    <span className="whitespace-nowrap font-mono text-xs text-[var(--accent-terracotta)]">
                      1–3 tasks
                    </span>
                    <span>Focus on your top tasks. On low-energy days, finish one task and stop.</span>
                  </li>
                  <li className="grid grid-cols-[6.75rem_minmax(0,1fr)] items-baseline gap-4 border-b border-[var(--border-hairline)] pb-3">
                    <span className="whitespace-nowrap font-mono text-xs text-[var(--accent-terracotta)]">
                      Active days
                    </span>
                    <span>Track active days instead of strict streaks. Rest days do not erase your progress.</span>
                  </li>
                  <li className="grid grid-cols-[6.75rem_minmax(0,1fr)] items-baseline gap-4">
                    <span className="whitespace-nowrap font-mono text-xs text-[var(--accent-terracotta)]">
                      1 min setup
                    </span>
                    <span>Open your desk and start immediately. No empty templates to build first.</span>
                  </li>
                </ul>
              </div>

              <div className="focus-tracks-card scroll-reveal-item flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6 sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <h3 className="font-display tracking-tight font-medium text-2xl leading-snug">
                    Keep 2 to 3 focus areas.{" "}
                    <span className="text-[var(--text-primary)]/40">Pause the rest.</span>
                  </h3>
                  <FocusTracksIllustration className="h-16 w-28 shrink-0 sm:h-[72px] sm:w-32" />
                </div>

                <ol className="mt-6 space-y-4 text-sm">
                  <li className="focus-step-item flex gap-3">
                    <span className="tabular-nums font-semibold text-[var(--accent-terracotta)]">01</span>
                    <div>
                      <span className="font-medium">Save thoughts in Dump</span> — Press{" "}
                      <kbd className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px]">⌘D</kbd>{" "}
                      to record notes fast. Sort them later.
                    </div>
                  </li>
                  <li className="focus-step-item flex gap-3">
                    <span className="tabular-nums font-semibold text-[var(--accent-terracotta)]">02</span>
                    <div>
                      <span className="font-medium">Set 3 top tasks</span> — Choose only three items to finish today.
                    </div>
                  </li>
                  <li className="focus-step-item flex gap-3">
                    <span className="tabular-nums font-semibold text-[var(--accent-terracotta)]">03</span>
                    <div>
                      <span className="font-medium">Connect your calendar</span> — View Google or work events in one monthly view.
                    </div>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* ASYMMETRIC BENTO LIFE PACKS WITH LIVE MICROINTERACTIONS */}
        <section id="packs" className="scroll-reveal-group mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="scroll-reveal-item flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display font-medium text-3xl tracking-tight sm:text-4xl">
                Life Packs{" "}
                <span className="text-[var(--text-primary)]/40">when you need them.</span>
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]/80">
                Tools that appear only when you need them. Test them below.
              </p>
            </div>
            <Link
              href="/app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-[var(--text-primary)] underline underline-offset-4 hover:opacity-80"
            >
              Open Packs in workspace →
            </Link>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-12">
            {/* Pack 1: Live Pomodoro Timer */}
            <div className="scroll-reveal-item card-interactive flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 md:col-span-7">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold">Study &amp; Deep Work</h3>
                  <div className="flex items-center gap-1.5">
                    <span className="pomo-readout rounded-full bg-[var(--accent-slate)]/15 px-3 py-1 font-mono text-xs font-semibold text-[var(--accent-slate)] tabular-nums">
                      {pomoMins}:{pomoSecs}
                    </span>
                    <button
                      type="button"
                      onClick={handlePomoToggle}
                      aria-label={pomoRunning ? "Pause focus timer" : "Start focus timer"}
                      className="btn-tactile flex size-7 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      {pomoRunning ? <Pause className="size-3" /> : <Play className="size-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={handlePomoReset}
                      aria-label="Reset focus timer"
                      className="btn-tactile flex size-7 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <RotateCcw className="pomo-reset-icon size-3" />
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
            <div className="scroll-reveal-item card-interactive flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 md:col-span-5">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold">Money Reality Check</h3>
                  <span className="money-left-pill rounded-full bg-[var(--accent-terracotta)]/15 px-3 py-1 text-xs font-semibold text-[var(--accent-terracotta)] tabular-nums">
                    {formatMoney(safeToSpend, demoCurrency, { wholeNumbers: true })} left
                  </span>
                </div>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  A gentle weekly safe-to-spend check-in across Food, Transit, Bills, and Fun.
                </p>
              </div>
              <div className="mt-5 space-y-2.5">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="money-progress-fill h-full w-full origin-left rounded-full bg-[var(--accent-terracotta)] will-change-transform"
                    style={{
                      transform: `scaleX(${Math.min(1, Math.max(0, safeToSpend / moneyPreset.budget))})`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    onClick={() => animateMoneyChange(Math.max(0, safeToSpend - moneyPreset.coffee))}
                    className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 font-medium hover:bg-[var(--bg-subtle)]"
                  >
                    − {formatMoney(moneyPreset.coffee, demoCurrency, { wholeNumbers: true })} Coffee
                  </button>
                  <button
                    type="button"
                    onClick={() => animateMoneyChange(moneyPreset.initial)}
                    className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>

            {/* Pack 3: Health & Live Growing Garden */}
            <div className="scroll-reveal-item card-interactive flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 md:col-span-5">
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
            <div className="scroll-reveal-item card-interactive flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 md:col-span-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold">Self-Care, Weekly Reset &amp; Custom Packs</h3>
                  <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                    Rotate 7-day self-care rhythms, reflect on Sunday with a 5-minute Weekly Reset,
                    or build your own custom Life Packs for internships and side projects.
                  </p>
                </div>
                <PacksTrayIllustration className="hidden h-16 w-24 shrink-0 sm:block" />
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
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[var(--text-primary)] hover:underline"
                >
                  Try it →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* PRICING & PILOT */}
        <section id="pricing" className="scroll-reveal-group border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-20 sm:py-24">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-10">
              {/* Left: Pilot Message + What I'm Building Next (outside card) */}
              <div className="scroll-reveal-item lg:col-span-6">
                <h2 className="font-display font-medium text-3xl leading-[1.12] tracking-tight sm:text-4xl">
                  Free during the pilot.
                  <br />
                  <span className="text-[var(--text-primary)]/40">
                    Help me to shape what comes next.
                  </span>
                </h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
                  Use Untangle free while I&apos;m building (I promise it won&apos;t be expensive
                  later). Let&apos;s co-create a better place to track and win in life.
                </p>

                <div className="mt-8 border-t border-[var(--border-hairline)] pt-6">
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Coming Next
                  </div>
                  <ul className="mt-3 space-y-2.5 text-sm leading-snug text-[var(--text-secondary)]">
                    {[
                      "Add a friend to view your progress, share updates, and reach your goals together.",
                      "Use new Life Packs for study, work, and daily habits.",
                      "View your top tasks on your home screen with widgets.",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[var(--accent-ochre)]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Right: Live in Pilot Card */}
              <div className="scroll-reveal-item lg:col-span-6">
                <LiquidGlass variant="panel" className="p-6 sm:p-8">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-display text-xl font-medium leading-snug tracking-tight sm:text-2xl">
                      Ready to use in your browser right now.
                    </h3>
                    <QuietSpaceIllustration className="h-10 w-14 shrink-0" />
                  </div>

                  <ul className="mt-6 space-y-3 text-sm leading-snug text-[var(--text-primary)]">
                    {[
                      "Track your top tasks, energy level, quick notes, and calendar in one place.",
                      "Log in to sync your tasks across your devices.",
                      "Activate starter Life Packs only when you need extra tools.",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 size-4 shrink-0 text-[var(--accent-sage)]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href="/login"
                    className="btn-tactile mt-7 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--text-primary)] py-3 text-sm font-medium text-[var(--bg-canvas)] hover:opacity-90"
                  >
                    <span>Start untangling</span>
                    <ArrowRight className="size-4" />
                  </Link>
                </LiquidGlass>
              </div>
            </div>
          </div>
        </section>

        {/* QUIET ACCORDION FAQ */}
        <section id="faq" className="scroll-reveal-group mx-auto max-w-5xl px-4 py-16 sm:px-6">
          <h2 className="scroll-reveal-item font-display font-medium text-3xl tracking-tight">
            Common <span className="text-[var(--text-primary)]/40">questions</span>
          </h2>
          <div className="scroll-reveal-item mt-6 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
            {FAQS.map((item, idx) => {
              const isOpen = openFaqs.includes(idx);
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => toggleFaq(idx)}
                    className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-medium"
                    aria-expanded={isOpen}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`size-4 shrink-0 text-[var(--text-secondary)] transition-transform duration-200 ease-out ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                      isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="pb-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-hairline)] py-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 text-xs text-[var(--text-secondary)] sm:flex-row sm:px-6">
          <UntangleLogo size="sm" wordmark="Untangle" />
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <Link
              href="/app"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--text-primary)]"
            >
              Workspace
            </Link>
            <Link
              href="/login"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--text-primary)]"
            >
              Log in
            </Link>
            <a href="#pricing" className="hover:text-[var(--text-primary)]">
              Pricing
            </a>
            <Link href="/privacy" className="hover:text-[var(--text-primary)]">
              Privacy Policy
            </Link>
            <Link href="/gdpr" className="hover:text-[var(--text-primary)]">
              GDPR
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
