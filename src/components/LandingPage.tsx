"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Download,
  Droplets,
  Eye,
  Flower2,
  Home,
  Inbox,
  LayoutGrid,
  Palette,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Route,
  ShieldCheck,
  Star,
  Telescope,
  Users,
} from "lucide-react";
import { LandingNavbar } from "@/components/LandingNavbar";
import {
  CurrencyCode,
  DEFAULT_CURRENCY,
  detectLocalCurrency,
  formatMoney,
} from "@/lib/currency";
import { UntangleLogo } from "@/components/UntangleLogo";
import { HeroYarnStage } from "@/components/HeroYarnStage";
import {
  DeskAtmosphereIllustration,
  QuietSpaceIllustration,
  WeeklyResetIllustration,
} from "@/components/Illustrations";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface DemoTask {
  id: string;
  title: string;
  done: boolean;
}

const INITIAL_DEMO_TASKS: DemoTask[] = [
  { id: "p1", title: "Finish landing page draft", done: true },
  { id: "p2", title: "Review project roadmap steps", done: false },
  { id: "p3", title: "Log weekly groceries & transit", done: false },
];

const WORKSPACE_SCREENS = [
  {
    id: "today",
    title: "Today",
    icon: Home,
    accent: "bg-[var(--accent-lime)] text-[var(--on-accent)]",
    description:
      "Starred priorities (P1–P3+), drag-and-drop schedule, continuous 0–100% energy check-in, reminders, and a calm End your day finish line.",
  },
  {
    id: "ritual",
    title: "Ritual",
    icon: Flower2,
    accent: "bg-[var(--accent-sage)]/15 text-[var(--accent-sage)]",
    description:
      "Weekly habit grid with gentle trends and a unified Weekly Reflections history so you notice how weeks actually felt.",
  },
  {
    id: "path",
    title: "Project paths",
    icon: Route,
    accent: "bg-[var(--accent-terracotta)]/15 text-[var(--accent-terracotta)]",
    description:
      "Work on 2–4 active projects at a time with steps, progress bars, a direct Later list, and a 5-minute weekly review.",
  },
  {
    id: "vision",
    title: "Vision board",
    icon: Telescope,
    accent: "bg-[var(--accent-lilac)]/40 text-[var(--on-accent)]",
    description:
      "A free-form yearly moodboard canvas for draggable notes, pictures, goals, quotes, zoom controls, and your word of the year.",
  },
  {
    id: "dump",
    title: "Dump",
    icon: Inbox,
    accent: "bg-[var(--accent-sky)]/35 text-[var(--on-accent)]",
    description:
      "Capture stray thoughts anytime with ⌘D, organize into Inbox, Pinned, or Archive, and sort them cleanly later.",
  },
  {
    id: "calendar",
    title: "Calendar",
    icon: CalendarDays,
    accent: "bg-[var(--accent-slate)]/15 text-[var(--accent-slate)]",
    description:
      "Day, Week, and Month views with Google or work .ics import/export, track-color filters, date picker, and Selected Day agenda.",
  },
  {
    id: "packs",
    title: "Life Packs",
    icon: LayoutGrid,
    accent: "bg-[var(--accent-ochre)]/20 text-[var(--accent-ochre-ink)]",
    description:
      "Modular tools you turn on only when needed: Study Pomodoro, Money Reality Check, Health & Cycle/PMOS tracker, and Custom Packs.",
  },
  {
    id: "buddies",
    title: "Buddies (Live)",
    icon: Users,
    accent: "bg-[var(--text-primary)] text-[var(--bg-canvas)]",
    description:
      "Add friends by email or UNT-XXXXXX code, see live watching presence, browse shared screens via top tabs, and send emoji cheers.",
  },
];

