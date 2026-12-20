// Personalization options offered in Settings > Personalize.
// Colors stay contrast-safe: highlights only swap the light fill accents (always paired with dark
// text), and their CSS lives in src/app/globals.css under :root[data-highlight="…"].

export type MascotId = "none" | "knot" | "pebble" | "sprout" | "mochi" | "nimbus" | "hoot";
export type MascotMood = "happy" | "calm" | "sleepy" | "proud";
export type MascotSize = "small" | "medium" | "large";
export type MascotTint = "palette" | "lime" | "lilac" | "sky" | "peach" | "pink" | "mint";
export type BackdropId =
  | "plain"
  | "aurora"
  | "dots"
  | "grid"
  | "threads"
  | "confetti"
  | "topo"
  | "stars"
  | "garden";
export type HighlightId = "palette" | "peach" | "bubblegum" | "sky" | "mint" | "lemon" | "lavender";
export type HeadingFont = "default" | "rounded" | "serif" | "mono";

export interface MascotOption {
  id: Exclude<MascotId, "none">;
  name: string;
  blurb: string;
  defaultTint: Exclude<MascotTint, "palette">;
}

export const MASCOTS: MascotOption[] = [
  { id: "knot", name: "Knot", blurb: "A yarn ball that loves untangling", defaultTint: "peach" },
  { id: "pebble", name: "Pebble", blurb: "Smooth, steady, never in a rush", defaultTint: "sky" },
  { id: "sprout", name: "Sprout", blurb: "Grows a leaf with every small win", defaultTint: "mint" },
  { id: "mochi", name: "Mochi", blurb: "A sleepy cat who naps between tasks", defaultTint: "pink" },
  { id: "nimbus", name: "Nimbus", blurb: "A soft cloud for foggy days", defaultTint: "lilac" },
  { id: "hoot", name: "Hoot", blurb: "A night owl for evening wind-downs", defaultTint: "lime" },
];

/** Fill colors for a mascot body. "palette" follows the active color palette. */
export const MASCOT_TINTS: { id: MascotTint; label: string; fill: string; shade: string }[] = [
  { id: "palette", label: "Match palette", fill: "var(--accent-lime)", shade: "var(--accent-lilac)" },
  { id: "lime", label: "Lime", fill: "#D9F95F", shade: "#B9DB3C" },
  { id: "lilac", label: "Lilac", fill: "#D4C8FF", shade: "#AE9EF5" },
  { id: "sky", label: "Sky", fill: "#A8DCFF", shade: "#7EC1EE" },
  { id: "peach", label: "Peach", fill: "#FFC9A8", shade: "#F5A47A" },
  { id: "pink", label: "Pink", fill: "#FFB8D9", shade: "#F28DBC" },
  { id: "mint", label: "Mint", fill: "#A7F3D0", shade: "#6FDDAF" },
];

export const BACKDROPS: { id: BackdropId; name: string; blurb: string }[] = [
  { id: "plain", name: "Plain", blurb: "Nothing behind your day" },
  { id: "aurora", name: "Aurora", blurb: "Soft glowing color clouds" },
  { id: "threads", name: "Threads", blurb: "Loose, flowing lines" },
  { id: "dots", name: "Dot grid", blurb: "A calm notebook feel" },
  { id: "grid", name: "Paper grid", blurb: "Graph paper for planners" },
  { id: "confetti", name: "Confetti", blurb: "Little shapes, gently scattered" },
  { id: "topo", name: "Contours", blurb: "Map lines, like a hike" },
  { id: "stars", name: "Night sky", blurb: "Tiny stars and a moon" },
  { id: "garden", name: "Garden", blurb: "Leaves and small flowers" },
];

export const HIGHLIGHTS: { id: HighlightId; name: string; fill: string; second: string }[] = [
  { id: "palette", name: "Palette", fill: "var(--palette-lime, #D9F95F)", second: "var(--palette-lilac, #C8BFFF)" },
  { id: "peach", name: "Peach", fill: "#FFC9A8", second: "#FFE3B3" },
  { id: "bubblegum", name: "Bubblegum", fill: "#FFB8D9", second: "#D9C8FF" },
  { id: "sky", name: "Sky", fill: "#A8DCFF", second: "#C8F0E4" },
  { id: "mint", name: "Mint", fill: "#A7F3D0", second: "#FDE68A" },
  { id: "lemon", name: "Lemon", fill: "#FDE68A", second: "#FFC9A8" },
  { id: "lavender", name: "Lavender", fill: "#D4C8FF", second: "#FFC9E3" },
];

