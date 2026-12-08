"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { flushSync } from "react-dom";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  AuthUser,
  CustomPack,
  CustomPackBlock,
  UntangleState,
  EnergyMode,
  NavTab,
  PackId,
  TimeBlock,
  TrackColor,
  Task,
  Track,
  DumpNote,
} from "@/types/untangle";

const STORAGE_KEY = "untangle_os_state_v1";
const USERS_STORAGE_KEY = "untangle_os_users_v1";
const SESSION_STORAGE_KEY = "untangle_os_session_v1";
const RITUAL_WEEK_KEY = "untangle_os_ritual_week_v1";

function getCurrentWeekKey(date = new Date()): string {
  const d = new Date(date);
  const day = d.getDay(); // 0 (Sun) - 6 (Sat)
  const diffToMonday = (day + 6) % 7;
  d.setDate(d.getDate() - diffToMonday);
  return d.toISOString().slice(0, 10);
}

interface StoredUserRecord extends AuthUser {
  password: string;
}

const DEFAULT_STATE: UntangleState = {
  settings: {
    name: "Kanha",
    theme: "light",
    energyMode: "mid",
    activePacks: ["study", "money"],
    unlockedCalendar: true,
    unlockedPacks: true,
    showTimestamps: false,
    hasCompletedOnboarding: false,
    selectedDayIndex: 0, // Monday
  },
  tracks: [
    {
      id: "tr-1",
      title: "Design Portfolio & Job Search",
      status: "active",
      milestone: "Publish 2 case studies",
      progress: 65,
      color: "terracotta",
      steps: [
        { id: "s-1", title: "Tighten hero copy on Untangle case study", done: true },
        { id: "s-2", title: "Export 3 clean mobile mockups", done: false },
        { id: "s-3", title: "Send 2 warm intro notes", done: false },
      ],
    },
    {
      id: "tr-2",
      title: "Fall Semester Studio",
      status: "active",
      milestone: "Midterm critique ready",
      progress: 45,
      color: "slate",
      steps: [
        { id: "s-4", title: "Read Chapter 4 typography notes", done: true },
        { id: "s-5", title: "Draft 6-slide critique deck", done: false },
      ],
    },
    {
      id: "tr-3",
      title: "Steady Movement & Sleep",
      status: "active",
      milestone: "4 active days this week",
      progress: 70,
      color: "sage",
      steps: [
        { id: "s-6", title: "25-minute evening walk without phone", done: false },
        { id: "s-7", title: "Screens dim at 10:30 pm", done: false },
      ],
    },
    {
      id: "tr-4",
      title: "Learn Analog Film Photography",
      status: "parked",
      milestone: "Develop first roll",
      progress: 10,
      color: "ochre",
      steps: [{ id: "s-8", title: "Find local darkroom pass", done: false }],
    },
    {
      id: "tr-5",
      title: "Build a Weekend Sourdough Starter",
      status: "parked",
      milestone: "First loaf",
      progress: 0,
      color: "sage",
      steps: [],
    },
  ],
  tasks: [
    {
      id: "t-1",
      title: "Export 3 mobile mockups for portfolio",
      isAnchor: true,
      timeBlock: "morning",
      timestamp: "9:30 am",
      trackId: "tr-1",
      status: "todo",
      dayIndex: 0,
    },
    {
      id: "t-2",
      title: "Draft 6-slide studio critique deck",
      isAnchor: true,
      timeBlock: "afternoon",
      timestamp: "2:00 pm",
      trackId: "tr-2",
      status: "todo",
      dayIndex: 0,
    },
    {
      id: "t-3",
      title: "25-minute walk before dinner",
      isAnchor: true,
      timeBlock: "evening",
      timestamp: "6:15 pm",
      trackId: "tr-3",
      status: "todo",
      dayIndex: 0,
    },
    {
      id: "t-4",
      title: "Reply to Maya about Thursday coffee",
      isAnchor: false,
      timeBlock: "morning",
      timestamp: "11:00 am",
      status: "done",
      dayIndex: 0,
    },
    {
      id: "t-5",
      title: "Review grocery list for the week",
      isAnchor: false,
      timeBlock: "afternoon",
      timestamp: "4:30 pm",
      status: "todo",
      dayIndex: 0,
    },
    {
      id: "t-6",
      title: "Set out clothes for tomorrow morning",
      isAnchor: false,
      timeBlock: "evening",
      timestamp: "9:30 pm",
      status: "todo",
      dayIndex: 0,
    },
    {
      id: "t-y1",
      title: "Organize Figma component library",
      isAnchor: false,
      timeBlock: "afternoon",
      status: "yesterday",
      dayIndex: 0,
    },
    {
      id: "t-y2",
      title: "Pay monthly transit pass",
      isAnchor: false,
      timeBlock: "morning",
      status: "yesterday",
      dayIndex: 0,
    },
  ],
  dumpNotes: [
    {
      id: "d-1",
      title: "Monday morning head-clear",
      content:
        "Need to email Prof. Lin about studio desk space\nBuy oat milk and sourdough on the way home\nIdea: minimalist Pomodoro timer that never buzzes harshly\nCall Mom back around 7pm",
      folder: "unsorted",
      tags: ["errands", "studio"],
      createdAt: "Today, 8:42 am",
      triaged: false,
    },
    {
      id: "d-2",
      title: "Quiet weekend reading list",
      content:
        "The Design of Everyday Things (re-read ch. 2)\nThings That Make Us Smart\nCheck out local ceramics open studio",
      folder: "pinned",
      tags: ["reading"],
      createdAt: "Dec 5",
      triaged: true,
    },
  ],
  habits: [
    {
      id: "h-1",
      title: "Morning water & sunlight",
      cue: "Right after waking · 5 min",
      color: "ochre",
      weeklyLog: [true, true, true, false, true, true, false],
      showInLowEnergy: true,
      totalDays: 19,
    },
    {
      id: "h-2",
      title: "Go to the gym",
      cue: "After work · Strength or cardio",
      color: "terracotta",
      weeklyLog: [true, false, true, false, true, false, false],
      showInLowEnergy: false,
      totalDays: 14,
    },
    {
      id: "h-3",
      title: "20m deep reading",
      cue: "Evening wind-down",
      color: "slate",
      weeklyLog: [true, false, true, true, false, false, false],
      showInLowEnergy: false,
      totalDays: 22,
    },
    {
      id: "h-4",
      title: "No phone in bed",
      cue: "10:30 pm · Charge outside",
      color: "sage",
      weeklyLog: [true, true, false, true, true, false, false],
      showInLowEnergy: true,
      totalDays: 16,
    },
  ],
  reminders: [
    { id: "r-1", title: "Renew student library card before Friday", done: false },
    { id: "r-2", title: "Drop off film roll at corner lab", done: false },
  ],
  calendarEvents: [
    { id: "c-1", title: "Studio Midterm Critique", dayOfMonth: 9, color: "slate", isHighlight: true },
    { id: "c-2", title: "Coffee with Maya", dayOfMonth: 10, color: "terracotta" },
    { id: "c-3", title: "Sunday Weekly Reset", dayOfMonth: 13, color: "sage", isHighlight: true },
    { id: "c-4", title: "Portfolio Soft Launch", dayOfMonth: 18, color: "terracotta", isHighlight: true },
    { id: "c-5", title: "Dentist Checkup", dayOfMonth: 22, color: "ochre" },
  ],
  weeklyResets: [
    {
      id: "wr-1",
      weekLabel: "Nov 30 – Dec 6",
      drainedNote: "Saying yes to two last-minute meetings on Tuesday.",
      winNote: "Finished the case study outline before noon on Thursday.",
      createdAt: "Dec 6",
    },
  ],
  quickTrackers: {
    waterCups: 4,
    movedToday: false,
    mood: "calm",
  },
  packData: {
    weeklyBudget: 140,
    expenses: [
      { id: "e-1", label: "Corner cafe matcha & toast", amount: 11.5, category: "Food", date: "Mon" },
      { id: "e-2", label: "Metro weekly top-up", amount: 18.0, category: "Transit", date: "Mon" },
      { id: "e-3", label: "Groceries (Trader Joe's)", amount: 34.2, category: "Food", date: "Sun" },
      { id: "e-4", label: "Indie cinema ticket", amount: 14.0, category: "Fun", date: "Sat" },
    ],
    studyAssignments: [
      { id: "sa-1", title: "Studio Critique Deck", dueInDays: 2, subject: "Design Studio" },
      { id: "sa-2", title: "Typography Essay Draft", dueInDays: 5, subject: "Visual Systems" },
    ],
    mealsByDay: {
      Mon: "Miso salmon bowl + greens",
      Tue: "Roasted chickpea & tahini wrap",
      Wed: "Leftover salmon + soba noodles",
      Thu: "Tomato soup + grilled sourdough",
      Fri: "Out with friends",
      Sat: "Homemade shakshuka",
      Sun: "Simple pasta & roasted broccoli",
    },
    cycleRoutines: [
      { day: "Mon", focus: "Upper Body + Gentle Cleanser", detail: "30m strength · hydrating barrier serum" },
      { day: "Tue", focus: "Walk & Mobility + Exfoliate", detail: "25m outdoor walk · AHA night" },
      { day: "Wed", focus: "Rest / Deep Stretch", detail: "15m floor stretch · recovery moisturizer" },
      { day: "Thu", focus: "Lower Body + Retinoid", detail: "35m kettlebell · pea-sized retinol" },
      { day: "Fri", focus: "Light Cardio + Hydrate", detail: "20m bike · sheet mask or balm" },
      { day: "Sat", focus: "Long Walk + Minimal", detail: "Outdoor coffee walk · SPF only" },
      { day: "Sun", focus: "Reset & Prep", detail: "Clean sheets · Weekly Reset" },
    ],
  },
};