const FAQS = [
  {
    q: "Do I have to spend hours setting it up like Notion?",
    a: "No. Open Untangle and your Today desk works immediately. Write a task in one bar, star your top priorities, and turn on extra tabs only when you need them.",
  },
  {
    q: "What happens if I miss a day or need a break?",
    a: "Nothing turns red and no streak resets to zero. You can use a grace day to protect a missed day in Active days this week and pick back up calmly.",
  },
  {
    q: "How does the live Buddies feature protect my privacy?",
    a: "You choose exactly which screens your buddies can see (Today & Tasks, Paths, Dump Notes, Moodboard) via granular Sharing toggles enforced on the server.",
  },
  {
    q: "Can I use it right now without creating an account?",
    a: "Yes. Click Start Free to explore the local-first workspace right away in your browser. Create an account anytime to sync across devices and connect with buddies.",
  },
  {
    q: "Do I own my data?",
    a: "Yes. Everything is local-first in your browser, optionally synced via Supabase when signed in, and exportable anytime in one click as a dated .json backup.",
  },
];

const MONEY_DEMO_PRESETS: Record<CurrencyCode, { initial: number; spend: number }> = {
  USD: { initial: 120, spend: 12 },
  INR: { initial: 5000, spend: 250 },
  EUR: { initial: 110, spend: 10 },
  GBP: { initial: 95, spend: 8 },
  CAD: { initial: 160, spend: 15 },
  AUD: { initial: 180, spend: 16 },
  JPY: { initial: 18000, spend: 1200 },
  SGD: { initial: 150, spend: 12 },
  AED: { initial: 420, spend: 35 },
  PHP: { initial: 6500, spend: 350 },
  BRL: { initial: 600, spend: 45 },
  KRW: { initial: 160000, spend: 10000 },
  MXN: { initial: 2200, spend: 180 },
  ZAR: { initial: 2100, spend: 160 },
  NZD: { initial: 190, spend: 18 },
  SEK: { initial: 1200, spend: 100 },
  CHF: { initial: 110, spend: 10 },
  CNY: { initial: 850, spend: 60 },
  NGN: { initial: 180000, spend: 8000 },
};

const PALETTE_SWATCHES = [
  { name: "Volt", colors: ["#D4F34A", "#C4BBFA", "#94D7EC", "#141414"] },
  { name: "Butter", colors: ["#F7E37A", "#F2C6DE", "#A7D8C9", "#1F1D18"] },
  { name: "Glacier", colors: ["#A6DDF5", "#C7C9F8", "#9AE0CE", "#14181C"] },
  { name: "Matcha", colors: ["#B9DC95", "#DFD3B9", "#A8C9C3", "#1A2218"] },
  { name: "Apricot", colors: ["#F8BE97", "#E6C2DC", "#B6D8BE", "#221916"] },
];