export const HEADING_FONTS: { id: HeadingFont; name: string; stack: string }[] = [
  { id: "default", name: "Clean", stack: "var(--font-sans), ui-sans-serif, system-ui, sans-serif" },
  { id: "rounded", name: "Rounded", stack: "ui-rounded, 'SF Pro Rounded', 'Nunito', var(--font-sans), sans-serif" },
  { id: "serif", name: "Bookish", stack: "ui-serif, 'New York', 'Iowan Old Style', Georgia, serif" },
  { id: "mono", name: "Typewriter", stack: "ui-monospace, 'SF Mono', Menlo, monospace" },
];

const has = <T extends { id: string }>(list: T[], v: unknown): boolean =>
  typeof v === "string" && list.some((o) => o.id === v);

export const isMascotId = (v: unknown): v is MascotId => v === "none" || has(MASCOTS, v);
export const isBackdropId = (v: unknown): v is BackdropId => has(BACKDROPS, v);
export const isHighlightId = (v: unknown): v is HighlightId => has(HIGHLIGHTS, v);
export const isHeadingFont = (v: unknown): v is HeadingFont => has(HEADING_FONTS, v);
export const isMascotTint = (v: unknown): v is MascotTint => has(MASCOT_TINTS, v);

export function tintFor(mascot: Exclude<MascotId, "none">, tint: MascotTint | undefined) {
  const id = tint && isMascotTint(tint) ? tint : MASCOTS.find((m) => m.id === mascot)!.defaultTint;
  return MASCOT_TINTS.find((t) => t.id === id)!;
}

export interface MascotContext {
  hour: number; // 0..23, local
  done: number; // priorities done today
  target: number; // priorities that make a done day
  name?: string; // the person's name
}

/** The mascot's mood follows the day: sleepy late at night, proud once the day's goal is met. */
export function mascotMood({ hour, done, target }: MascotContext): MascotMood {
  if (target > 0 && done >= target) return "proud";
  if (hour >= 22 || hour < 6) return "sleepy";
  if (done > 0) return "happy";
  return "calm";
}

/** Short lines the mascot says. `seed` picks one so a click can show the next line. */
export function mascotLine(ctx: MascotContext, mascotName: string, seed = 0): string {
  const who = ctx.name?.trim() ? ctx.name.trim() : "friend";
  const mood = mascotMood(ctx);
  const left = Math.max(0, ctx.target - ctx.done);
  const lines: Record<MascotMood, string[]> = {
    proud: [
      `You did it, ${who}! Today's goal is done.`,
      "That's a done day. Anything else is a bonus.",
      `${mascotName} is doing a tiny victory dance.`,
    ],
    sleepy: [
      "It's late. The list will still be here tomorrow.",
      `${mascotName} is yawning. Maybe you should rest too.`,
      "Write down what's on your mind, then sleep.",
    ],
    happy: [
      `Nice start, ${who}. ${left} more and the day is done.`,
      "One thing at a time. You're on a roll.",
      `${mascotName} saw that. Good job.`,
    ],
    calm: [
      ctx.hour < 12 ? `Good morning, ${who}. What's the one thing today?` : `Hi ${who}. Pick one small thing to start.`,
      "No rush. Start with the easiest priority.",
      `${mascotName} is here if the day feels tangled.`,
    ],
  };
  const pool = lines[mood];
  return pool[((seed % pool.length) + pool.length) % pool.length];
}

export interface ResolvedPersonalization {
  highlightId: HighlightId;
  headingFont: HeadingFont;
  backdropId: BackdropId;
  backdropIntensity: number;
  mascotId: MascotId;
  mascotName: string;
  mascotTint: MascotTint | undefined;
  mascotSize: MascotSize;
  mascotInCorner: boolean;
  mascotOnToday: boolean;
  mascotTalks: boolean;
  cardTone: CardTone;
}