interface UntangleContextValue {
  state: UntangleState;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  syncStatus: "Synced" | "Saving...";
  isThreadLoading: boolean;
  threadLoaderMessage: string;
  triggerThreadTransition: (message: string, durationMs?: number, onComplete?: () => void) => void;
  isCommandOpen: boolean;
  setIsCommandOpen: (open: boolean) => void;
  isQuickDumpOpen: boolean;
  setIsQuickDumpOpen: (open: boolean) => void;
  isFreshStartOpen: boolean;
  setIsFreshStartOpen: (open: boolean) => void;

  // Actions
  toggleTheme: (origin?: { x: number; y: number }) => void;
  cycleEnergyMode: () => void;
  setEnergyMode: (mode: EnergyMode) => void;
  setSelectedDayIndex: (idx: number) => void;
  toggleTimestamps: () => void;
  toggleTaskStatus: (id: string) => void;
  toggleTaskAnchor: (id: string) => void;
  deleteTask: (id: string) => void;
  addTask: (title: string, opts?: { isAnchor?: boolean; timeBlock?: TimeBlock; trackId?: string }) => void;
  bringYesterdayTaskForward: (id: string) => void;
  letGoYesterdayTask: (id: string) => void;
  rollOverRemainingToday: () => number;
  toggleHabitDay: (habitId: string, dayIdx: number) => void;
  addHabit: (title: string, opts?: { cue?: string; color?: TrackColor; showInLowEnergy?: boolean }) => void;
  deleteHabit: (habitId: string) => void;
  toggleHabitToday: (habitId: string) => void;
  toggleReminder: (id: string) => void;
  addReminder: (title: string) => void;
  deleteReminder: (id: string) => void;
  incrementWater: () => void;
  toggleMovedToday: () => void;
  setMood: (mood: "calm" | "steady" | "tired") => void;
  saveDailyClosure: (winNote: string, letGoNote?: string) => void;
  saveRhythmReflection: (note: string, feeling: "light" | "steady" | "stretched") => void;