export function LandingPage() {
  const pageRef = useRef<HTMLDivElement>(null);

  // Interactive miniature desk state
  const [demoTasks, setDemoTasks] = useState<DemoTask[]>(INITIAL_DEMO_TASKS);
  const [demoInput, setDemoInput] = useState("");
  const [demoEnergy, setDemoEnergy] = useState(72);

  // Interactive Life Pack micro-widgets
  const [pomoRunning, setPomoRunning] = useState(false);
  const [pomoSeconds, setPomoSeconds] = useState(25 * 60);
  const [demoCurrency, setDemoCurrency] = useState<CurrencyCode>(DEFAULT_CURRENCY);
  const [safeToSpend, setSafeToSpend] = useState(MONEY_DEMO_PRESETS[DEFAULT_CURRENCY].initial);
  const [waterGlasses, setWaterGlasses] = useState(4);

  // Interactive Buddy preview state
  const [buddyCheer, setBuddyCheer] = useState<string | null>(null);
  const [openFaqs, setOpenFaqs] = useState<number[]>([0]);

  useEffect(() => {
    const id = setTimeout(() => {
      const detected = detectLocalCurrency();
      if (detected !== DEFAULT_CURRENCY && MONEY_DEMO_PRESETS[detected]) {
        setDemoCurrency(detected);
        setSafeToSpend(MONEY_DEMO_PRESETS[detected].initial);
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!pomoRunning) return;
    const id = setInterval(() => {
      setPomoSeconds((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [pomoRunning]);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      gsap.from(".hero-stagger", {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });

      gsap.utils.toArray<HTMLElement>(".scroll-reveal-group").forEach((group) => {
        const items = group.querySelectorAll(".scroll-reveal-item");
        if (!items.length) return;
        gsap.from(items, {
          y: 20,
          opacity: 0,
          duration: 0.55,
          stagger: 0.06,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: group,
            start: "top 85%",
            once: true,
          },
        });
      });
    },
    { scope: pageRef }
  );

  const moneyPreset = MONEY_DEMO_PRESETS[demoCurrency];
  const doneCount = demoTasks.filter((t) => t.done).length;
  const pomoMin = String(Math.floor(pomoSeconds / 60)).padStart(2, "0");
  const pomoSec = String(pomoSeconds % 60).padStart(2, "0");

  const handleToggleDemoTask = (id: string) => {
    setDemoTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const handleAddDemoTask = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = demoInput.trim();
    if (!clean) return;
    setDemoTasks((prev) => [...prev.slice(-3), { id: `dt-${Date.now()}`, title: clean, done: false }]);
    setDemoInput("");
  };

  const toggleFaq = (idx: number) => {
    setOpenFaqs((prev) => (prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]));
  };

  return (
    <div ref={pageRef} className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <LandingNavbar isHome />

      <main>
        {/* 1. HERO */}
        <section className="relative mx-auto flex min-h-[calc(100dvh-76px)] max-w-6xl flex-col justify-center px-4 pt-8 pb-12 sm:px-6 sm:pb-16">
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="hero-stagger font-display text-5xl leading-[1.06] font-medium tracking-[-0.025em] text-balance sm:text-6xl lg:text-[4.25rem]">
              Too much{" "}
              <span className="text-[var(--text-primary)]/40">
                on your mind?
              </span>
            </h1>

            <p className="hero-stagger mx-auto mt-4 max-w-xl text-base text-[var(--text-secondary)] text-pretty sm:text-lg">
              Sort your tasks and track your life in one place.
            </p>

            <div className="hero-stagger mt-7 flex flex-wrap items-center justify-center gap-3">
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

          <HeroYarnStage />
        </section>

        {/* 2. INTERACTIVE MINIATURE WORKSPACE (Matches the Real Current Bento App) */}
        <section id="workspace-preview" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 sm:pb-24">
          <div className="hero-stagger rounded-[28px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 sm:p-4">
            <div className="flex gap-3 sm:gap-4">
              {/* Sleek Black Rail */}
              <div className="hidden w-14 shrink-0 flex-col items-center justify-between rounded-[24px] bg-[var(--rail-bg)] py-4 md:flex">
                <div className="flex flex-col items-center">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-[var(--accent-lime)] text-[var(--on-accent)]">
                    <UntangleLogo size="sm" showWordmark={false} />
                  </span>
                  <div className="mt-6 flex flex-col items-center gap-3">
                    <span className="flex size-8 items-center justify-center rounded-full bg-[var(--accent-lime)] text-[var(--on-accent)]">
                      <Home className="size-4" />
                    </span>
                    <span className="flex size-8 items-center justify-center rounded-full bg-white/[0.08] text-[var(--rail-muted)]">
                      <Flower2 className="size-4" />
                    </span>
                    <span className="flex size-8 items-center justify-center rounded-full bg-white/[0.08] text-[var(--rail-muted)]">
                      <Route className="size-4" />
                    </span>
                    <span className="flex size-8 items-center justify-center rounded-full bg-white/[0.08] text-[var(--rail-muted)]">
                      <Telescope className="size-4" />
                    </span>
                    <span className="flex size-8 items-center justify-center rounded-full bg-white/[0.08] text-[var(--rail-muted)]">
                      <Inbox className="size-4" />
                    </span>
                    <span className="flex size-8 items-center justify-center rounded-full bg-white/[0.08] text-[var(--rail-muted)]">
                      <CalendarDays className="size-4" />
                    </span>
                    <span className="flex size-8 items-center justify-center rounded-full bg-white/[0.08] text-[var(--rail-muted)]">
                      <Users className="size-4" />
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-3 border-t border-white/[0.08] pt-3">
                  <span className="size-8 rounded-full bg-[var(--accent-terracotta)]/85" />
                </div>
              </div>

              {/* Live Bento Grid */}
              <div className="min-w-0 flex-1 grid grid-cols-1 gap-3.5 lg:grid-cols-12">
                {/* Left 8 cols: Today Hero + Interactive Priorities */}
                <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 lg:col-span-8 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h2 className="font-display text-2xl font-medium tracking-tight">
                          Today&apos;s Desk
                        </h2>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          Click any priority to check it off. {doneCount}/{demoTasks.length} done.
                        </p>
                      </div>
                      <DeskAtmosphereIllustration className="hidden h-12 w-16 shrink-0 sm:block" />
                    </div>

                    <div className="mt-4 divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)]">
                      {demoTasks.map((task, idx) => (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => handleToggleDemoTask(task.id)}
                          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-[var(--bg-subtle)]/60"
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${
                                task.done
                                  ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-[var(--on-sage)]"
                                  : "border-[var(--border-strong)]"
                              }`}
                            >
                              {task.done && <Check className="size-2.5" />}
                            </span>
                            <span
                              className={`inline-flex shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                                idx === 0
                                  ? "bg-[var(--accent-terracotta)] text-white"
                                  : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                              }`}
                            >
                              P{idx + 1}
                            </span>
                            <span
                              className={`truncate ${
                                task.done ? "line-through text-[var(--text-secondary)]" : "font-medium"
                              }`}
                            >
                              {task.title}
                            </span>
                          </span>
                          <Star className="size-3.5 shrink-0 fill-[var(--accent-terracotta)] text-[var(--accent-terracotta)]" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <form
                    onSubmit={handleAddDemoTask}
                    className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/50 p-1.5 pl-3.5"
                  >
                    <input
                      type="text"
                      value={demoInput}
                      onChange={(e) => setDemoInput(e.target.value)}
                      placeholder="Try adding a priority..."
                      className="min-w-0 flex-1 bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="btn-tactile inline-flex h-8 items-center gap-1 rounded-full bg-[var(--text-primary)] px-3.5 text-xs font-medium text-[var(--bg-canvas)]"
                    >
                      <Plus className="size-3.5" />
                      <span>Add</span>
                    </button>
                  </form>
                </div>

                {/* Right 4 cols: Dark Stat Card + Lime Energy Slider + Lilac Active Days */}
                <div className="grid grid-cols-1 gap-3.5 lg:col-span-4">
                  {/* Dark Panel */}
                  <div className="rounded-3xl bg-[var(--rail-bg)] p-5 text-[var(--rail-ink)]">
                    <div className="flex items-center justify-between text-xs text-[var(--rail-muted)]">
                      <span>Task counts</span>
                      <span className="tabular-nums">
                        {doneCount}/{demoTasks.length}
                      </span>
                    </div>
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[var(--accent-lime)] transition-all duration-300"
                        style={{
                          width: `${Math.round((doneCount / Math.max(1, demoTasks.length)) * 100)}%`,
                        }}
                      />
                    </div>
                    <p className="mt-2.5 text-xs text-[var(--rail-muted)]">
                      One calm view. Zero clutter.
                    </p>
                  </div>

                  {/* Lime Energy Slider */}
                  <div className="rounded-3xl bg-[var(--accent-lime)] p-5 text-[var(--on-accent)]">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">Your energy level</span>
                      <span className="rounded-full bg-[var(--on-accent)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-lime)] tabular-nums">
                        {demoEnergy}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={demoEnergy}
                      onChange={(e) => setDemoEnergy(Number(e.target.value))}
                      aria-label="Preview energy level"
                      className="mt-3 w-full accent-[#141414]"
                    />
                    <p className="mt-1 text-[11px] opacity-75">
                      Personal check-in — never hides your starred priorities.
                    </p>
                  </div>

                  {/* Lilac Active Days */}
                  <div className="rounded-3xl bg-[var(--accent-lilac)] p-5 text-[var(--on-accent)]">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">Active days</span>
                      <span className="text-sm font-semibold tabular-nums">5/7</span>
                    </div>
                    <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold">
                      {[
                        { d: "M", n: 3 },
                        { d: "T", n: 5 },
                        { d: "W", n: 2 },
                        { d: "T", n: 0 },
                        { d: "F", n: 4 },
                        { d: "S", n: doneCount },
                        { d: "S", n: 0 },
                      ].map((item, i) => (
                        <div key={i} className="space-y-1">
                          <span
                            className={`flex h-7 items-center justify-center rounded-lg tabular-nums ${
                              item.n > 0
                                ? "bg-[#141414] text-[#F4F4F1]"
                                : "bg-black/10 text-[#141414]/60"
                            }`}
                          >
                            {item.n}
                          </span>
                          <span>{item.d}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bottom row: Additional homescreen bento cards */}
                <div className="rounded-3xl bg-[#0F2420] p-5 text-[#F4F4F1] lg:col-span-5">
                  <div className="flex items-center justify-between text-xs text-white/65">
                    <span className="font-semibold text-white">Schedule for this day</span>
                    <span className="tabular-nums">1/3 done</span>
                  </div>
                  <div className="mt-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between rounded-xl bg-white/[0.08] px-3 py-2">
                      <span className="flex items-center gap-2">
                        <span className="size-1.5 rounded-full bg-[var(--accent-lime)]" />
                        <span>Morning · Deep work</span>
                      </span>
                      <span className="tabular-nums text-white/60">9:00 am</span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-white/[0.05] px-3 py-2">
                      <span className="flex items-center gap-2">
                        <span className="size-1.5 rounded-full bg-[var(--accent-sky)]" />
                        <span>Afternoon · Design review</span>
                      </span>
                      <span className="tabular-nums text-white/60">2:00 pm</span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-white/[0.05] px-3 py-2">
                      <span className="flex items-center gap-2">
                        <span className="size-1.5 rounded-full bg-[var(--accent-lilac)]" />
                        <span>Evening · Short walk</span>
                      </span>
                      <span className="tabular-nums text-white/60">6:30 pm</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Reminders</span>
                    <span className="text-[11px] text-[var(--text-secondary)]">Pinned</span>
                  </div>
                  <ul className="mt-3 space-y-2 text-xs">
                    <li className="flex items-center gap-2 rounded-xl bg-[var(--bg-canvas)] px-3 py-2">
                      <span className="size-1.5 shrink-0 rounded-full bg-[var(--accent-terracotta)]" />
                      <span className="truncate">Submit case study notes</span>
                    </li>
                    <li className="flex items-center gap-2 rounded-xl bg-[var(--bg-canvas)] px-3 py-2">
                      <span className="size-1.5 shrink-0 rounded-full bg-[var(--accent-sky)]" />
                      <span className="truncate">Drink 2L water</span>
                    </li>
                    <li className="flex items-center gap-2 rounded-xl bg-[var(--bg-canvas)] px-3 py-2">
                      <span className="size-1.5 shrink-0 rounded-full bg-[var(--accent-sage)]" />
                      <span className="truncate">Call home at 8 pm</span>
                    </li>
                  </ul>
                </div>

                <div className="flex flex-col justify-between rounded-3xl bg-[var(--rail-bg)] p-5 text-[var(--rail-ink)] lg:col-span-3">
                  <div className="flex items-center justify-between text-xs text-[var(--rail-muted)]">
                    <span>Study widget</span>
                    <span className="rounded-full bg-[var(--accent-sky)]/20 px-2 py-0.5 text-[10px] font-medium text-[var(--accent-sky)]">
                      Timer
                    </span>
                  </div>
                  <div className="my-2 text-center">
                    <div className="text-3xl font-semibold tracking-tight tabular-nums">
                      {pomoMin}:{pomoSec}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--rail-muted)]">
                      Next due in 2d
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPomoRunning((r) => !r)}
                    className="btn-tactile inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--accent-lime)] text-xs font-medium text-[var(--on-accent)]"
                  >
                    {pomoRunning ? (
                      <>
                        <Pause className="size-3.5 fill-current" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="size-3.5 fill-current" />
                        <span>Start focus</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. ALL 8 MODULAR SCREENS */}
        <section id="screens" className="scroll-reveal-group border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="scroll-reveal-item max-w-2xl">
              <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
                Eight calm screens.{" "}
                <span className="text-[var(--text-primary)]/40">Turn on only what you use.</span>
              </h2>
              <p className="mt-2.5 text-sm text-[var(--text-secondary)]">
                Every tab can be toggled On or Off from your account menu under{" "}
                <strong className="font-medium text-[var(--text-primary)]">Turn on more tabs</strong>.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {WORKSPACE_SCREENS.map((screen) => {
                const Icon = screen.icon;
                return (
                  <div
                    key={screen.id}
                    className="scroll-reveal-item card-interactive rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/55 p-5 space-y-3"
                  >
                    <span
                      className={`inline-flex size-9 items-center justify-center rounded-xl ${screen.accent}`}
                    >
                      <Icon className="size-4" />
                    </span>
                    <h3 className="text-sm font-semibold">{screen.title}</h3>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {screen.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. LIVE BUDDIES SPOTLIGHT */}
        <section id="buddies" className="scroll-reveal-group mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="scroll-reveal-item space-y-4 lg:col-span-5">
              <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
                Quiet accountability{" "}
                <span className="text-[var(--text-primary)]/40">with real buddies.</span>
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Invite a friend with their email or <span className="font-mono">UNT-XXXXXX</span>{" "}
                code. See each other&apos;s shared screens live, know when a buddy is watching your
                dashboard right now, and send quick cheers without turning life into a noisy feed.
              </p>
              <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                <li className="flex items-center gap-2">
                  <Check className="size-3.5 text-[var(--accent-sage)]" />
                  <span>Top tabs for Today, Paths, Dump, Moodboard &amp; Cheers</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="size-3.5 text-[var(--accent-sage)]" />
                  <span>Per-screen Sharing toggles enforced on the server</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="size-3.5 text-[var(--accent-sage)]" />
                  <span>Previous-days activity history &amp; emoji reactions</span>
                </li>
              </ul>
            </div>

            <div className="scroll-reveal-item lg:col-span-7">
              <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--accent-sage)]/35 bg-[var(--accent-sage)]/12 px-4 py-2.5 text-xs">
                  <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                    <Eye className="size-4 text-[var(--accent-sage)]" />
                    A buddy is watching your dashboard right now
                  </span>
                  <span className="rounded-full bg-[var(--text-primary)] px-2.5 py-1 text-[11px] font-medium text-[var(--bg-canvas)]">
                    Wave back 👋
                  </span>
                </div>

                <div className="inline-flex flex-wrap gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1 text-xs">
                  {["Today", "Paths", "Dump", "Moodboard", "Cheers"].map((t, i) => (
                    <span
                      key={t}
                      className={`rounded-full px-3 py-1 font-medium ${
                        i === 0
                          ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {t}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 p-4">
                  <div className="flex flex-wrap gap-1.5">
                    {["👏", "🔥", "💪", "🌿", "✨", "🎉"].map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          setBuddyCheer(emoji);
                          setTimeout(() => setBuddyCheer(null), 1600);
                        }}
                        className="btn-tactile flex size-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-base hover:bg-[var(--bg-subtle)]"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-medium text-[var(--accent-sage)]">
                    {buddyCheer ? `Sent ${buddyCheer} to buddy!` : "Tap to test a cheer"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. WHY UNTANGLE + PSYCHOLOGY PRINCIPLES */}
        <section id="contrast" className="scroll-reveal-group border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "Clear priorities",
                  title: "Star means priority",
                  body: "Only the tasks you star count as priorities. Drag to reorder them; your energy slider stays a separate personal check-in.",
                },
                {
                  label: "Recovery built in",
                  title: "Grace days, not guilt",
                  body: "Active days never reset to zero. Use a weekly grace day when life gets busy and return without starting over.",
                },
                {
                  label: "Deliberate stop",
                  title: "Finish your day",
                  body: "When your priorities are checked off, Untangle tells you it's enough and leads straight to End your day.",
                },
                {
                  label: "Ownership",
                  title: "Export anytime",
                  body: "Local-first in your browser, optional cloud sync via Supabase, and a 1-click JSON export in your account menu.",
                  icon: Download,
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="scroll-reveal-item rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/50 p-5 space-y-2"
                >
                  <span className="text-[11px] font-semibold text-[var(--accent-terracotta)]">
                    {card.label}
                  </span>
                  <h3 className="text-base font-semibold">{card.title}</h3>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{card.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. INTERACTIVE LIFE PACKS */}
        <section id="packs" className="scroll-reveal-group mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="scroll-reveal-item">
              <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
                Life Packs{" "}
                <span className="text-[var(--text-primary)]/40">when you need them.</span>
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Add extra modules without bloating your daily desk. Try the live previews below.
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Study Pomodoro */}
            <div className="scroll-reveal-item rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold">Study &amp; Deep Work</h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">Built-in calm Pomodoro timer.</p>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-canvas)] p-3">
                <span className="font-mono text-xl font-semibold tabular-nums">
                  {pomoMin}:{pomoSec}
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPomoRunning((r) => !r)}
                    aria-label={pomoRunning ? "Pause timer" : "Start timer"}
                    className="btn-tactile flex size-8 items-center justify-center rounded-full bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                  >
                    {pomoRunning ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPomoRunning(false);
                      setPomoSeconds(25 * 60);
                    }}
                    aria-label="Reset timer"
                    className="btn-tactile flex size-8 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                  >
                    <RotateCcw className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Money Reality Check */}
            <div className="scroll-reveal-item rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold">Money Reality Check</h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Weekly or monthly cap in your local currency.
                </p>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-canvas)] p-3">
                <span className="text-base font-semibold tabular-nums">
                  {formatMoney(safeToSpend, demoCurrency, { wholeNumbers: true })}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSafeToSpend((s) =>
                      s <= moneyPreset.spend ? moneyPreset.initial : s - moneyPreset.spend
                    )
                  }
                  className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-subtle)]"
                >
                  −{formatMoney(moneyPreset.spend, demoCurrency, { wholeNumbers: true })}
                </button>
              </div>
            </div>

            {/* Health & Rituals */}
            <div className="scroll-reveal-item rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold">Health &amp; Rituals</h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Hydration, gentle habits, and optional PMOS check-ins.
                </p>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-canvas)] p-3">
                <span className="flex items-center gap-1.5 text-sm font-semibold tabular-nums">
                  <Droplets className="size-4 text-[var(--accent-slate)]" />
                  {waterGlasses}/8
                </span>
                <button
                  type="button"
                  onClick={() => setWaterGlasses((g) => (g >= 8 ? 1 : g + 1))}
                  className="btn-tactile rounded-full bg-[var(--accent-sage)]/15 px-3 py-1 text-xs font-medium text-[var(--accent-sage)]"
                >
                  +1 glass
                </button>
              </div>
            </div>

            {/* Weekly Review & Custom Packs */}
            <div className="scroll-reveal-item rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">Weekly Review &amp; Custom</h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    5-minute Sunday reset + shareable custom packs.
                  </p>
                </div>
                <WeeklyResetIllustration className="h-8 w-12 shrink-0" />
              </div>
              <Link
                href="/app?guest=1"
                className="btn-tactile inline-flex items-center justify-between rounded-2xl bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
              >
                <span>Open in workspace</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* 7. PERSONALIZE STUDIO */}
        <section className="scroll-reveal-group border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-6">
              <div className="scroll-reveal-item max-w-xl space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                  <Palette className="size-4 text-[var(--accent-terracotta)]" />
                  <span>Personalize Studio</span>
                </div>
                <h2 className="font-display text-3xl font-medium tracking-tight">
                  Make the desk{" "}
                  <span className="text-[var(--text-primary)]/40">feel like yours.</span>
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  Switch between 5 contrast-safe palettes, heading fonts, corner roundness,
                  mascot buddies, subtle backdrops, and sounds &amp; haptics.
                </p>
              </div>
              <div className="scroll-reveal-item flex flex-wrap gap-2.5">
                {PALETTE_SWATCHES.map((p) => (
                  <div
                    key={p.name}
                    className="flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium"
                  >
                    <span className="flex -space-x-1">
                      {p.colors.map((hex) => (
                        <span
                          key={hex}
                          className="size-3.5 rounded-full ring-1 ring-white/80"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                    <span>{p.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 8. PRICING & PILOT */}
        <section id="pricing" className="scroll-reveal-group border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
              <div className="scroll-reveal-item lg:col-span-6">
                <h2 className="font-display text-3xl leading-[1.12] font-medium tracking-tight sm:text-4xl">
                  Free during the pilot.
                  <br />
                  <span className="text-[var(--text-primary)]/40">
                    Help shape what comes next.
                  </span>
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                  Everything in the browser workspace is free while we polish the core loop with early users.
                </p>

                <div className="mt-7">
                  <div className="text-xs font-semibold text-[var(--text-secondary)]">
                    Coming next
                  </div>
                  <ul className="mt-3 space-y-2.5 text-sm text-[var(--text-secondary)]">
                    {[
                      "Home screen widgets for desktop & mobile.",
                      "More modular Life Packs for study, fitness, and routines.",
                      "Offline-first mobile companion app with instant sync.",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[var(--accent-terracotta)]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="scroll-reveal-item lg:col-span-6">
                <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-display text-xl leading-snug font-medium tracking-tight sm:text-2xl">
                      Ready in your browser right now.
                    </h3>
                    <QuietSpaceIllustration className="h-10 w-14 shrink-0" />
                  </div>

                  <ul className="mt-6 space-y-3 text-sm text-[var(--text-primary)]">
                    {[
                      "All 8 screens: Today, Ritual, Path, Vision, Dump, Calendar, Packs & Buddies.",
                      "Live cloud sync & privacy-safe buddy sharing via Supabase.",
                      "Local-first guest mode plus 1-click JSON export anytime.",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[var(--accent-sage)]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-7 flex flex-wrap gap-2.5">
                    <Link
                      href="/app?guest=1"
                      className="btn-tactile flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--text-primary)] py-3 text-sm font-medium text-[var(--bg-canvas)] hover:opacity-90"
                    >
                      <span>Start untangling</span>
                      <ArrowRight className="size-4" />
                    </Link>
                    <Link
                      href="/signup"
                      className="btn-tactile inline-flex items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-5 py-3 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      Create account
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 9. FAQ */}
        <section id="faq" className="scroll-reveal-group mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="scroll-reveal-item font-display text-3xl font-medium tracking-tight">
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

      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-[var(--text-secondary)] sm:flex-row sm:px-6">
          <UntangleLogo size="sm" wordmark="Untangle" />
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <Link href="/app" className="hover:text-[var(--text-primary)]">
              Workspace
            </Link>
            <a href="#screens" className="hover:text-[var(--text-primary)]">
              Screens
            </a>
            <a href="#buddies" className="hover:text-[var(--text-primary)]">
              Buddies
            </a>
            <a href="#packs" className="hover:text-[var(--text-primary)]">
              Life Packs
            </a>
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