/** Saved settings with defaults filled in and unknown values dropped. */
export function resolvePersonalization(ui: object | undefined): ResolvedPersonalization {
  const u = (ui ?? {}) as Record<string, unknown>;
  const mascotId = isMascotId(u.mascotId) ? u.mascotId : "knot";
  const defaultName = mascotId === "none" ? "" : MASCOTS.find((m) => m.id === mascotId)!.name;
  const name = typeof u.mascotName === "string" ? u.mascotName.trim().slice(0, 20) : "";
  const intensity = typeof u.backdropIntensity === "number" ? u.backdropIntensity : 60;
  return {
    highlightId: isHighlightId(u.highlightId) ? u.highlightId : "palette",
    headingFont: isHeadingFont(u.headingFont) ? u.headingFont : "default",
    backdropId: isBackdropId(u.backdropId) ? u.backdropId : "plain",
    backdropIntensity: Math.max(0, Math.min(100, Math.round(intensity))),
    mascotId,
    mascotName: name || defaultName,
    mascotTint: isMascotTint(u.mascotTint) ? u.mascotTint : undefined,
    mascotSize: u.mascotSize === "small" || u.mascotSize === "large" ? u.mascotSize : "medium",
    mascotInCorner: u.mascotInCorner !== false,
    mascotOnToday: u.mascotOnToday !== false,
    mascotTalks: u.mascotTalks !== false,
    cardTone: isCardTone(u.cardTone) ? u.cardTone : "plain",
  };
}

/* =========================================================
   Card colors
   - CardTone: how every card follows the theme (white, a light tint of the highlight, or a
     stronger tint). Text stays the theme's ink, so contrast holds.
   - CardColor: a color picked for one card. Each one carries its own ink colors in
     src/app/globals.css under [data-card-color="…"], so text stays readable on it in
     light and dark mode.
   ========================================================= */
export type CardTone = "plain" | "tinted" | "rich";
export type CardColor =
  | "auto"
  | "white"
  | "highlight"
  | "lilac"
  | "sky"
  | "peach"
  | "pink"
  | "mint"
  | "lemon"
  | "sand"
  | "ink"
  | "navy"
  | "forest";

export const CARD_TONES: { id: CardTone; name: string; blurb: string }[] = [
  { id: "plain", name: "Clean", blurb: "Plain cards, colors only on accents" },
  { id: "tinted", name: "Tinted", blurb: "Cards take a light wash of your theme" },
  { id: "rich", name: "Rich", blurb: "Stronger theme color on every card" },
];

/** Swatches for the picker. `fill` is the card color; `ink` is its text color. */
export const CARD_COLORS: { id: CardColor; name: string; fill: string; ink: string }[] = [
  { id: "auto", name: "Theme", fill: "var(--bg-surface)", ink: "var(--text-primary)" },
  { id: "white", name: "White", fill: "#FFFFFF", ink: "#141414" },
  { id: "highlight", name: "Highlight", fill: "var(--accent-lime)", ink: "var(--on-accent)" },
  { id: "lilac", name: "Lilac", fill: "#DCD3FF", ink: "#1C1838" },
  { id: "sky", name: "Sky", fill: "#CBE8FF", ink: "#0F2436" },
  { id: "peach", name: "Peach", fill: "#FFD9C2", ink: "#3A1A08" },
  { id: "pink", name: "Pink", fill: "#FFD1E6", ink: "#3A0F22" },
  { id: "mint", name: "Mint", fill: "#C9F5DF", ink: "#0B2E1F" },
  { id: "lemon", name: "Lemon", fill: "#FFF0B3", ink: "#332800" },
  { id: "sand", name: "Sand", fill: "#EFE6D8", ink: "#2B2418" },
  { id: "ink", name: "Charcoal", fill: "#17191C", ink: "#F4F4F1" },
  { id: "navy", name: "Navy", fill: "#15233B", ink: "#EEF3FB" },
  { id: "forest", name: "Forest", fill: "#163126", ink: "#EAF6EF" },
];

export const isCardTone = (v: unknown): v is CardTone => has(CARD_TONES, v);
export const isCardColor = (v: unknown): v is CardColor => has(CARD_COLORS, v);