  // Path Actions
  promoteTrack: (id: string) => void;
  parkTrack: (id: string) => void;
  completeTrack: (id: string) => void;
  addTrack: (title: string, milestone: string, color: TrackColor) => void;
  updateTrack: (id: string, title: string, milestone: string) => void;
  deleteTrack: (id: string) => void;
  permanentlyDeleteTrack: (id: string) => void;
  addTrackStep: (trackId: string, title: string) => void;
  deleteTrackStep: (trackId: string, stepId: string) => void;
  toggleTrackStep: (trackId: string, stepId: string) => void;
  addWeeklyReset: (drainedNote: string, winNote: string) => void;

  // Dump Actions
  addDumpNote: (title: string, content: string, folder?: "unsorted" | "pinned") => string;
  updateDumpNote: (id: string, content: string, title?: string) => void;
  moveDumpNoteFolder: (id: string, folder: "unsorted" | "pinned" | "archive") => void;
  deleteDumpNote: (id: string) => void;
  triageLineToToday: (line: string, opts?: { isAnchor?: boolean; timeBlock?: TimeBlock }) => void;
  triageLineToTrack: (line: string, trackId: string) => void;
  triageLineToParkingLot: (line: string) => void;
  triageLineToCalendar: (line: string, dayOfMonth: number) => void;

  // Packs & Calendar
  togglePack: (pack: PackId) => void;
  addCustomPack: (pack: Omit<CustomPack, "id" | "enabled">) => void;
  importCustomPack: (jsonText: string) => { ok: boolean; error?: string; title?: string };
  toggleCustomPack: (id: string) => void;
  deleteCustomPack: (id: string) => void;
  updateCustomPackBlock: (
    packId: string,
    blockId: string,
    updater: (block: CustomPackBlock) => CustomPackBlock
  ) => void;
  toggleFeatureUnlock: (feature: "calendar" | "packs") => void;
  addExpense: (label: string, amount: number, category: "Food" | "Transit" | "Bills" | "Fun") => void;
  deleteExpense: (id: string) => void;
  addStudyAssignment: (title: string, subject: string, dueInDays: number) => void;
  deleteStudyAssignment: (id: string) => void;
  addCalendarEvent: (title: string, dayOfMonth: number, color: TrackColor) => void;
  deleteCalendarEvent: (id: string) => void;
  updateMeal: (day: string, meal: string) => void;

  // Onboarding & Fresh Start
  completeOnboarding: (name: string, trackTitles: string[], anchorTitles: string[], leftoverLines: string[]) => void;
  skipOnboarding: () => void;
  reopenOnboarding: () => void;
  performFreshStart: () => void;

