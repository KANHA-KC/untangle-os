"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BatteryLow,
  BatteryMedium,
  BatteryFull,
  Check,
  CheckCircle2,
  Copy,
  BookOpen,
  Wallet,
  HeartPulse,
  Compass,
  ChevronDown,
} from "lucide-react";
import { UntangleLogo } from "@/components/UntangleLogo";
import { ThreadLoader } from "@/components/ThreadLoader";

type DemoEnergy = "low" | "mid" | "high";

interface DemoAnchor {
  id: string;
  title: string;
  track: string;
  done: boolean;
}

const INITIAL_ANCHORS: Record<DemoEnergy, DemoAnchor[]> = {
  low: [
    { id: "low-1", title: "Submit 1-page internship reflection", track: "Fall Studio", done: true },
    { id: "low-2", title: "Drink water & 15-min walk", track: "Steady Movement", done: false },
  ],
  mid: [
    { id: "mid-1", title: "Tighten hero copy on case study", track: "Job Search", done: true },
    { id: "mid-2", title: "Read Chapter 4 typography notes", track: "Fall Studio", done: false },
    { id: "mid-3", title: "Log weekly groceries & transit", track: "Money Check", done: false },
  ],
  high: [
    { id: "high-1", title: "Export 3 mobile portfolio mockups", track: "Job Search", done: true },
    { id: "high-2", title: "Draft 6-slide midterm critique deck", track: "Fall Studio", done: false },
    { id: "high-3", title: "Send 2 warm alumni intro notes", track: "Job Search", done: false },
  ],
};

const ENERGY_META: Record<
  DemoEnergy,
  {
    label: string;
    caption: string;
    badgeColor: string;
    hiddenNote: string;
  }
> = {
  low: {
    label: "Low Energy (20%)",
    caption: "Protect your baseline. Everything non-essential steps back.",
    badgeColor: "var(--accent-ochre)",
    hiddenNote: "4 non-urgent tasks tucked away. Zero red overdue badges.",
  },
  mid: {
    label: "Mid Energy (60%)",
    caption: "Steady, sustainable momentum across your Top 3 Anchors.",
    badgeColor: "var(--accent-terracotta)",
    hiddenNote: "Balanced day: 3 Anchors visible, Parking Lot keeps side ideas safe.",
  },
  high: {
    label: "High Energy (100%)",
    caption: "Deep focus unlocked. Knock out heavy creative & study blocks.",
    badgeColor: "var(--accent-sage)",
    hiddenNote: "Deep work timer & afternoon sprint blocks ready when you are.",
  },
};

const FAQS = [
  {
    q: "Do I have to spend hours setting it up like Notion?",
    a: "No. Untangle OS starts with a 60-second Brain Dump: type what is stressing you out, pick 2–3 active Tracks, and your Today desk is ready immediately. No blank canvases or database wiring.",
  },
  {
    q: "What happens if I miss a day or have a burnt-out week?",
    a: "Nothing turns red, and no streak resets to zero. Our 7-Day Stacked-Stone visual adds a stone on days you show up, and missing a day never knocks the stack down. Toggle Low-Energy Mode anytime to trim your day to 1–2 essential anchors.",
  },
  {
    q: "Is it actually free to try right now?",
    a: "Yes. Click 'Try Live Desk' to use the full local-first workspace in your browser right now with zero signup. Joining the Founding Beta waitlist reserves your spot for Cloud Sync, iOS/Android Companion, and the 50% lifetime Founding rate.",
  },
  {
    q: "Where does my data live?",
    a: "Right now, Untangle OS runs 100% local-first in your browser so your brain dumps and money notes stay private on your device. Encrypted Cloud Sync is launching first for Founding Beta members.",
  },
  {
    q: "Who is Untangle OS built for?",
    a: "It is designed specifically for college students and early-career adults (ages 18–25) balancing classes, internships, side projects, and irregular schedules, especially if traditional streak-based apps gave you anxiety.",
  },
];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]";

