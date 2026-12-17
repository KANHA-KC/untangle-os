"use client";

import { DEFAULT_PALETTE, isPaletteId } from "@/lib/palettes";
import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { flushSync } from "react-dom";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { trackEvent } from "@/lib/analytics";
import { CurrencyCode, DEFAULT_CURRENCY, isCurrencyCode } from "@/lib/currency";
import { playFeedback } from "@/lib/soundEngine";
import {
  AuthUser,
  CustomPack,
  CustomPackBlock,
  UntangleState,
  EnergyMode,
  NavTab,
  ThemeMode,
  PackId,
  TimeBlock,
  TrackColor,
  Task,
  Track,
  DumpNote,
  PmosDailyLog,
  PmosExperiment,
  UiDesignerSettings,
} from "@/types/untangle";

const STORAGE_KEY = "untangle_os_state_v2";
const LEGACY_SEED_EVENT_IDS = new Set(["c-1", "c-2", "c-3", "c-4", "c-5"]);
const LEGACY_SEED_HABIT_IDS = new Set(["h-1", "h-2", "h-3", "h-4"]);
const LEGACY_SEED_REMINDER_IDS = new Set(["r-1", "r-2"]);
const LEGACY_SEED_EXPENSE_IDS = new Set(["e-1", "e-2", "e-3", "e-4"]);
const LEGACY_SEED_TRACK_IDS = new Set(["t-1", "t-2", "t-3", "t-4"]);
const LEGACY_SEED_TRACK_TITLES = new Set([
  "Design Portfolio",
  "Fall Semester Studio",
  "Steady Movement",
  "The Design of Everyday Things (re-read ch. 2)",
  "Reply to Maya about coffee",
  "Organize analog film rolls",
]);
const LEGACY_SEED_RESET_IDS = new Set(["wr-1"]);

function sanitizeRemoteState(raw: UntangleState): UntangleState {
  const todayIdx = (new Date().getDay() + 6) % 7;
  const hasLegacyEvents = raw.calendarEvents?.some(
    (e) =>
      (LEGACY_SEED_EVENT_IDS.has(e.id) && e.title === "Coffee with Maya") ||
      e.title.startsWith("Need to email Prof. Lin")
  );
  const hasLegacyHabits = raw.habits?.some(
    (h) => LEGACY_SEED_HABIT_IDS.has(h.id) && h.title === "Morning water & sunlight"
  );
  const hasLegacyExpenses = raw.packData?.expenses?.some((e) =>
    LEGACY_SEED_EXPENSE_IDS.has(e.id)
  );
  const hasUntouchedDemoTrackers = (raw.tasks?.length ?? 0) === 0;
  const isLegacySeed = Boolean(hasLegacyEvents || hasLegacyHabits || hasLegacyExpenses);

  const filteredExpenses = (raw.packData?.expenses ?? []).filter(
    (e) => !LEGACY_SEED_EXPENSE_IDS.has(e.id)
  );
  const cleanWeeklyBudget =
    hasLegacyExpenses &&
    (raw.packData?.weeklyBudget === 120 || raw.packData?.weeklyBudget === 140) &&
    filteredExpenses.length === 0
      ? 0
      : raw.packData?.weeklyBudget ?? 0;

  return {
    ...raw,
    settings: {
      ...raw.settings,
      selectedDayIndex: todayIdx,
      energyMode: isLegacySeed ? "mid" : raw.settings?.energyMode ?? "mid",
    },
    calendarEvents: (raw.calendarEvents ?? []).filter(
      (e) => !LEGACY_SEED_EVENT_IDS.has(e.id) && !e.title.startsWith("Need to email Prof. Lin")
    ),
    habits: hasLegacyHabits
      ? (raw.habits ?? []).filter((h) => !LEGACY_SEED_HABIT_IDS.has(h.id))
      : raw.habits ?? [],
    reminders: hasLegacyEvents
      ? (raw.reminders ?? []).filter((r) => !LEGACY_SEED_REMINDER_IDS.has(r.id))
      : raw.reminders ?? [],
    quickTrackers: isLegacySeed || hasUntouchedDemoTrackers
      ? { mood: "" }
      : { mood: raw.quickTrackers?.mood ?? "" },
    tracks: (raw.tracks ?? []).filter(
      (t) =>
        !LEGACY_SEED_TRACK_IDS.has(t.id) &&
        !(
          LEGACY_SEED_TRACK_TITLES.has(t.title) &&
          (t.steps?.length ?? 0) === 0 &&
          (t.milestone === "Saved from onboarding dump" ||
            t.milestone === "Parked for later" ||
            t.milestone === "Getting started")
        )
    ),
    weeklyResets: (raw.weeklyResets ?? []).filter(
      (r) =>
        !LEGACY_SEED_RESET_IDS.has(r.id) &&
        r.winNote !== "Finished the case study outline before noon on Thursday."
    ),
    packData: {
      weeklyBudget: cleanWeeklyBudget,
      budgetPeriod: raw.packData?.budgetPeriod === "monthly" ? "monthly" : "weekly",
      currency: isCurrencyCode(raw.packData?.currency) ? raw.packData.currency : DEFAULT_CURRENCY,
      expenses: filteredExpenses,
      studyAssignments: raw.packData?.studyAssignments ?? [],
      mealsByDay: raw.packData?.mealsByDay ?? {},
      cycleRoutines: raw.packData?.cycleRoutines ?? [],
      pmosPeriodStarts: raw.packData?.pmosPeriodStarts ?? [],
      pmosLogs: raw.packData?.pmosLogs ?? [],
      pmosExperiment: raw.packData?.pmosExperiment ?? null,
      pmosEnabled: raw.packData?.pmosEnabled ?? false,
    },
  };
}
const USERS_STORAGE_KEY = "untangle_os_users_v1";
const SESSION_STORAGE_KEY = "untangle_os_session_v1";
const RITUAL_WEEK_KEY = "untangle_os_ritual_week_v1";
const STATE_UPDATED_AT_KEY = "untangle_os_updated_at_v1";
/** Copy of the browser workspace kept whenever the cloud copy replaces it. */
const STATE_BACKUP_KEY = "untangle_os_state_backup_v1";
/** Which signed-in user the locally saved workspace belongs to ("" = guest). */
const STATE_OWNER_KEY = "untangle_os_state_owner_v1";
/**
 * The theme is a per-device preference: kept in its own key and never synced, so a cloud
 * workspace saved on another device can never flip this device between light and dark.
 * layout.tsx reads the same key (as a literal) before first paint.
 */