  // Auth
  user: AuthUser | null;
  login: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  signup: (
    name: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; needsEmailConfirmation?: boolean }>;
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const UntangleContext = createContext<UntangleContextValue | null>(null);

export function UntangleProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<UntangleState>(DEFAULT_STATE);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>("today");
  const [syncStatus, setSyncStatus] = useState<"Synced" | "Saving...">("Synced");
  const [isThreadLoading, setIsThreadLoading] = useState(false);
  const [threadLoaderMessage, setThreadLoaderMessage] = useState("Sorting the noise...");
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isQuickDumpOpen, setIsQuickDumpOpen] = useState(false);
  const [isFreshStartOpen, setIsFreshStartOpen] = useState(false);

  // Hydrate from localStorage + Supabase (if configured & signed in)
  useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();

    const hydrate = async () => {
      try {
        const currentWeek = getCurrentWeekKey();
        const storedWeek = localStorage.getItem(RITUAL_WEEK_KEY);
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved && active) {
          const parsed = JSON.parse(saved) as UntangleState;
          if (storedWeek && storedWeek !== currentWeek) {
            parsed.habits = (parsed.habits ?? []).map((h) => ({
              ...h,
              totalDays: h.totalDays ?? h.weeklyLog.filter(Boolean).length,
              weeklyLog: [false, false, false, false, false, false, false],
            }));
          }
          setState(parsed);
        }
        if (storedWeek !== currentWeek) {
          localStorage.setItem(RITUAL_WEEK_KEY, currentWeek);
        }

        if (supabase) {
          const {
            data: { user: sbUser },
          } = await supabase.auth.getUser();
          if (sbUser && active) {
            const authUser: AuthUser = {
              id: sbUser.id,
              name:
                (sbUser.user_metadata?.name as string) ||
                (sbUser.user_metadata?.full_name as string) ||
                sbUser.email?.split("@")[0] ||
                "Friend",
              email: sbUser.email || "",
              createdAt: sbUser.created_at,
            };
            setUser(authUser);
            const res = await fetch("/api/workspace");
            if (res.ok && active) {
              const data = await res.json();
              if (data?.state) {
                setState(data.state as UntangleState);
              }
            }
          }
        } else {
          const savedSession = localStorage.getItem(SESSION_STORAGE_KEY);
          if (savedSession && active) {
            const parsedUser = JSON.parse(savedSession) as AuthUser;
            setUser(parsedUser);
          }
        }
      } catch {
        // ignore storage/network errors (offline-first fallback)
      }
      if (active) setHydrated(true);
    };

    const id = setTimeout(() => {
      void hydrate();
    }, 0);

    const authSub = supabase
      ? supabase.auth.onAuthStateChange((_event, session) => {
          if (!active) return;
          if (session?.user) {
            setUser({
              id: session.user.id,
              name:
                (session.user.user_metadata?.name as string) ||
                (session.user.user_metadata?.full_name as string) ||
                session.user.email?.split("@")[0] ||
                "Friend",
              email: session.user.email || "",
              createdAt: session.user.created_at,
            });
          } else {
            setUser(null);
          }
        })
      : null;

    return () => {
      active = false;
      clearTimeout(id);
      authSub?.data.subscription.unsubscribe();
    };
  }, []);

  // Persist locally (offline-first) & sync to Supabase when signed in
  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.setAttribute("data-theme", state.settings.theme);
    const t = setTimeout(() => {
      setSyncStatus("Saving...");
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // ignore
      }

      const supabase = getSupabaseBrowserClient();
      if (supabase && user) {
        fetch("/api/workspace", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ state }),
        })
          .catch(() => undefined)
          .finally(() => setSyncStatus("Synced"));
      } else {
        setSyncStatus("Synced");
      }
    }, 350);
    return () => clearTimeout(t);
  }, [state, hydrated, user]);

  const triggerThreadTransition = useCallback(
    (message: string, durationMs = 1350, onComplete?: () => void) => {
      setThreadLoaderMessage(message);
      setIsThreadLoading(true);
      setTimeout(() => {
        onComplete?.();
        setIsThreadLoading(false);
      }, durationMs);
    },
    []
  );

  const toggleTheme = useCallback(
    (origin?: { x: number; y: number }) => {
      const nextTheme = state.settings.theme === "light" ? "dark" : "light";
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const docWithTransition = document as Document & {
        startViewTransition?: (cb: () => void) => { ready: Promise<void> };
      };

      if (!docWithTransition.startViewTransition || reduced) {
        document.documentElement.setAttribute("data-theme", nextTheme);
        setState((prev) => ({
          ...prev,
          settings: { ...prev.settings, theme: nextTheme },
        }));
        return;
      }

      const x = origin?.x ?? window.innerWidth - 40;
      const y = origin?.y ?? 28;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transition = docWithTransition.startViewTransition(() => {
        document.documentElement.setAttribute("data-theme", nextTheme);
        flushSync(() => {
          setState((prev) => ({
            ...prev,
            settings: { ...prev.settings, theme: nextTheme },
          }));
        });
      });

      transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 580,
            easing: "cubic-bezier(0.77, 0, 0.175, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      });
    },
    [state.settings.theme]
  );

  const cycleEnergyMode = useCallback(() => {
    setState((prev) => {
      const order: EnergyMode[] = ["low", "mid", "high"];
      const next = order[(order.indexOf(prev.settings.energyMode) + 1) % order.length];
      return { ...prev, settings: { ...prev.settings, energyMode: next } };
    });
  }, []);

  const setEnergyMode = useCallback((mode: EnergyMode) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, energyMode: mode } }));
  }, []);

  const setSelectedDayIndex = useCallback((idx: number) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, selectedDayIndex: idx } }));
  }, []);

  const toggleTimestamps = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, showTimestamps: !prev.settings.showTimestamps },
    }));
  }, []);

  const toggleTaskStatus = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? { ...t, status: t.status === "done" ? "todo" : "done" } : t
      ),
    }));
  }, []);

  const toggleTaskAnchor = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, isAnchor: !t.isAnchor } : t)),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  }, []);

  const addTask = useCallback(
    (title: string, opts?: { isAnchor?: boolean; timeBlock?: TimeBlock; trackId?: string }) => {
      const clean = title.trim();
      if (!clean) return;
      const newTask: Task = {
        id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: clean,
        isAnchor: opts?.isAnchor ?? false,
        timeBlock: opts?.timeBlock ?? "morning",
        trackId: opts?.trackId,
        status: "todo",
        dayIndex: state.settings.selectedDayIndex,
      };
      setState((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
    },
    [state.settings.selectedDayIndex]
  );

  const bringYesterdayTaskForward = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? { ...t, status: "todo", dayIndex: prev.settings.selectedDayIndex } : t
      ),
    }));
  }, []);

  const letGoYesterdayTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  }, []);

  const rollOverRemainingToday = useCallback(() => {
    let count = 0;
    setState((prev) => {
      const nextTasks = prev.tasks.map((t) => {
        if (t.status === "todo" && t.dayIndex === prev.settings.selectedDayIndex) {
          count += 1;
          return { ...t, dayIndex: (t.dayIndex + 1) % 7 };
        }
        return t;
      });
      return { ...prev, tasks: nextTasks };
    });
    return count;
  }, []);

  const toggleHabitDay = useCallback((habitId: string, dayIdx: number) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const nextDone = !h.weeklyLog[dayIdx];
        const baseTotal = h.totalDays ?? h.weeklyLog.filter(Boolean).length;
        return {
          ...h,
          weeklyLog: h.weeklyLog.map((val, i) => (i === dayIdx ? nextDone : val)),
          totalDays: Math.max(0, baseTotal + (nextDone ? 1 : -1)),
        };
      }),
    }));
  }, []);

  const addHabit = useCallback(
    (title: string, opts?: { cue?: string; color?: TrackColor; showInLowEnergy?: boolean }) => {
      const clean = title.trim();
      if (!clean) return;
      setState((prev) => ({
        ...prev,
        habits: [
          {
            id: `h-${Date.now()}`,
            title: clean,
            cue: opts?.cue?.trim() || undefined,
            color: opts?.color ?? "sage",
            weeklyLog: [false, false, false, false, false, false, false],
            showInLowEnergy: opts?.showInLowEnergy ?? false,
            completedDates: [],
            totalDays: 0,
          },
          ...prev.habits,
        ],
      }));
    },
    []
  );

  const deleteHabit = useCallback((habitId: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== habitId),
    }));
  }, []);

  const toggleHabitToday = useCallback((habitId: string) => {
    const todayIso = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      const dayIdx = prev.settings.selectedDayIndex;
      return {
        ...prev,
        habits: prev.habits.map((h) => {
          if (h.id !== habitId) return h;
          const nextDone = !h.weeklyLog[dayIdx];
          const prevDates = h.completedDates ?? [];
          const nextDates = nextDone
            ? prevDates.includes(todayIso)
              ? prevDates
              : [...prevDates, todayIso]
            : prevDates.filter((d) => d !== todayIso);
          const baseTotal = h.totalDays ?? h.weeklyLog.filter(Boolean).length;
          return {
            ...h,
            weeklyLog: h.weeklyLog.map((val, i) => (i === dayIdx ? nextDone : val)),
            completedDates: nextDates,
            totalDays: Math.max(0, baseTotal + (nextDone ? 1 : -1)),
          };
        }),
      };
    });
  }, []);

  const toggleReminder = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, done: !r.done } : r)),
    }));
  }, []);

  const addReminder = useCallback((title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      reminders: [{ id: `r-${Date.now()}`, title: clean, done: false }, ...prev.reminders],
    }));
  }, []);

  const deleteReminder = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
    }));
  }, []);

  const incrementWater = useCallback(() => {
    setState((prev) => ({
      ...prev,
      quickTrackers: {
        ...prev.quickTrackers,
        waterCups: (prev.quickTrackers.waterCups + 1) % 9,
      },
    }));
  }, []);

  const toggleMovedToday = useCallback(() => {
    setState((prev) => ({
      ...prev,
      quickTrackers: { ...prev.quickTrackers, movedToday: !prev.quickTrackers.movedToday },
    }));
  }, []);

  const setMood = useCallback((mood: "calm" | "steady" | "tired") => {
    setState((prev) => ({
      ...prev,
      quickTrackers: { ...prev.quickTrackers, mood },
    }));
  }, []);

  const saveDailyClosure = useCallback((winNote: string, letGoNote?: string) => {
    const cleanWin = winNote.trim();
    if (!cleanWin) return;
    const todayIso = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      dailyClosure: {
        date: todayIso,
        winNote: cleanWin,
        letGoNote: letGoNote?.trim() || undefined,
      },
    }));
  }, []);

  const saveRhythmReflection = useCallback(
    (note: string, feeling: "light" | "steady" | "stretched") => {
      const cleanNote = note.trim();
      if (!cleanNote) return;
      setState((prev) => ({
        ...prev,
        rhythmReflection: {
          weekKey: getCurrentWeekKey(),
          note: cleanNote,
          feeling,
        },
      }));
    },
    []
  );

  const promoteTrack = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tracks: prev.tracks.map((tr) => (tr.id === id ? { ...tr, status: "active" } : tr)),
    }));
  }, []);

  const parkTrack = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tracks: prev.tracks.map((tr) => (tr.id === id ? { ...tr, status: "parked" } : tr)),
    }));
  }, []);

  const completeTrack = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tracks: prev.tracks.map((tr) =>
        tr.id === id ? { ...tr, status: "completed", progress: 100 } : tr
      ),
    }));
  }, []);

  const addTrack = useCallback((title: string, milestone: string, color: TrackColor) => {
    const clean = title.trim();
    if (!clean) return;
    const newTrack: Track = {
      id: `tr-${Date.now()}`,
      title: clean,
      status: "active",
      milestone: milestone.trim() || "First small milestone",
      progress: 10,
      color,
      steps: [],
    };
    setState((prev) => ({ ...prev, tracks: [newTrack, ...prev.tracks] }));
  }, []);

  const updateTrack = useCallback((id: string, title: string, milestone: string) => {
    const clean = title.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      tracks: prev.tracks.map((tr) =>
        tr.id === id
          ? { ...tr, title: clean, milestone: milestone.trim() || tr.milestone }
          : tr
      ),
    }));
  }, []);

  const deleteTrack = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tracks: prev.tracks.map((tr) => (tr.id === id ? { ...tr, status: "deleted" } : tr)),
    }));
  }, []);

  const permanentlyDeleteTrack = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tracks: prev.tracks.filter((tr) => tr.id !== id),
    }));
  }, []);

  const addTrackStep = useCallback((trackId: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      tracks: prev.tracks.map((tr) => {
        if (tr.id !== trackId) return tr;
        const nextSteps = [...tr.steps, { id: `s-${Date.now()}`, title: clean, done: false }];
        const doneCount = nextSteps.filter((s) => s.done).length;
        const progress = Math.round((doneCount / nextSteps.length) * 100);
        return { ...tr, steps: nextSteps, progress };
      }),
    }));
  }, []);

  const deleteTrackStep = useCallback((trackId: string, stepId: string) => {
    setState((prev) => ({
      ...prev,
      tracks: prev.tracks.map((tr) => {
        if (tr.id !== trackId) return tr;
        const nextSteps = tr.steps.filter((s) => s.id !== stepId);
        const doneCount = nextSteps.filter((s) => s.done).length;
        const progress = nextSteps.length > 0 ? Math.round((doneCount / nextSteps.length) * 100) : 0;
        return { ...tr, steps: nextSteps, progress };
      }),
    }));
  }, []);

  const toggleTrackStep = useCallback((trackId: string, stepId: string) => {
    setState((prev) => ({
      ...prev,
      tracks: prev.tracks.map((tr) => {
        if (tr.id !== trackId) return tr;
        const nextSteps = tr.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s));
        const doneCount = nextSteps.filter((s) => s.done).length;
        const progress = nextSteps.length > 0 ? Math.round((doneCount / nextSteps.length) * 100) : tr.progress;
        return { ...tr, steps: nextSteps, progress };
      }),
    }));
  }, []);

  const addWeeklyReset = useCallback((drainedNote: string, winNote: string) => {
    setState((prev) => ({
      ...prev,
      weeklyResets: [
        {
          id: `wr-${Date.now()}`,
          weekLabel: "This Week",
          drainedNote,
          winNote,
          createdAt: "Just now",
        },
        ...prev.weeklyResets,
      ],
    }));
  }, []);

  const addDumpNote = useCallback(
    (title: string, content: string, folder: "unsorted" | "pinned" = "unsorted") => {
      const id = `d-${Date.now()}`;
      const note: DumpNote = {
        id,
        title: title.trim() || "Quick thought",
        content: content.trim(),
        folder,
        tags: [],
        createdAt: "Just now",
        triaged: false,
      };
      setState((prev) => ({ ...prev, dumpNotes: [note, ...prev.dumpNotes] }));
      return id;
    },
    []
  );

  const updateDumpNote = useCallback((id: string, content: string, title?: string) => {
    setState((prev) => ({
      ...prev,
      dumpNotes: prev.dumpNotes.map((n) =>
        n.id === id ? { ...n, content, title: title !== undefined ? title : n.title } : n
      ),
    }));
  }, []);

  const moveDumpNoteFolder = useCallback(
    (id: string, folder: "unsorted" | "pinned" | "archive") => {
      setState((prev) => ({
        ...prev,
        dumpNotes: prev.dumpNotes.map((n) => (n.id === id ? { ...n, folder } : n)),
      }));
    },
    []
  );

  const deleteDumpNote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      dumpNotes: prev.dumpNotes.filter((n) => n.id !== id),
    }));
  }, []);

  const triageLineToToday = useCallback(
    (line: string, opts?: { isAnchor?: boolean; timeBlock?: TimeBlock }) => {
      addTask(line, {
        isAnchor: opts?.isAnchor ?? false,
        timeBlock: opts?.timeBlock ?? "afternoon",
      });
    },
    [addTask]
  );

  const triageLineToTrack = useCallback((line: string, trackId: string) => {
    const clean = line.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      tracks: prev.tracks.map((tr) =>
        tr.id === trackId
          ? {
              ...tr,
              steps: [...tr.steps, { id: `s-${Date.now()}`, title: clean, done: false }],
            }
          : tr
      ),
    }));
  }, []);

  const triageLineToParkingLot = useCallback((line: string) => {
    const clean = line.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      tracks: [
        ...prev.tracks,
        {
          id: `tr-${Date.now()}`,
          title: clean,
          status: "parked",
          milestone: "Parked for later",
          progress: 0,
          color: "ochre",
          steps: [],
        },
      ],
    }));
  }, []);

  const triageLineToCalendar = useCallback((line: string, dayOfMonth: number) => {
    const clean = line.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      calendarEvents: [
        ...prev.calendarEvents,
        { id: `c-${Date.now()}`, title: clean, dayOfMonth, color: "slate" },
      ],
    }));
  }, []);

  const togglePack = useCallback((pack: PackId) => {
    setState((prev) => {
      const exists = prev.settings.activePacks.includes(pack);
      return {
        ...prev,
        settings: {
          ...prev.settings,
          activePacks: exists
            ? prev.settings.activePacks.filter((p) => p !== pack)
            : [...prev.settings.activePacks, pack],
        },
      };
    });
  }, []);

  const addCustomPack = useCallback((pack: Omit<CustomPack, "id" | "enabled">) => {
    const cleanTitle = pack.title.trim();
    if (!cleanTitle) return;
    const nextPack: CustomPack = {
      ...pack,
      id: `cp-${Date.now()}`,
      title: cleanTitle,
      description: pack.description.trim() || "Custom life pack",
      enabled: true,
    };
    setState((prev) => ({
      ...prev,
      customPacks: [nextPack, ...(prev.customPacks ?? [])],
    }));
  }, []);

  const importCustomPack = useCallback(
    (jsonText: string): { ok: boolean; error?: string; title?: string } => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<CustomPack>;
        if (!parsed || typeof parsed.title !== "string" || !Array.isArray(parsed.blocks)) {
          return { ok: false, error: "Invalid pack file. Expected title and blocks." };
        }
        const validColors: TrackColor[] = ["terracotta", "sage", "ochre", "slate"];
        const color: TrackColor = validColors.includes(parsed.color as TrackColor)
          ? (parsed.color as TrackColor)
          : "sage";
        const newPack: CustomPack = {
          id: `cp-${Date.now()}`,
          title: parsed.title.trim() || "Imported Pack",
          description:
            typeof parsed.description === "string" && parsed.description.trim()
              ? parsed.description.trim()
              : "Imported life pack",
          color,
          author: typeof parsed.author === "string" ? parsed.author.trim() || undefined : undefined,
          enabled: true,
          blocks: parsed.blocks.map((b, idx) => ({
            ...b,
            id: `blk-${Date.now()}-${idx}`,
          })) as CustomPackBlock[],
        };
        setState((prev) => ({
          ...prev,
          customPacks: [newPack, ...(prev.customPacks ?? [])],
        }));
        return { ok: true, title: newPack.title };
      } catch {
        return { ok: false, error: "Could not parse JSON pack file." };
      }
    },
    []
  );

  const toggleCustomPack = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customPacks: (prev.customPacks ?? []).map((p) =>
        p.id === id ? { ...p, enabled: !p.enabled } : p
      ),
    }));
  }, []);

  const deleteCustomPack = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customPacks: (prev.customPacks ?? []).filter((p) => p.id !== id),
    }));
  }, []);

  const updateCustomPackBlock = useCallback(
    (
      packId: string,
      blockId: string,
      updater: (block: CustomPackBlock) => CustomPackBlock
    ) => {
      setState((prev) => ({
        ...prev,
        customPacks: (prev.customPacks ?? []).map((p) =>
          p.id !== packId
            ? p
            : {
                ...p,
                blocks: p.blocks.map((b) => (b.id === blockId ? updater(b) : b)),
              }
        ),
      }));
    },
    []
  );

  const toggleFeatureUnlock = useCallback((feature: "calendar" | "packs") => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        unlockedCalendar:
          feature === "calendar" ? !prev.settings.unlockedCalendar : prev.settings.unlockedCalendar,
        unlockedPacks:
          feature === "packs" ? !prev.settings.unlockedPacks : prev.settings.unlockedPacks,
      },
    }));
  }, []);

  const addExpense = useCallback(
    (label: string, amount: number, category: "Food" | "Transit" | "Bills" | "Fun") => {
      if (!label.trim() || Number.isNaN(amount) || amount <= 0) return;
      setState((prev) => ({
        ...prev,
        packData: {
          ...prev.packData,
          expenses: [
            { id: `e-${Date.now()}`, label: label.trim(), amount, category, date: "Today" },
            ...prev.packData.expenses,
          ],
        },
      }));
    },
    []
  );

  const deleteExpense = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      packData: {
        ...prev.packData,
        expenses: prev.packData.expenses.filter((e) => e.id !== id),
      },
    }));
  }, []);

  const addStudyAssignment = useCallback(
    (title: string, subject: string, dueInDays: number) => {
      if (!title.trim()) return;
      setState((prev) => ({
        ...prev,
        packData: {
          ...prev.packData,
          studyAssignments: [
            {
              id: `sa-${Date.now()}`,
              title: title.trim(),
              subject: subject.trim() || "General",
              dueInDays: Math.max(0, dueInDays),
            },
            ...prev.packData.studyAssignments,
          ],
        },
      }));
    },
    []
  );

  const deleteStudyAssignment = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      packData: {
        ...prev.packData,
        studyAssignments: prev.packData.studyAssignments.filter((a) => a.id !== id),
      },
    }));
  }, []);

  const addCalendarEvent = useCallback((title: string, dayOfMonth: number, color: TrackColor) => {
    if (!title.trim()) return;
    setState((prev) => ({
      ...prev,
      calendarEvents: [
        ...prev.calendarEvents,
        { id: `c-${Date.now()}`, title: title.trim(), dayOfMonth, color },
      ],
    }));
  }, []);

  const deleteCalendarEvent = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
    }));
  }, []);

  const updateMeal = useCallback((day: string, meal: string) => {
    setState((prev) => ({
      ...prev,
      packData: {
        ...prev.packData,
        mealsByDay: { ...prev.packData.mealsByDay, [day]: meal },
      },
    }));
  }, []);

  const completeOnboarding = useCallback(
    (name: string, trackTitles: string[], anchorTitles: string[], leftoverLines: string[]) => {
      const colors: TrackColor[] = ["terracotta", "slate", "sage"];
      const newTracks: Track[] = trackTitles
        .filter((t) => t.trim())
        .slice(0, 3)
        .map((title, idx) => ({
          id: `tr-onb-${idx}-${Date.now()}`,
          title: title.trim(),
          status: "active",
          milestone: "Getting started",
          progress: 15,
          color: colors[idx % colors.length],
          steps: [],
        }));

      const parkedTracks: Track[] = leftoverLines
        .filter((l) => l.trim())
        .slice(0, 4)
        .map((title, idx) => ({
          id: `tr-park-${idx}-${Date.now()}`,
          title: title.trim(),
          status: "parked",
          milestone: "Saved from onboarding dump",
          progress: 0,
          color: "ochre",
          steps: [],
        }));

      const blocks: TimeBlock[] = ["morning", "afternoon", "evening"];
      const newAnchors: Task[] = anchorTitles
        .filter((a) => a.trim())
        .slice(0, 3)
        .map((title, idx) => ({
          id: `t-onb-${idx}-${Date.now()}`,
          title: title.trim(),
          isAnchor: true,
          timeBlock: blocks[idx % 3],
          status: "todo",
          dayIndex: 0,
        }));

      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          name: name.trim() || prev.settings.name,
          hasCompletedOnboarding: true,
        },
        tracks: newTracks.length > 0 ? [...newTracks, ...parkedTracks] : prev.tracks,
        tasks: newAnchors.length > 0 ? newAnchors : prev.tasks,
      }));
      setActiveTab("today");
    },
    []
  );

  const skipOnboarding = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, hasCompletedOnboarding: true },
    }));
    setActiveTab("today");
  }, []);

  const reopenOnboarding = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, hasCompletedOnboarding: false },
    }));
  }, []);

  const performFreshStart = useCallback(() => {
    setIsFreshStartOpen(false);
    triggerThreadTransition("Clearing your desk...", 1300, () => {
      setState((prev) => {
        const staleTasks = prev.tasks.filter((t) => t.status !== "done");
        const archivedContent =
          staleTasks.length > 0
            ? staleTasks.map((t) => `• ${t.title}`).join("\n")
            : "Clean slate — nothing stale to archive.";

        const archiveNote: DumpNote = {
          id: `d-fresh-${Date.now()}`,
          title: `Fresh Start Archive (${new Date().toLocaleDateString()})`,
          content: archivedContent,
          folder: "archive",
          tags: ["fresh-start"],
          createdAt: "Just now",
          triaged: true,
        };

        return {
          ...prev,
          tasks: [],
          dumpNotes: [archiveNote, ...prev.dumpNotes],
        };
      });
      setActiveTab("today");
    });
  }, [triggerThreadTransition]);

  const login = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        return { ok: false, error: "Please enter both your email and password." };
      }

      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          return { ok: false, error: error.message };
        }
        if (data.user) {
          const name =
            (data.user.user_metadata?.name as string) ||
            cleanEmail.split("@")[0];
          setUser({
            id: data.user.id,
            name,
            email: data.user.email || cleanEmail,
            createdAt: data.user.created_at,
          });
          setState((prev) => ({
            ...prev,
            settings: { ...prev.settings, name },
          }));
        }
        return { ok: true };
      }

      // Local-first fallback when Supabase env vars are not set yet
      try {
        const rawUsers = localStorage.getItem(USERS_STORAGE_KEY);
        const users: StoredUserRecord[] = rawUsers ? JSON.parse(rawUsers) : [];
        const found = users.find((u) => u.email.toLowerCase() === cleanEmail);
        if (!found) {
          return { ok: false, error: "No account found with that email. Try signing up first." };
        }
        if (found.password !== password) {
          return { ok: false, error: "Incorrect password. Please try again." };
        }
        const sessionUser: AuthUser = {
          id: found.id,
          name: found.name,
          email: found.email,
          createdAt: found.createdAt,
        };
        setUser(sessionUser);
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionUser));
        setState((prev) => ({
          ...prev,
          settings: { ...prev.settings, name: found.name },
        }));
        return { ok: true };
      } catch {
        return { ok: false, error: "Unable to sign in right now. Please try again." };
      }
    },
    []
  );

  const signup = useCallback(
    async (
      name: string,
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string; needsEmailConfirmation?: boolean }> => {
      const cleanName = name.trim();
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanName) {
        return { ok: false, error: "Please enter your name." };
      }
      if (!cleanEmail || !cleanEmail.includes("@")) {
        return { ok: false, error: "Please enter a valid email address." };
      }
      if (password.length < 6) {
        return { ok: false, error: "Password must be at least 6 characters." };
      }

      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { name: cleanName },
            emailRedirectTo:
              typeof window !== "undefined"
                ? `${window.location.origin}/auth/callback`
                : undefined,
          },
        });
        if (error) {
          return { ok: false, error: error.message };
        }
        if (!data.session) {
          return { ok: true, needsEmailConfirmation: true };
        }
        if (data.user) {
          setUser({
            id: data.user.id,
            name: cleanName,
            email: data.user.email || cleanEmail,
            createdAt: data.user.created_at,
          });
          setState((prev) => ({
            ...prev,
            settings: { ...prev.settings, name: cleanName },
          }));
        }
        return { ok: true };
      }

      // Local-first fallback when Supabase env vars are not set yet
      try {
        const rawUsers = localStorage.getItem(USERS_STORAGE_KEY);
        const users: StoredUserRecord[] = rawUsers ? JSON.parse(rawUsers) : [];
        if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
          return { ok: false, error: "An account with this email already exists. Try logging in." };
        }
        const newRecord: StoredUserRecord = {
          id: `u-${Date.now()}`,
          name: cleanName,
          email: cleanEmail,
          password,
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify([...users, newRecord]));
        const sessionUser: AuthUser = {
          id: newRecord.id,
          name: newRecord.name,
          email: newRecord.email,
          createdAt: newRecord.createdAt,
        };
        setUser(sessionUser);
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionUser));
        setState((prev) => ({
          ...prev,
          settings: { ...prev.settings, name: cleanName },
        }));
        return { ok: true };
      } catch {
        return { ok: false, error: "Unable to create your account right now. Please try again." };
      }
    },
    []
  );

  const loginWithGoogle = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return {
        ok: false,
        error: "Google sign-in requires Supabase environment variables to be configured.",
      };
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo:
          typeof window !== "undefined"
            ? `${window.location.origin}/auth/callback`
            : undefined,
      },
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }, []);

  const logout = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut().catch(() => undefined);
    }
    setUser(null);
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return (
    <UntangleContext.Provider
      value={{
        state,
        activeTab,
        setActiveTab,
        syncStatus,
        isThreadLoading,
        threadLoaderMessage,
        triggerThreadTransition,
        isCommandOpen,
        setIsCommandOpen,
        isQuickDumpOpen,
        setIsQuickDumpOpen,
        isFreshStartOpen,
        setIsFreshStartOpen,
        toggleTheme,
        cycleEnergyMode,
        setEnergyMode,
        setSelectedDayIndex,
        toggleTimestamps,
        toggleTaskStatus,
        toggleTaskAnchor,
        deleteTask,
        addTask,
        bringYesterdayTaskForward,
        letGoYesterdayTask,
        rollOverRemainingToday,
        toggleHabitDay,
        addHabit,
        deleteHabit,
        toggleHabitToday,
        toggleReminder,
        addReminder,
        deleteReminder,
        incrementWater,
        toggleMovedToday,
        setMood,
        saveDailyClosure,
        saveRhythmReflection,
        promoteTrack,
        parkTrack,
        completeTrack,
        addTrack,
        updateTrack,
        deleteTrack,
        permanentlyDeleteTrack,
        addTrackStep,
        deleteTrackStep,
        toggleTrackStep,
        addWeeklyReset,
        addDumpNote,
        updateDumpNote,
        moveDumpNoteFolder,
        deleteDumpNote,
        triageLineToToday,
        triageLineToTrack,
        triageLineToParkingLot,
        triageLineToCalendar,
        togglePack,
        addCustomPack,
        importCustomPack,
        toggleCustomPack,
        deleteCustomPack,
        updateCustomPackBlock,
        toggleFeatureUnlock,
        addExpense,
        deleteExpense,
        addStudyAssignment,
        deleteStudyAssignment,
        addCalendarEvent,
        deleteCalendarEvent,
        updateMeal,
        completeOnboarding,
        skipOnboarding,
        reopenOnboarding,
        performFreshStart,
        user,
        login,
        signup,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </UntangleContext.Provider>
  );
}

export function useUntangle() {
  const ctx = useContext(UntangleContext);
  if (!ctx) throw new Error("useUntangle must be used inside UntangleProvider");
  return ctx;
}
