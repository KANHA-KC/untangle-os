import type {
  BackdropId,
  CardColor,
  CardTone,
  HeadingFont,
  HighlightId,
  MascotId,
  MascotSize,
  MascotTint,
} from "@/lib/personalization";

export type ThemeMode = "light" | "dark";
export type EnergyMode = "low" | "mid" | "high";
export type NavTab = "today" | "rhythm" | "path" | "vision" | "dump" | "calendar" | "packs" | "buddies";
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
  /** Highlight fill colors over the palette (see src/lib/personalization.ts). */
  highlightId?: HighlightId;
  /** Heading typeface. */
  headingFont?: HeadingFont;
  /** Graphic behind the workspace, and how visible it is (0..100). */
  backdropId?: BackdropId;
  backdropIntensity?: number;
  /** Companion mascot ("none" hides it), its name, color and where it shows. */
  mascotId?: MascotId;
  mascotName?: string;
  mascotTint?: MascotTint;
  mascotSize?: MascotSize;
  mascotInCorner?: boolean;
  mascotOnToday?: boolean;
  mascotTalks?: boolean;
  /** How all cards follow the theme: plain, tinted or rich (see src/lib/personalization.ts). */
  cardTone?: CardTone;
  /** Colors picked for single cards, keyed by "<screen>:<card>". */
  cardColors?: Record<string, CardColor>;
}

export interface UserSettings {
  name: string;
  theme: ThemeMode;
  energyMode: EnergyMode;
  energyLevel?: number; // 0..100 continuous energy counter
  activePacks: PackId[];
  unlockedCalendar: boolean;
  unlockedPacks: boolean;
  unlockedRhythm?: boolean;
  unlockedPath?: boolean;
  unlockedVision?: boolean;
  unlockedDump?: boolean;
  unlockedBuddies?: boolean;
  showTimestamps: boolean;
  hasCompletedOnboarding: boolean;
  selectedDayIndex: number; // 0..6
  addBarUses?: number; // times the Today add bar was used; hides the tip after 3
  uiDesigner?: UiDesignerSettings;
  /** Setup answer to "How much time do you have today?": how many priorities count as a done day. */
  priorityLimit?: 1 | 2 | 3;
  /** Opt-in "End your day" reminder (off unless the person turns it on). */
  eveningReminder?: {
    enabled: boolean;
    time: string; // "HH:MM", local
    offered?: boolean;
  };
}

export type VisionArea =
  | "health"
  | "work"
  | "money"
  | "people"
  | "growth"
  | "home"
  | "fun";

export interface VisionCard {
  id: string;
  /** 4-digit year this card belongs to */
  year: number;
  /** goal, picture, quote, or free board items: a sticky note or loose text */
  kind: "goal" | "picture" | "quote" | "note" | "text";
  area: VisionArea;
  /** The goal, the picture caption, or the quote text */
  title: string;
  /** Why it matters / how it will feel */
  note?: string;
  /** Image link, or a small compressed data URL from an upload */
  imageUrl?: string;
  color: TrackColor;
  achieved?: boolean;
  /** Path project made from this card */
  trackId?: string;
  /** Place on the free board (board pixels). Cards without one are laid out in a grid. */
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  /** Stacking order on the board (higher is on top) */
  z?: number;
  /** Left off (or blanked) on the vision board share image */
  shareHidden?: boolean;
  createdAt: string;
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
  /** One non-punitive grace day per week to preserve continuity after a rest day. */
  graceDay?: {
    weekKey: string;
    dayIndex: number; // 0 (Mon) .. 6 (Sun)
  };
  customPacks?: CustomPack[];
  /** Year vision board cards (all years) */
  visionCards?: VisionCard[];
  /** Word of the year, keyed by year ("2027") */
  visionWords?: Record<string, string>;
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