export function LandingPage() {
  const [energy, setEnergy] = useState<DemoEnergy>("mid");
  const [anchorsByEnergy, setAnchorsByEnergy] =
    useState<Record<DemoEnergy, DemoAnchor[]>>(INITIAL_ANCHORS);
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
  const [showFullLoader, setShowFullLoader] = useState(false);
  const logoClicksRef = useRef(0);
  const logoClickResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleLandingLogoClick(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    logoClicksRef.current += 1;
    if (logoClickResetRef.current) {
      clearTimeout(logoClickResetRef.current);
    }
    if (logoClicksRef.current >= 4) {
      logoClicksRef.current = 0;
      setShowFullLoader(true);
      setTimeout(() => setShowFullLoader(false), 4500);
      return;
    }
    logoClickResetRef.current = setTimeout(() => {
      logoClicksRef.current = 0;
    }, 1800);
  }

  const currentMeta = ENERGY_META[energy];
  const currentAnchors = anchorsByEnergy[energy];
  const doneCount = currentAnchors.filter((a) => a.done).length;

  function toggleDemoAnchor(id: string) {
    setAnchorsByEnergy((prev) => ({
      ...prev,
      [energy]: prev[energy].map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      ),
    }));
  }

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
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {showFullLoader && (
        <ThreadLoader fullScreen message="Untangling your workspace..." />
      )}
      {/* Sticky Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            onClick={handleLandingLogoClick}
            className={`rounded-full ${focusRing}`}
          >
            <UntangleLogo wordmark="Untangle OS" size="sm" />
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 text-sm text-[var(--text-secondary)] md:flex"
          >
            <a
              href="#how-it-works"
              className={`rounded-md px-1 py-0.5 transition-colors duration-150 hover:text-[var(--text-primary)] ${focusRing}`}
            >
              How it works
            </a>
            <a
              href="#packs"
              className={`rounded-md px-1 py-0.5 transition-colors duration-150 hover:text-[var(--text-primary)] ${focusRing}`}
            >
              Life Packs
            </a>
            <a
              href="#pricing"
              className={`rounded-md px-1 py-0.5 transition-colors duration-150 hover:text-[var(--text-primary)] ${focusRing}`}
            >
              Pricing
            </a>
            <a
              href="#faq"
              className={`rounded-md px-1 py-0.5 transition-colors duration-150 hover:text-[var(--text-primary)] ${focusRing}`}
            >
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/app"
              className={`btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] sm:text-sm ${focusRing}`}
            >
              Try Live Desk
            </Link>
            <a
              href="#waitlist"
              className={`btn-tactile rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)] hover:opacity-90 sm:text-sm ${focusRing}`}
            >
              Join Beta
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* HERO SECTION */}
        <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 sm:pt-18 sm:pb-24">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Copy */}
            <div className="lg:col-span-6">
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                Calm, energy-aware workspace · Built for ages 18–25
              </p>

              <h1 className="mt-3 font-serif text-4xl leading-[1.12] text-[var(--text-primary)] text-balance sm:text-5xl">
                Stop getting punished by your planner on low-energy days.
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] text-pretty sm:text-lg">
                Turn scattered classes, internships, side projects, and money stress into{" "}
                <span className="font-medium text-[var(--text-primary)]">
                  2–3 clear life tracks
                </span>{" "}
                in 60 seconds. Zero red overdue badges. Zero broken streaks.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#waitlist"
                  className={`btn-tactile inline-flex items-center gap-2 rounded-full bg-[var(--text-primary)] px-6 py-3 text-sm font-medium text-[var(--bg-canvas)] hover:opacity-90 ${focusRing}`}
                >
                  Join Founding Beta
                  <ArrowRight className="size-4" aria-hidden="true" />
                </a>
                <Link
                  href="/app"
                  className={`btn-tactile inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] ${focusRing}`}
                >
                  Open Live Workspace
                </Link>
              </div>

              <p className="mt-3.5 text-xs text-[var(--text-secondary)]">
                Free local-first desk available now. No account or credit card required.
              </p>
            </div>

            {/* Right Interactive Preview */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xs sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
                  <div>
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      Interactive Preview
                    </p>
                    <p className="mt-0.5 font-serif text-lg text-[var(--text-primary)]">
                      How&apos;s your energy today?
                    </p>
                  </div>

                  {/* Energy Switcher */}
                  <div
                    className="inline-flex rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
                    role="group"
                    aria-label="Preview Energy Mode"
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
                          aria-pressed={active}
                          onClick={() => setEnergy(item.id)}
                          className={`btn-tactile inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors duration-150 ${focusRing} ${
                            active
                              ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          <Icon className="size-3.5" aria-hidden="true" />
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Energy Output */}
                <div className="mt-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block size-2 rounded-full"
                        style={{ backgroundColor: currentMeta.badgeColor }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {currentMeta.label}
                      </span>
                    </div>
                    <span className="tabular-nums text-xs text-[var(--text-secondary)]">
                      {doneCount}/{currentAnchors.length} done
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {currentMeta.caption}
                  </p>

                  <div className="mt-4 space-y-2">
                    {currentAnchors.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        aria-pressed={a.done}
                        onClick={() => toggleDemoAnchor(a.id)}
                        className={`btn-tactile flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-left transition-colors duration-150 hover:border-[var(--text-secondary)]/40 ${focusRing}`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 ${
                              a.done
                                ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white"
                                : "border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                            }`}
                          >
                            {a.done && <Check className="size-2.5" aria-hidden="true" />}
                          </span>
                          <span
                            className={`truncate text-sm ${
                              a.done
                                ? "text-[var(--text-secondary)] line-through"
                                : "text-[var(--text-primary)]"
                            }`}
                          >
                            {a.title}
                          </span>
                        </div>
                        <span className="shrink-0 rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                          {a.track}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Stacked Stone + Non-punitive note */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2.5">
                    <p className="text-xs text-[var(--text-secondary)]">
                      {currentMeta.hiddenNote}
                    </p>
                    <div
                      className="flex items-center gap-1"
                      role="img"
                      aria-label="5 of 7 days completed in your stacked-stone rhythm"
                    >
                      {[1, 2, 3, 4, 5].map((stone) => (
                        <span
                          key={stone}
                          className="h-2.5 w-3.5 rounded-full bg-[var(--accent-sage)]/80"
                        />
                      ))}
                      <span className="h-2.5 w-3.5 rounded-full border border-dashed border-[var(--text-secondary)]/40" />
                      <span className="h-2.5 w-3.5 rounded-full border border-dashed border-[var(--text-secondary)]/40" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PROBLEM SECTION — Editorial columns with top hairlines */}
        <section className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[var(--accent-terracotta)]">
                Why planners fail you
              </p>
              <h2 className="mt-2 font-serif text-3xl text-balance sm:text-4xl">
                You don&apos;t lack discipline. Your tools were built for robots.
              </h2>
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              <div className="border-t border-[var(--border-hairline)] pt-5">
                <h3 className="text-base font-semibold">Blank-canvas fatigue</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  Notion templates take a whole Sunday to configure, and by Wednesday your
                  assignments, groceries, and job links are back in random Notes.
                </p>
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-5">
                <h3 className="text-base font-semibold">Red overdue badges</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  One sick day or exam crunch leaves 24 red overdue tasks. Instead of helping you
                  recover, your to-do app shames you until you close it forever.
                </p>
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-5">
                <h3 className="text-base font-semibold">Energy beats rigid streaks</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  Between 18 and 25, your schedule is fluid. A calm workspace should flex with your
                  energy and help you pick just 2–3 tracks that matter this season.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3-STEP PLAN */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[var(--accent-terracotta)]">
              The 60-second reset
            </p>
            <h2 className="mt-2 font-serif text-3xl text-balance sm:text-4xl">
              From mental clutter to a calm desk in three steps.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="card-interactive rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
              <span className="tabular-nums text-xs font-semibold text-[var(--accent-terracotta)]">
                01
              </span>
              <h3 className="mt-2 text-lg font-semibold">Dump the noise</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Offload every half-thought, deadline, and worry into Quick Dump (
                <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-sans text-xs text-[var(--text-primary)]">
                  Cmd+D
                </kbd>
                ). No folders or tags required upfront.
              </p>
            </div>

            <div className="card-interactive rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
              <span className="tabular-nums text-xs font-semibold text-[var(--accent-terracotta)]">
                02
              </span>
              <h3 className="mt-2 text-lg font-semibold">Pick 2–3 Life Tracks</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Choose up to 3 active tracks for this season (e.g., Fall Studio, Internship Search,
                Sleep). Park the rest guilt-free.
              </p>
            </div>

            <div className="card-interactive rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
              <span className="tabular-nums text-xs font-semibold text-[var(--accent-terracotta)]">
                03
              </span>
              <h3 className="mt-2 text-lg font-semibold">Match your energy</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Pick Low, Mid, or High energy each morning. Protect your Top 3 Anchors and build
                your 7-Day Stacked-Stone rhythm.
              </p>
            </div>
          </div>
        </section>

        {/* MODULAR LIFE PACKS */}
        <section id="packs" className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold text-[var(--accent-terracotta)]">
                  Modular Life Packs
                </p>
                <h2 className="mt-2 font-serif text-3xl text-balance sm:text-4xl">
                  Only turn on the rooms you actually need.
                </h2>
              </div>
              <Link
                href="/app"
                className={`rounded-md text-sm font-medium text-[var(--text-primary)] underline underline-offset-4 hover:opacity-80 ${focusRing}`}
              >
                Explore all Packs in the live app →
              </Link>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: BookOpen,
                  title: "Study & Deep Work",
                  desc: "Focus timer, exam countdowns, and calm assignment blocks without notification chaos.",
                },
                {
                  icon: Wallet,
                  title: "Money Reality Check",
                  desc: "Gentle weekly spend check-in (Food, Transit, Bills, Fun) so stipends & paychecks last.",
                },
                {
                  icon: HeartPulse,
                  title: "Health & Meals",
                  desc: "Low-friction meal ideas and water/movement anchors that stay visible on low-energy days.",
                },
                {
                  icon: Compass,
                  title: "Self-Care & Cycling",
                  desc: "Align heavy creative sprints vs recovery days with your natural weekly rhythm.",
                },
              ].map((pack) => {
                const Icon = pack.icon;
                return (
                  <div
                    key={pack.title}
                    className="card-interactive rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5"
                  >
                    <span className="inline-flex size-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--accent-terracotta)]">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold">{pack.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {pack.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* PRICING & BETA FOUNDING OFFER */}
        <section id="pricing" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[var(--accent-terracotta)]">
              Transparent Pricing
            </p>
            <h2 className="mt-2 font-serif text-3xl text-balance sm:text-4xl">
              Start free today. Lock in Founding Beta perks before Cloud Sync launches.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {/* Tier 1: Desk (Free) */}
            <div className="card-interactive flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
              <div>
                <p className="text-sm font-semibold">Desk (Local-First)</p>
                <p className="mt-2 flex items-baseline gap-1">
                  <span className="tabular-nums text-3xl font-semibold">$0</span>
                  <span className="text-sm text-[var(--text-secondary)]">/ forever</span>
                </p>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  Everything you need to untangle your week on one device.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm">
                  {[
                    "Full Today Bento + Energy Modes",
                    "Up to 2 Active Life Tracks",
                    "1 Active Life Pack",
                    "7-Day Stacked-Stone & Cmd+K",
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-[var(--accent-sage)]"
                        aria-hidden="true"
                      />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/app"
                className={`btn-tactile mt-7 block rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2.5 text-center text-sm font-medium hover:bg-[var(--bg-subtle)] ${focusRing}`}
              >
                Launch Free Desk
              </Link>
            </div>

            {/* Tier 2: Flow Pro (Recommended Middle Tier) */}
            <div className="card-interactive flex flex-col justify-between rounded-2xl border border-[var(--text-primary)] bg-[var(--bg-surface)] p-6 shadow-xs">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Flow Pro</p>
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-terracotta)]">
                    Student Rate: $4/mo
                  </span>
                </div>
                <p className="mt-2 flex items-baseline gap-1">
                  <span className="tabular-nums text-3xl font-semibold">$7</span>
                  <span className="text-sm text-[var(--text-secondary)]">/ month when live</span>
                </p>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  For students & early-career builders syncing laptop + mobile.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm">
                  {[
                    "Encrypted Cloud Sync (Laptop + Mobile)",
                    "Unlimited Active Tracks & Parking Lot",
                    "All 4+ Modular Life Packs",
                    "Weekly Reset History & Calm Insights",
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-[var(--accent-sage)]"
                        aria-hidden="true"
                      />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <a
                href="#waitlist"
                className={`btn-tactile mt-7 block rounded-full bg-[var(--text-primary)] py-2.5 text-center text-sm font-medium text-[var(--bg-canvas)] hover:opacity-90 ${focusRing}`}
              >
                Reserve Beta Access
              </a>
            </div>

            {/* Tier 3: Founding 500 Beta Offer */}
            <div className="card-interactive flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Founding 500 Lock</p>
                  <span className="rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                    Limited
                  </span>
                </div>
                <p className="mt-2 flex items-baseline gap-1">
                  <span className="tabular-nums text-3xl font-semibold">$0</span>
                  <span className="text-sm text-[var(--text-secondary)]">
                    to reserve · 50% off for life
                  </span>
                </p>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  First 500 waitlist members lock 50% off Pro forever + Semester Starter Packs.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm">
                  {[
                    "50% Lifetime Pro Rate Lock ($3.50/mo)",
                    "Early iOS & Android Companion Beta",
                    "Pre-loaded Semester & Job-Search Packs",
                    "30-day unconditional guarantee at launch",
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-[var(--accent-terracotta)]"
                        aria-hidden="true"
                      />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <a
                href="#waitlist"
                className={`btn-tactile mt-7 block rounded-full border border-[var(--text-primary)] bg-transparent py-2.5 text-center text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface)] ${focusRing}`}
              >
                Claim Founding Spot
              </a>
            </div>
          </div>
        </section>

        {/* WAITLIST & WILLINGNESS-TO-PAY CAPTURE */}
        <section id="waitlist" className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-16 sm:py-20">
          <div className="mx-auto max-w-2xl px-4 sm:px-6">
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6 sm:p-8">
              <p className="text-xs font-semibold text-[var(--accent-terracotta)]">
                Founding Beta Waitlist
              </p>
              <h2 className="mt-2 font-serif text-2xl text-balance sm:text-3xl">
                Get early access to Cloud Sync & Mobile Companion.
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                No spam, no credit card. Help shape the roadmap and lock in your Founding Member
                discount.
              </p>

              {result ? (
                <div className="mt-6 rounded-2xl border border-[var(--accent-sage)]/40 bg-[var(--bg-surface)] p-5">
                  <div className="flex items-center gap-2.5 text-sm font-semibold text-[var(--text-primary)]">
                    <CheckCircle2
                      className="size-5 shrink-0 text-[var(--accent-sage)]"
                      aria-hidden="true"
                    />
                    {result.message}
                  </div>
                  <p className="mt-2 text-sm text-[var(--text-secondary)]">
                    Share your invite link with a classmate or friend to move up the Founding 500
                    queue:
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <code className="flex-1 truncate rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs">
                      {typeof window !== "undefined"
                        ? `${window.location.origin}/?ref=${result.referralCode}`
                        : `/?ref=${result.referralCode}`}
                    </code>
                    <button
                      type="button"
                      onClick={copyReferralLink}
                      className={`btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-[var(--text-primary)] px-3.5 py-2 text-xs font-medium text-[var(--bg-canvas)] ${focusRing}`}
                    >
                      <Copy className="size-3.5" aria-hidden="true" />
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <div className="mt-4">
                    <Link
                      href="/app"
                      className={`inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-[var(--accent-terracotta)] hover:underline ${focusRing}`}
                    >
                      Try the live workspace right now <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleWaitlistSubmit} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="waitlist-email"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Email address (.edu or personal)
                    </label>
                    <input
                      id="waitlist-email"
                      type="email"
                      required
                      aria-invalid={Boolean(errorMsg)}
                      aria-describedby={errorMsg ? "waitlist-error" : undefined}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@university.edu"
                      className="mt-1.5 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="waitlist-segment"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        What are you untangling?
                      </label>
                      <div className="relative mt-1.5">
                        <select
                          id="waitlist-segment"
                          value={segment}
                          onChange={(e) => setSegment(e.target.value)}
                          className="w-full appearance-none rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2.5 pr-9 pl-3 text-sm outline-none focus:border-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
                        >
                          <option value="college-early-career">Classes & Internships (18–25)</option>
                          <option value="career-pivot">Career & Side Projects (24–30)</option>
                          <option value="adhd-overwhelm">Daily Overwhelm & Focus</option>
                          <option value="student-teen">High School / Student (Under 18)</option>
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-[var(--text-secondary)]"
                          aria-hidden="true"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="waitlist-wtp"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        Fair monthly price for Cloud Sync + Mobile?
                      </label>
                      <div className="relative mt-1.5">
                        <select
                          id="waitlist-wtp"
                          value={wtpTier}
                          onChange={(e) => setWtpTier(e.target.value)}
                          className="w-full appearance-none rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2.5 pr-9 pl-3 text-sm outline-none focus:border-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
                        >
                          <option value="4-mo">$4 / mo (Student rate)</option>
                          <option value="7-mo">$7 / mo (Standard Pro)</option>
                          <option value="39-founding">$39 one-time (Founding lock)</option>
                          <option value="free">$0 (Free local-first only)</option>
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-[var(--text-secondary)]"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </div>

                  {errorMsg && (
                    <p
                      id="waitlist-error"
                      role="alert"
                      className="text-xs font-medium text-[var(--accent-terracotta)]"
                    >
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    aria-busy={submitting}
                    className={`btn-tactile w-full rounded-full bg-[var(--text-primary)] py-3 text-sm font-medium text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-60 ${focusRing}`}
                  >
                    {submitting ? "Reserving your spot..." : "Reserve My Founding Beta Spot"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* OBJECTION-HANDLING FAQ */}
        <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="font-serif text-3xl text-balance sm:text-center">
            Questions before you try it
          </h2>
          <div className="mt-8 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              const panelId = `faq-panel-${idx}`;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className={`flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-semibold ${focusRing}`}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`size-4 shrink-0 text-[var(--text-secondary)] transition-transform duration-150 ease-out ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div
                      id={panelId}
                      className="pb-4 text-sm leading-relaxed text-[var(--text-secondary)]"
                    >
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-hairline)] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-[var(--text-secondary)] sm:flex-row sm:px-6">
          <p>Untangle OS · Calm, energy-aware daily workspace.</p>
          <div className="flex items-center gap-5">
            <Link
              href="/app"
              className={`rounded-md hover:text-[var(--text-primary)] ${focusRing}`}
            >
              Live Workspace
            </Link>
            <a
              href="#pricing"
              className={`rounded-md hover:text-[var(--text-primary)] ${focusRing}`}
            >
              Pricing
            </a>
            <a
              href="#waitlist"
              className={`rounded-md hover:text-[var(--text-primary)] ${focusRing}`}
            >
              Founding Beta
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