const THEME_STORAGE_KEY = "untangle_os_theme_v1";
const PALETTE_STORAGE_KEY = "untangle_os_palette_v1";

function readStoredTheme(): ThemeMode | null {
  try {
    const t = localStorage.getItem(THEME_STORAGE_KEY);
    return t === "light" || t === "dark" ? t : null;
  } catch {
    return null;
  }
}

/** The state as saved and synced: the theme is left out (fixed value) so it never counts as a change. */
function toSyncedState(s: UntangleState): UntangleState {
  return { ...s, settings: { ...s.settings, theme: "light" } };
}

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
    name: "",
    theme: "light",
    energyMode: "mid",
    activePacks: [],
    unlockedCalendar: false,
    unlockedPacks: false,
    showTimestamps: true,
    hasCompletedOnboarding: false,
    selectedDayIndex: (new Date().getDay() + 6) % 7,
  },
  tracks: [],
  tasks: [],
  dumpNotes: [],
  habits: [],
  reminders: [],
  calendarEvents: [],
  weeklyResets: [],
  quickTrackers: {
    mood: "",
  },
  packData: {
    weeklyBudget: 0,
    budgetPeriod: "weekly",
    currency: DEFAULT_CURRENCY,
    expenses: [],
    studyAssignments: [],
    mealsByDay: {},
    cycleRoutines: [],
  },
};

interface UntangleContextValue {
  state: UntangleState;
  /** False until this device's saved workspace is read; show a skeleton until then */
  localReady: boolean;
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
  undoToast: { id: number; message: string } | null;
  triggerUndo: () => void;
  dismissUndoToast: () => void;

  // Actions
  toggleTheme: (origin?: { x: number; y: number }) => void;
  cycleEnergyMode: () => void;
  setEnergyMode: (mode: EnergyMode) => void;
  setEnergyLevel: (level: number) => void;
  setSelectedDayIndex: (idx: number) => void;
  toggleTimestamps: () => void;
  toggleTaskStatus: (id: string) => void;
  toggleTaskAnchor: (id: string) => void;
  moveTaskTimeBlock: (id: string, timeBlock: TimeBlock) => void;
  reorderTask: (dragId: string, targetId: string) => void;
  addSubtask: (taskId: string, title: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  deleteSubtask: (taskId: string, subtaskId: string) => void;
  deleteTask: (id: string) => void;
  addTask: (
    title: string,
    opts?: { isAnchor?: boolean; timeBlock?: TimeBlock; trackId?: string; timestamp?: string }
  ) => string | undefined;
  bringYesterdayTaskForward: (id: string) => void;
  letGoYesterdayTask: (id: string) => void;
  rollOverRemainingToday: () => number;
  toggleHabitDay: (habitId: string, dayIdx: number) => void;
  addHabit: (title: string, opts?: { cue?: string; color?: TrackColor; showInLowEnergy?: boolean }) => void;
  updateHabit: (
    habitId: string,
    updates: { title: string; cue?: string; color?: TrackColor; showInLowEnergy?: boolean }
  ) => void;
  deleteHabit: (habitId: string) => void;
  toggleHabitToday: (habitId: string) => void;
  toggleReminder: (id: string) => void;
  addReminder: (title: string) => void;
  deleteReminder: (id: string) => void;
  setMood: (mood: "calm" | "steady" | "tired") => void;
  saveDailyClosure: (winNote: string, letGoNote?: string) => void;
  /** Mark last night's "for tomorrow" note as used (added as a task) or dismissed */
  resolveCarriedNote: () => void;
  saveRhythmReflection: (note: string, feeling: "light" | "steady" | "stretched") => void;
  deleteRhythmReflection: (id: string) => void;
  updateUiDesigner: (patch: Partial<UiDesignerSettings>) => void;
  resetUiDesigner: () => void;

  // Path Actions
  promoteTrack: (id: string) => void;
  parkTrack: (id: string) => void;
  completeTrack: (id: string) => void;
  addTrack: (title: string, milestone: string, color: TrackColor, status?: "active" | "parked") => void;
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
  setMoneyCap: (amount: number, period?: "weekly" | "monthly") => void;
  setMoneyCurrency: (code: CurrencyCode) => void;
  addExpense: (label: string, amount: number, category: "Food" | "Transit" | "Bills" | "Fun") => void;
  deleteExpense: (id: string) => void;
  addStudyAssignment: (title: string, subject: string, dueInDays: number) => void;
  deleteStudyAssignment: (id: string) => void;
  addCalendarEvent: (
    title: string,
    dayOfMonth: number,
    color: TrackColor,
    dateMeta?: { year?: number; month?: number }
  ) => void;
  updateCalendarEvent: (
    id: string,
    updates: { title: string; dayOfMonth: number; color: TrackColor }
  ) => void;
  deleteCalendarEvent: (id: string) => void;
  updateMeal: (day: string, meal: string) => void;
  logPmosPeriodStart: (date: string) => void;
  removePmosPeriodStart: (date: string) => void;
  upsertPmosLog: (log: PmosDailyLog) => void;
  removePmosLog: (date: string) => void;
  setPmosExperiment: (exp: PmosExperiment | null) => void;
  setPmosEnabled: (enabled: boolean) => void;
  noteAddBarUse: () => void;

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
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  updatePassword: (newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const UntangleContext = createContext<UntangleContextValue | null>(null);

export function UntangleProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<UntangleState>(DEFAULT_STATE);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [hydrated, setHydrated] = useState(false);
  // True once this device's saved workspace is read (no network wait): gates the first real render
  const [localReady, setLocalReady] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>("today");
  const [syncStatus, setSyncStatus] = useState<"Synced" | "Saving...">("Synced");
  const [isThreadLoading, setIsThreadLoading] = useState(false);
  const [threadLoaderMessage, setThreadLoaderMessage] = useState("Sorting the noise...");
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isQuickDumpOpen, setIsQuickDumpOpen] = useState(false);
  const [isFreshStartOpen, setIsFreshStartOpen] = useState(false);
  const [undoToast, setUndoToast] = useState<{ id: number; message: string } | null>(null);
  // JSON of the last state we loaded or synced; unchanged state is never re-stamped or re-uploaded
  const syncedSnapshotRef = useRef<string | null>(null);
  // The user whose cloud workspace has been loaded; nothing is uploaded until this matches
  const reconciledUserIdRef = useRef<string | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const undoRestoreRef = useRef<(() => void) | null>(null);

  const dismissUndoToast = useCallback(() => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoRestoreRef.current = null;
    setUndoToast(null);
  }, []);

