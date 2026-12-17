export type ThemeMode = "light" | "dark";
export type EnergyMode = "low" | "mid" | "high";
export type NavTab = "today" | "rhythm" | "path" | "dump" | "calendar" | "packs";
export type TimeBlock = "morning" | "afternoon" | "evening";
export type TrackColor =
  | "terracotta"
  | "sage"
  | "ochre"
  | "slate"
  | "lavender"
  | "rose"
  | "teal";

export const TRACK_COLORS: TrackColor[] = [
  "terracotta",
  "sage",
  "ochre",
  "slate",
];
export type PackId = "study" | "money" | "meals" | "cycling" | "pmos";

export type PmosFlow = "none" | "spotting" | "light" | "medium" | "heavy";
export type PmosCravings = "none" | "mild" | "strong";
export type PmosMoodTag =
  | "calm"
  | "overwhelmed"
  | "anxious"
  | "irritable"
  | "foggy"
  | "rested";
export type PmosSymptom =
  | "bloating"
  | "cramps"
  | "acne"
  | "hair_shedding"
  | "fatigue"
  | "headache";
export type PmosCareCheck =
  | "protein_breakfast"
  | "post_meal_walk"
  | "meds_supplements"
  | "hydrated";

export interface PmosDailyLog {
  date: string; // YYYY-MM-DD
  flow: PmosFlow;
  energy: 1 | 2 | 3 | 4 | 5;
  cravings: PmosCravings;
  moodTags: PmosMoodTag[];
  symptoms: PmosSymptom[];
  careChecks: PmosCareCheck[];
  note?: string;
}

export interface PmosExperiment {
  title: string;
  startDate: string; // YYYY-MM-DD
  targetWeeks: number;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface Track {
  id: string;
  title: string;
  status: "active" | "parked" | "completed" | "deleted";
  milestone: string;
  progress: number; // 0-100
  color: TrackColor;
  steps: { id: string; title: string; done: boolean }[];
}

export interface Task {
  id: string;
  title: string;
  isAnchor: boolean;
  timeBlock: TimeBlock;
  timestamp?: string;
  trackId?: string;
  status: "todo" | "done" | "yesterday";
  dayIndex: number; // 0 (Mon) - 6 (Sun)
  /** Small steps under a priority (like subtasks on a board card). */
  subtasks?: Subtask[];
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface DumpNote {
  id: string;
  title: string;
  content: string;
  folder: "unsorted" | "pinned" | "archive";
  tags: string[];
  createdAt: string;
  triaged: boolean;
}

export interface Habit {
  id: string;
  title: string;
  weeklyLog: boolean[]; // length 7 (Mon-Sun)
  showInLowEnergy: boolean;
  cue?: string;
  color?: TrackColor;
  completedDates?: string[]; // YYYY-MM-DD
  totalDays?: number;
}

export interface ReminderItem {
  id: string;
  title: string;
  done: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  dayOfMonth: number;
  /** 4-digit year; defaults to 2026 for legacy events */
  year?: number;
  /** 0-indexed month (0 = Jan, 11 = Dec); defaults to 11 for legacy events */
  month?: number;
  color: TrackColor;
  isHighlight?: boolean;
}

export interface ExpenseEntry {
  id: string;
  label: string;
  amount: number;
  category: "Food" | "Transit" | "Bills" | "Fun";
  date: string;
}

export interface CycleDay {
  day: string;
  focus: string;
  detail: string;
}

export type CustomPackBlock =
  | {
      id: string;
      type: "checklist";
      title: string;
      items: { id: string; label: string; done: boolean }[];
    }
  | {
      id: string;
      type: "rotation";
      title: string;
      days: { day: string; focus: string }[];
    }
  | {
      id: string;
      type: "countdown";
      title: string;
      items: { id: string; label: string; daysLeft: number }[];
    }
  | {
      id: string;
      type: "notes";
      title: string;
      content: string;
    };

export interface CustomPack {
  id: string;
  title: string;
  description: string;
  color: TrackColor;
  author?: string;
  enabled: boolean;
  blocks: CustomPackBlock[];
}

export interface WeeklyResetEntry {
  id: string;
  weekLabel: string;
  drainedNote: string;
  winNote: string;
  createdAt: string;
}

export interface UiDesignerSettings {
  /** Color palette id (see src/lib/palettes.ts). */
  paletteId?: "volt" | "butter" | "glacier" | "matcha" | "apricot";
  /** @deprecated old preset id; replaced by paletteId */
  presetId?: string;
  buttonStyle: "liquid-glass" | "matte" | "crisp";
  /** @deprecated custom colors are no longer applied; palettes keep contrast safe */
  primaryAccent?: string;
  /** @deprecated */
  secondaryAccent?: string;
  /** @deprecated */
  canvasColor?: string;
  /** @deprecated */
  surfaceColor?: string;
  cornerRadius: "soft" | "default" | "pillowy";
  glassIntensity: number; // 0..100
}

export interface UserSettings {
  name: string;
  theme: ThemeMode;
  energyMode: EnergyMode;
  energyLevel?: number; // 0..100 continuous energy counter
  activePacks: PackId[];
  unlockedCalendar: boolean;
  unlockedPacks: boolean;
  showTimestamps: boolean;
  hasCompletedOnboarding: boolean;
  selectedDayIndex: number; // 0..6
  addBarUses?: number; // times the Today add bar was used; hides the tip after 3
  uiDesigner?: UiDesignerSettings;
}

export interface RhythmReflection {
  id: string;
  weekKey: string;
  note: string;
  feeling: "light" | "steady" | "stretched";
  createdAt: string;
}

export interface UntangleState {
  settings: UserSettings;
  tracks: Track[];
  tasks: Task[];
  dumpNotes: DumpNote[];
  habits: Habit[];
  reminders: ReminderItem[];
  calendarEvents: CalendarEvent[];
  weeklyResets: WeeklyResetEntry[];
  quickTrackers: {
    mood: "calm" | "steady" | "tired" | "";
  };
  dailyClosure?: {
    date: string;
    winNote: string;
    letGoNote?: string;
    /** The "for tomorrow" note was added as a task or dismissed on a later day */
    carriedOver?: boolean;
  };
  rhythmReflection?: {
    weekKey: string;
    note: string;
    feeling: "light" | "steady" | "stretched";
  };
  rhythmReflections?: RhythmReflection[];
  customPacks?: CustomPack[];
  packData: {
    weeklyBudget: number;
    budgetPeriod?: "weekly" | "monthly";
    /** ISO 4217 code for how money amounts are shown (no conversion). Default USD. */
    currency?: string;
    expenses: ExpenseEntry[];
    studyAssignments: { id: string; title: string; dueInDays: number; subject: string }[];
    mealsByDay: Record<string, string>;
    cycleRoutines: CycleDay[];
    pmosPeriodStarts?: string[];
    pmosLogs?: PmosDailyLog[];
    pmosExperiment?: PmosExperiment | null;
    /** User ticked "I have PMOS": shows PMOS-only fields in the period tracker. */
    pmosEnabled?: boolean;
  };
}