  const pushUndoToast = useCallback((message: string, restore: () => void) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoRestoreRef.current = restore;
    setUndoToast({ id: Date.now(), message });
    undoTimerRef.current = setTimeout(() => {
      undoRestoreRef.current = null;
      setUndoToast(null);
    }, 5000);
  }, []);

  const triggerUndo = useCallback(() => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    const restore = undoRestoreRef.current;
    undoRestoreRef.current = null;
    setUndoToast(null);
    trackEvent("undo_used");
    restore?.();
  }, []);

  // Hydrate from localStorage + Supabase (if configured & signed in)
  useEffect(() => {
    let active = true;
    let unsubscribeAuth: (() => void) | null = null;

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
            parsed.tasks = (parsed.tasks ?? []).filter((t) => t.status !== "done");
          }
          const sanitized = sanitizeRemoteState(parsed);
          // Older saves kept the theme inside the workspace: use it once if no device theme is set yet
          const theme = readStoredTheme() ?? (parsed.settings?.theme === "dark" ? "dark" : "light");
          const loaded = { ...sanitized, settings: { ...sanitized.settings, theme } };
          // A new-week habit reset is a real change and must be saved; otherwise mark as already saved
          const weekReset = Boolean(storedWeek && storedWeek !== currentWeek);
          syncedSnapshotRef.current = weekReset ? null : JSON.stringify(toSyncedState(loaded));
          setState(loaded);
        } else {
          const theme = readStoredTheme();
          if (theme && active) {
            setState((prev) => ({ ...prev, settings: { ...prev.settings, theme } }));
          }
        }
        if (storedWeek !== currentWeek) {
          localStorage.setItem(RITUAL_WEEK_KEY, currentWeek);
        }
        if (active) setLocalReady(true);

        const supabase = await getSupabaseBrowserClient();
        if (supabase && active) {
          const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
            if (!active) return;
            if (session?.user) {
              const nextName =
                (session.user.user_metadata?.name as string) ||
                (session.user.user_metadata?.full_name as string) ||
                session.user.email?.split("@")[0] ||
                "Friend";
              setUser({
                id: session.user.id,
                name: nextName,
                email: session.user.email || "",
                createdAt: session.user.created_at,
              });
              setState((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  name:
                    !prev.settings.name || prev.settings.name === "Alex"
                      ? nextName
                      : prev.settings.name,
                },
              }));
            } else {
              setUser(null);
            }
          });
          unsubscribeAuth = () => authSub.subscription.unsubscribe();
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
            // The cloud workspace is loaded by the reconcile effect below
            setUser(authUser);
          }
        } else {
          const savedSession = localStorage.getItem(SESSION_STORAGE_KEY);
          if (savedSession && active) {
            const parsedUser = JSON.parse(savedSession) as AuthUser;
            setUser(parsedUser);
            setState((prev) => ({
              ...prev,
              settings: {
                ...prev.settings,
                name:
                  !prev.settings.name || prev.settings.name === "Alex"
                    ? parsedUser.name
                    : prev.settings.name,
              },
            }));
          }
        }
      } catch {
        // ignore storage/network errors (offline-first fallback)
      }
      if (active) {
        setLocalReady(true);
        setHydrated(true);
      }
    };

    const id = setTimeout(() => {
      void hydrate();
    }, 0);

    return () => {
      active = false;
      clearTimeout(id);
      unsubscribeAuth?.();
    };
  }, []);

  // Whenever a user signs in (page load, password, Google), load their cloud workspace
  // BEFORE anything is uploaded, so a fresh or guest browser can never overwrite it.
  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      reconciledUserIdRef.current = null;
      return;
    }
    if (reconciledUserIdRef.current === user.id) return;

    let cancelled = false;
    const reconcile = async () => {
      try {
        const res = await fetch("/api/workspace");
        if (cancelled) return;
        if (!res.ok) return; // offline or not configured: stay local-only, upload nothing
        const data = await res.json();
        if (cancelled) return;

        const owner = localStorage.getItem(STATE_OWNER_KEY) ?? "";
        const localIsThisUsers = owner === user.id;
        const localEditedMs = Number(localStorage.getItem(STATE_UPDATED_AT_KEY) || "0");
        const remoteUpdatedMs = data?.updatedAt ? Date.parse(data.updatedAt) : 0;

        // Cloud wins unless this browser holds newer edits made by the same user
        const useRemote =
          Boolean(data?.state) && (!localIsThisUsers || remoteUpdatedMs >= localEditedMs);

        if (useRemote) {
          const remote = sanitizeRemoteState(data.state as UntangleState);
          const currentWeek = getCurrentWeekKey();
          const remoteFromEarlierWeek =
            remoteUpdatedMs > 0 && getCurrentWeekKey(new Date(remoteUpdatedMs)) !== currentWeek;
          if (remoteFromEarlierWeek) {
            remote.habits = (remote.habits ?? []).map((h) => ({
              ...h,
              totalDays: h.totalDays ?? h.weeklyLog.filter(Boolean).length,
              weeklyLog: [false, false, false, false, false, false, false],
            }));
            remote.tasks = (remote.tasks ?? []).filter((t) => t.status !== "done");
          }
          const name =
            !remote.settings?.name || remote.settings.name === "Alex"
              ? user.name
              : remote.settings.name;
          const next = { ...remote, settings: { ...remote.settings, name } };
          const nextJson = JSON.stringify(toSyncedState(next));
          const localJson = localStorage.getItem(STORAGE_KEY);
          if (localJson && localJson !== nextJson) {
            localStorage.setItem(
              STATE_BACKUP_KEY,
              JSON.stringify({ savedAt: new Date().toISOString(), owner, state: JSON.parse(localJson) })
            );
          }
          syncedSnapshotRef.current = remoteFromEarlierWeek ? null : nextJson;
          localStorage.setItem(STORAGE_KEY, nextJson);
          localStorage.setItem(STATE_UPDATED_AT_KEY, String(remoteUpdatedMs));
          // Keep this device's theme; the cloud copy's theme is ignored
          setState((prev) => ({ ...next, settings: { ...next.settings, theme: prev.settings.theme } }));
        } else {
          // No cloud copy yet, or this browser has newer edits by this user: upload them
          syncedSnapshotRef.current = null;
        }
        localStorage.setItem(STATE_OWNER_KEY, user.id);
        reconciledUserIdRef.current = user.id;
        if (!useRemote) setState((prev) => ({ ...prev })); // trigger the upload below
      } catch {
        // network error: keep local data, upload nothing until a later successful load
      }
    };
    void reconcile();
    return () => {
      cancelled = true;
    };
  }, [hydrated, user]);

  useEffect(() => {
    const root = document.documentElement;
    const ui = state.settings.uiDesigner;

    const buttonStyle = ui?.buttonStyle ?? "matte";
    root.setAttribute("data-ui-style", buttonStyle);

    const glassIntensity = ui?.glassIntensity ?? 65;
    root.style.setProperty("--glass-blur", `${Math.round(4 + (glassIntensity / 100) * 10)}px`);
    root.style.setProperty("--glass-opacity", `${(0.06 + (glassIntensity / 100) * 0.16).toFixed(2)}`);

    const radiusMap = {
      soft: { panel: "18px", menu: "14px", card: "12px", control: "10px" },
      default: { panel: "24px", menu: "18px", card: "16px", control: "12px" },
      pillowy: { panel: "30px", menu: "22px", card: "20px", control: "16px" },
    }[ui?.cornerRadius ?? "default"];
    root.style.setProperty("--radius-panel", radiusMap.panel);
    root.style.setProperty("--radius-menu", radiusMap.menu);
    root.style.setProperty("--radius-card", radiusMap.card);
    root.style.setProperty("--radius-control", radiusMap.control);

    // Palettes set every color token in CSS (light + dark, contrast-checked).
    // Clear inline colors left by the old custom color pickers.
    for (const prop of ["--accent-terracotta", "--accent-sage", "--bg-canvas", "--bg-surface"]) {
      root.style.removeProperty(prop);
    }
    const paletteId = isPaletteId(ui?.paletteId) ? ui.paletteId : DEFAULT_PALETTE;
    root.setAttribute("data-palette", paletteId);
    try {
      localStorage.setItem(PALETTE_STORAGE_KEY, paletteId);
    } catch {
      // ignore
    }
  }, [state.settings.uiDesigner]);

  // Persist locally (offline-first, immediate) & sync to Supabase (debounced + keepalive)
  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.setAttribute("data-theme", state.settings.theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, state.settings.theme);
    } catch {
      // ignore
    }

    const syncedState = toSyncedState(state);
    const json = JSON.stringify(syncedState);
    // Unchanged since the last load/sync: nothing to save or upload
    if (json === syncedSnapshotRef.current) return;

    // Only the user's own edits (as a guest, or after their cloud copy is loaded) count as "newer"
    const reconciled = Boolean(user && reconciledUserIdRef.current === user.id);
    try {
      localStorage.setItem(STORAGE_KEY, json);
      if (!user || reconciled) localStorage.setItem(STATE_UPDATED_AT_KEY, String(Date.now()));
      if (!user) localStorage.setItem(STATE_OWNER_KEY, "");
    } catch {
      // ignore
    }

    // Only upload once this user's cloud workspace has been loaded and compared
    if (!reconciled) return;

    const t = setTimeout(() => {
      if (!isSupabaseConfigured()) return;
      setSyncStatus("Saving...");
      fetch("/api/workspace", {
        method: "PUT",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state: syncedState }),
      })
        .then(async (res) => {
          if (!res.ok) return;
          syncedSnapshotRef.current = json;
          const data = await res.json().catch(() => null);
          const serverMs = data?.updatedAt ? Date.parse(data.updatedAt) : NaN;
          if (!Number.isNaN(serverMs)) {
            localStorage.setItem(STATE_UPDATED_AT_KEY, String(serverMs));
          }
        })
        .catch(() => undefined)
        .finally(() => setSyncStatus("Synced"));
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
      playFeedback("toggle");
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
    playFeedback("toggle");
    const defaultLevel = mode === "low" ? 20 : mode === "mid" ? 55 : 90;
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, energyMode: mode, energyLevel: defaultLevel },
    }));
  }, []);

  const setEnergyLevel = useCallback((level: number) => {
    const clamped = Math.round(Math.min(100, Math.max(0, level)));
    const nextMode: EnergyMode = clamped <= 33 ? "low" : clamped <= 66 ? "mid" : "high";
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, energyLevel: clamped, energyMode: nextMode },
    }));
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

  const toggleTaskStatus = useCallback(
    (id: string) => {
      const target = state.tasks.find((t) => t.id === id);
      if (target) {
        playFeedback(target.status === "done" ? "uncheck" : "check");
      }
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === id ? { ...t, status: t.status === "done" ? "todo" : "done" } : t
        ),
      }));
    },
    [state.tasks]
  );

  const toggleTaskAnchor = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      if (!target) return prev;
      const updated = { ...target, isAnchor: !target.isAnchor };
      const rest = prev.tasks.filter((t) => t.id !== id);
      // Starring a task adds it to the end of the priority list (lowest rank)
      return {
        ...prev,
        tasks: updated.isAnchor ? [...rest, updated] : prev.tasks.map((t) => (t.id === id ? updated : t)),
      };
    });
  }, []);

  const moveTaskTimeBlock = useCallback((id: string, timeBlock: TimeBlock) => {
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      if (!target || target.timeBlock === timeBlock) return prev;
      return {
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, timeBlock } : t)),
      };
    });
  }, []);

  const updateSubtasks = useCallback(
    (taskId: string, fn: (subs: NonNullable<Task["subtasks"]>) => NonNullable<Task["subtasks"]>) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, subtasks: fn(t.subtasks ?? []) } : t)),
      }));
    },
    []
  );

  const addSubtask = useCallback(
    (taskId: string, title: string) => {
      const clean = title.trim();
      if (!clean) return;
      updateSubtasks(taskId, (subs) => [
        ...subs,
        { id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title: clean, done: false },
      ]);
    },
    [updateSubtasks]
  );

  const toggleSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      playFeedback("toggle");
      updateSubtasks(taskId, (subs) => subs.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s)));
    },
    [updateSubtasks]
  );

  const deleteSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      updateSubtasks(taskId, (subs) => subs.filter((s) => s.id !== subtaskId));
    },
    [updateSubtasks]
  );

  const reorderTask = useCallback((dragId: string, targetId: string) => {
    if (!dragId || !targetId || dragId === targetId) return;
    setState((prev) => {
      const fromIndex = prev.tasks.findIndex((t) => t.id === dragId);
      const toIndex = prev.tasks.findIndex((t) => t.id === targetId);
      if (fromIndex === -1 || toIndex === -1) return prev;
      const next = [...prev.tasks];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return { ...prev, tasks: next };
    });
  }, []);

  const deleteTask = useCallback(
    (id: string) => {
      playFeedback("delete");
      setState((prev) => {
        const target = prev.tasks.find((t) => t.id === id);
        if (target) {
          pushUndoToast("Task deleted", () =>
            setState((curr) => ({ ...curr, tasks: [...curr.tasks, target] }))
          );
        }
        return {
          ...prev,
          tasks: prev.tasks.filter((t) => t.id !== id),
        };
      });
    },
    [pushUndoToast]
  );

  const addTask = useCallback(
    (
      title: string,
      opts?: { isAnchor?: boolean; timeBlock?: TimeBlock; trackId?: string; timestamp?: string }
    ) => {
      const clean = title.trim();
      if (!clean) return undefined;
      playFeedback("add");
      const newTask: Task = {
        id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: clean,
        isAnchor: opts?.isAnchor ?? false,
        timeBlock: opts?.timeBlock ?? "morning",
        trackId: opts?.trackId,
        timestamp: opts?.timestamp,
        status: "todo",
        dayIndex: state.settings.selectedDayIndex,
      };
      // A new priority goes to the end of the priority list (lowest rank); other tasks go first
      setState((prev) => ({
        ...prev,
        tasks: newTask.isAnchor ? [...prev.tasks, newTask] : [newTask, ...prev.tasks],
      }));
      return newTask.id;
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

  const letGoYesterdayTask = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.tasks.find((t) => t.id === id);
        if (target) {
          pushUndoToast("Task removed", () =>
            setState((curr) => ({ ...curr, tasks: [...curr.tasks, target] }))
          );
        }
        return { ...prev, tasks: prev.tasks.filter((t) => t.id !== id) };
      });
    },
    [pushUndoToast]
  );

  const rollOverRemainingToday = useCallback(() => {
    const day = state.settings.selectedDayIndex;
    const open = state.tasks.filter((t) => t.status === "todo" && t.dayIndex === day);
    if (open.length === 0) return 0;
    const openIds = new Set(open.map((t) => t.id));

    if (day === 6) {
      // Sunday is the last day of the planner week: save open tasks as one Dump note
      // (moving them to "day 0" would put them on a Monday that is already past)
      const noteId = `d-rollover-${Date.now()}`;
      const note: DumpNote = {
        id: noteId,
        title: "Not done on Sunday",
        content: open.map((t) => t.title).join("\n"),
        folder: "unsorted",
        tags: [],
        createdAt: "Just now",
        triaged: false,
      };
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => !openIds.has(t.id)),
        dumpNotes: [note, ...prev.dumpNotes],
      }));
      pushUndoToast(`Saved ${open.length} ${open.length === 1 ? "task" : "tasks"} to Dump`, () =>
        setState((curr) => ({
          ...curr,
          tasks: [...curr.tasks, ...open],
          dumpNotes: curr.dumpNotes.filter((n) => n.id !== noteId),
        }))
      );
      return open.length;
    }

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (openIds.has(t.id) ? { ...t, dayIndex: day + 1 } : t)),
    }));
    pushUndoToast(`Moved ${open.length} ${open.length === 1 ? "task" : "tasks"} to the next day`, () =>
      setState((curr) => ({
        ...curr,
        tasks: curr.tasks.map((t) => (openIds.has(t.id) ? { ...t, dayIndex: day } : t)),
      }))
    );
    return open.length;
  }, [state.settings.selectedDayIndex, state.tasks, pushUndoToast]);

  const toggleHabitDay = useCallback(
    (habitId: string, dayIdx: number) => {
      const target = state.habits.find((h) => h.id === habitId);
      if (target) {
        playFeedback(target.weeklyLog[dayIdx] ? "uncheck" : "check");
      }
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
    },
    [state.habits]
  );

  const addHabit = useCallback(
    (title: string, opts?: { cue?: string; color?: TrackColor; showInLowEnergy?: boolean }) => {
      const clean = title.trim();
      if (!clean) return;
      playFeedback("add");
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

  const updateHabit = useCallback(
    (
      habitId: string,
      updates: { title: string; cue?: string; color?: TrackColor; showInLowEnergy?: boolean }
    ) => {
      const clean = updates.title.trim();
      if (!clean) return;
      setState((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === habitId
            ? {
                ...h,
                title: clean,
                cue: updates.cue?.trim() || undefined,
                color: updates.color ?? h.color,
                showInLowEnergy: updates.showInLowEnergy ?? h.showInLowEnergy,
              }
            : h
        ),
      }));
    },
    []
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      playFeedback("delete");
      setState((prev) => {
        const target = prev.habits.find((h) => h.id === habitId);
        if (target) {
          pushUndoToast("Habit deleted", () =>
            setState((curr) => ({ ...curr, habits: [...curr.habits, target] }))
          );
        }
        return {
          ...prev,
          habits: prev.habits.filter((h) => h.id !== habitId),
        };
      });
    },
    [pushUndoToast]
  );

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

  const deleteReminder = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.reminders.find((r) => r.id === id);
        if (target) {
          pushUndoToast("Reminder removed", () =>
            setState((curr) => ({ ...curr, reminders: [...curr.reminders, target] }))
          );
        }
        return {
          ...prev,
          reminders: prev.reminders.filter((r) => r.id !== id),
        };
      });
    },
    [pushUndoToast]
  );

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

  const resolveCarriedNote = useCallback(() => {
    setState((prev) =>
      prev.dailyClosure
        ? { ...prev, dailyClosure: { ...prev.dailyClosure, carriedOver: true } }
        : prev
    );
  }, []);

  const saveRhythmReflection = useCallback(
    (note: string, feeling: "light" | "steady" | "stretched") => {
      const cleanNote = note.trim();
      if (!cleanNote) return;
      const weekKey = getCurrentWeekKey();
      const entry = {
        id: `ref-${Date.now()}`,
        weekKey,
        note: cleanNote,
        feeling,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        rhythmReflection: {
          weekKey,
          note: cleanNote,
          feeling,
        },
        rhythmReflections: [entry, ...(prev.rhythmReflections ?? [])],
      }));
    },
    []
  );

  const deleteRhythmReflection = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      rhythmReflections: (prev.rhythmReflections ?? []).filter((r) => r.id !== id),
    }));
  }, []);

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
    playFeedback("celebrate");
    setState((prev) => ({
      ...prev,
      tracks: prev.tracks.map((tr) =>
        tr.id === id ? { ...tr, status: "completed", progress: 100 } : tr
      ),
    }));
  }, []);

  const addTrack = useCallback(
    (title: string, milestone: string, color: TrackColor, status: "active" | "parked" = "active") => {
      const clean = title.trim();
      if (!clean) return;
      playFeedback("add");
      const newTrack: Track = {
        id: `tr-${Date.now()}`,
        title: clean,
        status,
        milestone: milestone.trim() || "First small milestone",
        progress: 10,
        color,
        steps: [],
      };
      setState((prev) => ({ ...prev, tracks: [newTrack, ...prev.tracks] }));
    },
    []
  );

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

  const deleteTrack = useCallback(
    (id: string) => {
      playFeedback("delete");
      setState((prev) => {
        const target = prev.tracks.find((tr) => tr.id === id);
        if (target) {
          const prevStatus = target.status;
          pushUndoToast("Project moved to Deleted", () =>
            setState((curr) => ({
              ...curr,
              tracks: curr.tracks.map((tr) =>
                tr.id === id ? { ...tr, status: prevStatus } : tr
              ),
            }))
          );
        }
        return {
          ...prev,
          tracks: prev.tracks.map((tr) =>
            tr.id === id ? { ...tr, status: "deleted" } : tr
          ),
        };
      });
    },
    [pushUndoToast]
  );

  const permanentlyDeleteTrack = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tracks: prev.tracks.filter((tr) => tr.id !== id),
    }));
  }, []);

  const addTrackStep = useCallback((trackId: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    playFeedback("add");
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
    const track = state.tracks.find((tr) => tr.id === trackId);
    if (track) {
      const snapshot = track.steps;
      const progressBefore = track.progress;
      pushUndoToast("Step deleted", () =>
        setState((curr) => ({
          ...curr,
          tracks: curr.tracks.map((tr) =>
            tr.id === trackId ? { ...tr, steps: snapshot, progress: progressBefore } : tr
          ),
        }))
      );
    }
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
  }, [state.tracks, pushUndoToast]);

  const toggleTrackStep = useCallback(
    (trackId: string, stepId: string) => {
      const track = state.tracks.find((tr) => tr.id === trackId);
      const step = track?.steps.find((s) => s.id === stepId);
      if (step) {
        playFeedback(step.done ? "uncheck" : "check");
      }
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
    },
    [state.tracks]
  );

  const addWeeklyReset = useCallback((drainedNote: string, winNote: string) => {
    playFeedback("celebrate");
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

  const deleteDumpNote = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.dumpNotes.find((n) => n.id === id);
        if (target) {
          pushUndoToast("Note deleted", () =>
            setState((curr) => ({ ...curr, dumpNotes: [target, ...curr.dumpNotes] }))
          );
        }
        return {
          ...prev,
          dumpNotes: prev.dumpNotes.filter((n) => n.id !== id),
        };
      });
    },
    [pushUndoToast]
  );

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
    playFeedback("toggle");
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
          return { ok: false, error: "This file is not a pack. A pack file must have a title and blocks." };
        }
        const validColors: TrackColor[] = [
          "terracotta",
          "sage",
          "ochre",
          "slate",
          "lavender",
          "rose",
          "teal",
        ];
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
        return { ok: false, error: "We cannot read this file. Use a .json pack file." };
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

  const setMoneyCap = useCallback(
    (amount: number, period?: "weekly" | "monthly") => {
      const clean = Math.max(0, Math.round((Number.isFinite(amount) ? amount : 0) * 100) / 100);
      setState((prev) => ({
        ...prev,
        packData: {
          ...prev.packData,
          weeklyBudget: clean,
          budgetPeriod: period ?? prev.packData.budgetPeriod ?? "weekly",
        },
      }));
    },
    []
  );

  const setMoneyCurrency = useCallback((code: CurrencyCode) => {
    if (!isCurrencyCode(code)) return;
    setState((prev) => ({ ...prev, packData: { ...prev.packData, currency: code } }));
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
    const target = state.packData.expenses.find((e) => e.id === id);
    if (target) {
      pushUndoToast("Expense deleted", () =>
        setState((curr) => ({
          ...curr,
          packData: { ...curr.packData, expenses: [target, ...curr.packData.expenses] },
        }))
      );
    }
    setState((prev) => ({
      ...prev,
      packData: {
        ...prev.packData,
        expenses: prev.packData.expenses.filter((e) => e.id !== id),
      },
    }));
  }, [state.packData.expenses, pushUndoToast]);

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
    const target = state.packData.studyAssignments.find((a) => a.id === id);
    if (target) {
      pushUndoToast("Due date deleted", () =>
        setState((curr) => ({
          ...curr,
          packData: {
            ...curr.packData,
            studyAssignments: [...curr.packData.studyAssignments, target],
          },
        }))
      );
    }
    setState((prev) => ({
      ...prev,
      packData: {
        ...prev.packData,
        studyAssignments: prev.packData.studyAssignments.filter((a) => a.id !== id),
      },
    }));
  }, [state.packData.studyAssignments, pushUndoToast]);

  const addCalendarEvent = useCallback(
    (
      title: string,
      dayOfMonth: number,
      color: TrackColor,
      dateMeta?: { year?: number; month?: number }
    ) => {
      if (!title.trim()) return;
      playFeedback("add");
      setState((prev) => ({
        ...prev,
        calendarEvents: [
          ...prev.calendarEvents,
          {
            id: `c-${Date.now()}`,
            title: title.trim(),
            dayOfMonth,
            color,
            ...(dateMeta?.year !== undefined ? { year: dateMeta.year } : {}),
            ...(dateMeta?.month !== undefined ? { month: dateMeta.month } : {}),
          },
        ],
      }));
    },
    []
  );

  const updateCalendarEvent = useCallback(
    (id: string, updates: { title: string; dayOfMonth: number; color: TrackColor }) => {
      const clean = updates.title.trim();
      if (!clean) return;
      const clampedDay = Math.min(31, Math.max(1, Math.round(updates.dayOfMonth)));
      setState((prev) => ({
        ...prev,
        calendarEvents: prev.calendarEvents.map((ev) =>
          ev.id === id
            ? { ...ev, title: clean, dayOfMonth: clampedDay, color: updates.color }
            : ev
        ),
      }));
    },
    []
  );

  const deleteCalendarEvent = useCallback(
    (id: string) => {
      playFeedback("delete");
      setState((prev) => {
        const target = prev.calendarEvents.find((e) => e.id === id);
        if (target) {
          pushUndoToast("Event removed", () =>
            setState((curr) => ({
              ...curr,
              calendarEvents: [...curr.calendarEvents, target],
            }))
          );
        }
        return {
          ...prev,
          calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
        };
      });
    },
    [pushUndoToast]
  );

  const updateMeal = useCallback((day: string, meal: string) => {
    setState((prev) => ({
      ...prev,
      packData: {
        ...prev.packData,
        mealsByDay: { ...prev.packData.mealsByDay, [day]: meal },
      },
    }));
  }, []);

  const noteAddBarUse = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, addBarUses: (prev.settings.addBarUses ?? 0) + 1 },
    }));
  }, []);

  const setPmosEnabled = useCallback((enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      packData: { ...prev.packData, pmosEnabled: enabled },
    }));
  }, []);

  const logPmosPeriodStart = useCallback((date: string) => {
    if (!date) return;
    setState((prev) => {
      const existing = prev.packData.pmosPeriodStarts ?? [];
      if (existing.includes(date)) return prev;
      const next = [...existing, date].sort();
      return {
        ...prev,
        packData: { ...prev.packData, pmosPeriodStarts: next },
      };
    });
  }, []);

  const removePmosPeriodStart = useCallback((date: string) => {
    pushUndoToast("Period start date removed", () =>
      setState((curr) => ({
        ...curr,
        packData: {
          ...curr.packData,
          pmosPeriodStarts: [...(curr.packData.pmosPeriodStarts ?? []), date].sort(),
        },
      }))
    );
    setState((prev) => ({
      ...prev,
      packData: {
        ...prev.packData,
        pmosPeriodStarts: (prev.packData.pmosPeriodStarts ?? []).filter((d) => d !== date),
      },
    }));
  }, [pushUndoToast]);

  const upsertPmosLog = useCallback((log: PmosDailyLog) => {
    playFeedback("celebrate");
    setState((prev) => {
      const existing = prev.packData.pmosLogs ?? [];
      const filtered = existing.filter((l) => l.date !== log.date);
      const next = [...filtered, log].sort((a, b) => a.date.localeCompare(b.date));
      return {
        ...prev,
        packData: { ...prev.packData, pmosLogs: next },
      };
    });
  }, []);

  const removePmosLog = useCallback(
    (date: string) => {
      setState((prev) => {
        const target = (prev.packData.pmosLogs ?? []).find((l) => l.date === date);
        if (target) {
          pushUndoToast("Check-in removed", () =>
            setState((curr) => ({
              ...curr,
              packData: {
                ...curr.packData,
                pmosLogs: [...(curr.packData.pmosLogs ?? []), target].sort((a, b) =>
                  a.date.localeCompare(b.date)
                ),
              },
            }))
          );
        }
        return {
          ...prev,
          packData: {
            ...prev.packData,
            pmosLogs: (prev.packData.pmosLogs ?? []).filter((l) => l.date !== date),
          },
        };
      });
    },
    [pushUndoToast]
  );

  const setPmosExperiment = useCallback((exp: PmosExperiment | null) => {
    setState((prev) => ({
      ...prev,
      packData: { ...prev.packData, pmosExperiment: exp },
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

      const blocks: TimeBlock[] = ["morning", "afternoon", "evening"];
      const newAnchors: Task[] = anchorTitles
        .filter((a) => a.trim())
        .map((title, idx) => ({
          id: `t-onb-${idx}-${Date.now()}`,
          title: title.trim(),
          isAnchor: true,
          timeBlock: blocks[idx % 3],
          status: "todo",
          // Save on today (Mon = 0), not always Monday, so Today shows them right after setup
          dayIndex: (new Date().getDay() + 6) % 7,
        }));

      // The setup screen promises: "We save all other tasks as notes in the Dump tab."
      const leftovers = leftoverLines.map((l) => l.trim()).filter(Boolean);
      const leftoverNote: DumpNote | null =
        leftovers.length > 0
          ? {
              id: `d-onb-${Date.now()}`,
              title: "Tasks from setup",
              content: leftovers.join("\n"),
              folder: "unsorted",
              tags: [],
              createdAt: "Just now",
              triaged: false,
            }
          : null;

      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          name: name.trim() || prev.settings.name,
          hasCompletedOnboarding: true,
          selectedDayIndex: (new Date().getDay() + 6) % 7,
        },
        tracks: newTracks.length > 0 ? [...newTracks, ...prev.tracks] : prev.tracks,
        tasks: newAnchors.length > 0 ? newAnchors : prev.tasks,
        dumpNotes: leftoverNote ? [leftoverNote, ...prev.dumpNotes] : prev.dumpNotes,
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
        return { ok: false, error: "Type your email and password." };
      }

      const tryLocalLogin = (): { ok: boolean; error?: string; notFound?: boolean } => {
        try {
          const rawUsers = localStorage.getItem(USERS_STORAGE_KEY);
          const users: StoredUserRecord[] = rawUsers ? JSON.parse(rawUsers) : [];
          const found = users.find((u) => u.email.toLowerCase() === cleanEmail);
          if (!found) {
            return { ok: false, notFound: true };
          }
          if (found.password !== password) {
            return { ok: false, error: "The password is not correct. Try again, or reset your password." };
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
          return { ok: false, error: "We cannot log you in now. Check your internet connection and try again." };
        }
      };

      const supabase = await getSupabaseBrowserClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (!error && data.user) {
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
          return { ok: true };
        }

        const msg = error?.message || "";
        if (msg.toLowerCase().includes("email not confirmed")) {
          return {
            ok: false,
            error: "Open the link in the email that we sent you. Then log in.",
          };
        }

        // Fall back to any legacy local-first account created before Supabase was enabled
        const localRes = tryLocalLogin();
        if (localRes.ok || localRes.error) {
          return { ok: localRes.ok, error: localRes.error };
        }

        if (msg.toLowerCase().includes("invalid login credentials")) {
          return {
            ok: false,
            error:
              "The email or password is not correct. If you made your account with Google, select Continue with Google.",
          };
        }
        // Do not show raw service messages to the user
        return { ok: false, error: "We cannot log you in now. Check your internet connection and try again." };
      }

      const localRes = tryLocalLogin();
      if (localRes.notFound) {
        return {
          ok: false,
          error:
            "No local account found on this browser. Sign up below—or if you use Supabase, restart the dev server so .env.local loads.",
        };
      }
      return { ok: localRes.ok, error: localRes.error };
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
        return { ok: false, error: "Type your name." };
      }
      if (!cleanEmail || !cleanEmail.includes("@")) {
        return { ok: false, error: "Type a full email address, for example: name@mail.com." };
      }
      if (password.length < 6) {
        return { ok: false, error: "Use a password with 6 or more characters." };
      }

      const supabase = await getSupabaseBrowserClient();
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
            ...DEFAULT_STATE,
            settings: {
              ...DEFAULT_STATE.settings,
              name: cleanName,
              theme: prev.settings.theme,
            },
          }));
        }
        return { ok: true };
      }

      // Local-first fallback when Supabase env vars are not set yet
      try {
        const rawUsers = localStorage.getItem(USERS_STORAGE_KEY);
        const users: StoredUserRecord[] = rawUsers ? JSON.parse(rawUsers) : [];
        if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
          return { ok: false, error: "An account with this email exists. Log in instead." };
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
          ...DEFAULT_STATE,
          settings: {
            ...DEFAULT_STATE.settings,
            name: cleanName,
            theme: prev.settings.theme,
          },
        }));
        return { ok: true };
      } catch {
        return { ok: false, error: "We cannot make your account now. Check your internet connection and try again." };
      }
    },
    []
  );

  const loginWithGoogle = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    const supabase = await getSupabaseBrowserClient();
    if (!supabase) {
      return {
        ok: false,
        error: "Log in with Google is not available now. Use your email and password.",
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

  const requestPasswordReset = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes("@")) {
        return { ok: false, error: "Type a full email address, for example: name@mail.com." };
      }

      const supabase = await getSupabaseBrowserClient();
      if (!supabase) {
        return {
          ok: false,
          error: "Password reset is not available now. Your tasks are safe on this device.",
        };
      }

      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo:
          typeof window !== "undefined"
            ? `${window.location.origin}/auth/callback?next=/reset-password`
            : undefined,
      });

      if (error) {
        return { ok: false, error: error.message };
      }
      return { ok: true };
    },
    []
  );

  const updatePassword = useCallback(
    async (newPassword: string): Promise<{ ok: boolean; error?: string }> => {
      if (newPassword.length < 6) {
        return { ok: false, error: "Use a password with 6 or more characters." };
      }

      const supabase = await getSupabaseBrowserClient();
      if (supabase) {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) {
          return { ok: false, error: error.message };
        }
        return { ok: true };
      }

      return {
        ok: false,
        error: "This reset link is old or used. Ask for a new reset link.",
      };
    },
    []
  );

  const logout = useCallback(async () => {
    const supabase = await getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut().catch(() => undefined);
    }
    setUser(null);
    setState((prev) => ({
      ...DEFAULT_STATE,
      settings: {
        ...DEFAULT_STATE.settings,
        theme: prev.settings.theme,
      },
    }));
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const updateUiDesigner = useCallback((patch: Partial<UiDesignerSettings>) => {
    setState((prev) => {
      const current: UiDesignerSettings = prev.settings.uiDesigner ?? {
        buttonStyle: "matte",
        cornerRadius: "default",
        glassIntensity: 65,
      };
      return {
        ...prev,
        settings: {
          ...prev.settings,
          uiDesigner: { ...current, ...patch },
        },
      };
    });
  }, []);

  const resetUiDesigner = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        uiDesigner: {
          paletteId: DEFAULT_PALETTE,
          buttonStyle: "matte",
          cornerRadius: "default",
          glassIntensity: 65,
        },
      },
    }));
  }, []);

  return (
    <UntangleContext.Provider
      value={{
        state,
        localReady,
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
        undoToast,
        triggerUndo,
        dismissUndoToast,
        toggleTheme,
        cycleEnergyMode,
        setEnergyMode,
        setEnergyLevel,
        setSelectedDayIndex,
        toggleTimestamps,
        toggleTaskStatus,
        toggleTaskAnchor,
        moveTaskTimeBlock,
        reorderTask,
        addSubtask,
        toggleSubtask,
        deleteSubtask,
        deleteTask,
        addTask,
        bringYesterdayTaskForward,
        letGoYesterdayTask,
        rollOverRemainingToday,
        toggleHabitDay,
        addHabit,
        updateHabit,
        deleteHabit,
        toggleHabitToday,
        toggleReminder,
        addReminder,
        deleteReminder,
        setMood,
        saveDailyClosure,
        resolveCarriedNote,
        saveRhythmReflection,
        deleteRhythmReflection,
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
        setMoneyCap,
        setMoneyCurrency,
        addExpense,
        deleteExpense,
        addStudyAssignment,
        deleteStudyAssignment,
        addCalendarEvent,
        updateCalendarEvent,
        deleteCalendarEvent,
        updateMeal,
        logPmosPeriodStart,
        setPmosEnabled,
        noteAddBarUse,
        removePmosPeriodStart,
        upsertPmosLog,
        removePmosLog,
        setPmosExperiment,
        completeOnboarding,
        skipOnboarding,
        reopenOnboarding,
        performFreshStart,
        updateUiDesigner,
        resetUiDesigner,
        user,
        login,
        signup,
        loginWithGoogle,
        requestPasswordReset,
        updatePassword,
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
