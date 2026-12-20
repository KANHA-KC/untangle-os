/**
 * Vision board geometry and paper colors, shared by the board (VisionView) and the share card.
 * Pure: no DOM, so the node test runner can import it.
 */

import type { TrackColor, UntangleState, VisionCard } from "../types/untangle.ts";
import type { ShareOptions, ShareStat } from "./shareStats.ts";

export interface BoardBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const DEFAULT_CARD_SIZE: Record<VisionCard["kind"], { w: number; h: number }> = {
  note: { w: 220, h: 200 },
  text: { w: 340, h: 72 },
  picture: { w: 280, h: 230 },
  goal: { w: 280, h: 150 },
  quote: { w: 320, h: 190 },
};

/** Paper colors for notes and goals. Always pastel with dark ink, so text reads on any background. */
export const PAPER: Record<TrackColor, { bg: string; ink: string; name: string }> = {
  ochre: { bg: "#FFF0B3", ink: "#332800", name: "Yellow" },
  terracotta: { bg: "#FFD9C2", ink: "#3A1A08", name: "Peach" },
  rose: { bg: "#FFD1E6", ink: "#3A0F22", name: "Pink" },
  lavender: { bg: "#DCD3FF", ink: "#1C1838", name: "Lilac" },
  slate: { bg: "#CBE8FF", ink: "#0F2436", name: "Blue" },
  teal: { bg: "#C4F1F1", ink: "#0A2A2C", name: "Aqua" },
  sage: { bg: "#C9F5DF", ink: "#0B2E1F", name: "Mint" },
};
export const PAPER_ORDER: TrackColor[] = ["ochre", "terracotta", "rose", "lavender", "slate", "teal", "sage"];

/** Board box for a card; older cards without a place get a tidy grid spot (by their index in the year). */
export function boxOf(card: VisionCard, index: number): BoardBox {
  const size = DEFAULT_CARD_SIZE[card.kind] ?? DEFAULT_CARD_SIZE.note;
  if (typeof card.x === "number" && typeof card.y === "number") {
    return { x: card.x, y: card.y, w: card.w ?? size.w, h: card.h ?? size.h };
  }
  const col = index % 3;
  const row = Math.floor(index / 3);
  return { x: col * 340, y: row * 260, w: card.w ?? size.w, h: card.h ?? size.h };
}

/* ---------- Share card data (Strava-style vision board image) ---------- */

export interface VisionShareItem {
  id: string;
  kind: VisionCard["kind"];
  box: BoardBox;
  color: TrackColor;
  /** Card text, only when "Include my words" is on and the card is shown */
  title?: string;
  note?: string;
  /** Picture source, only when the card is shown */
  imageUrl?: string;
  achieved: boolean;
  /** Hidden by the person: drawn as a blank tile (or left out) */
  hidden: boolean;
}

export interface VisionShareData {
  kind: "vision";
  kicker: string;
  headline: string;
  headlineLabel: string;
  /** Cards in stacking order (bottom first), with their board places */
  items: VisionShareItem[];
  /** Cards on the board at the end of each of the last 12 weeks (oldest first) */
  growth: number[];
  stats: ShareStat[];
  /** Word of the year, only with "Include my words" */
  quote?: string;
}

/** In December, plan the coming year; otherwise this one (matches the Vision board). */
export function visionDefaultYear(now: Date): number {
  return now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
}

export function buildVisionShare(
  state: UntangleState,
  now: Date = new Date(),
  opts: ShareOptions = { includeWords: false }
): VisionShareData {
  const year = opts.year ?? visionDefaultYear(now);
  const blankHidden = opts.showHiddenAsBlank !== false;
  const cards = (state.visionCards ?? []).filter((c) => c.year === year);
  const placed = cards
    .map((c, i) => ({ c, box: boxOf(c, i) }))
    .sort((a, b) => (a.c.z ?? 0) - (b.c.z ?? 0));

  const items: VisionShareItem[] = placed
    .filter(({ c }) => blankHidden || !c.shareHidden)
    .map(({ c, box }) => {
      const hidden = Boolean(c.shareHidden);
      const words = opts.includeWords && !hidden;
      return {
        id: c.id,
        kind: c.kind,
        box,
        color: c.color,
        title: words ? c.title.trim() || undefined : undefined,
        note: words ? c.note?.trim() || undefined : undefined,
        imageUrl: !hidden && c.kind === "picture" ? c.imageUrl : undefined,
        achieved: Boolean(c.achieved),
        hidden,
      };
    });

  // Growth: how many of this year's cards existed at the end of each of the last 12 weeks
  const dayMs = 86_400_000;
  const created = cards.map((c) => {
    const t = Date.parse(c.createdAt);
    return Number.isFinite(t) ? t : 0;
  });
  const growth = Array.from({ length: 12 }, (_, i) => {
    const end = now.getTime() - (11 - i) * 7 * dayMs;
    return created.filter((t) => t <= end).length;
  });
  const monthAgo = now.getTime() - 30 * dayMs;
  const newThisMonth = created.filter((t) => t > monthAgo).length;

  const goals = cards.filter((c) => c.kind === "goal");
  const reached = goals.filter((c) => c.achieved).length;
  const pictures = cards.filter((c) => c.kind === "picture").length;
  const word = opts.includeWords ? state.visionWords?.[String(year)]?.trim() : undefined;

  return {
    kind: "vision",
    kicker: `Vision board · ${year}`,
    headline: goals.length ? `${reached}/${goals.length}` : String(cards.length),
    headlineLabel: goals.length
      ? goals.length === 1
        ? "goal reached"
        : "goals reached"
      : cards.length === 1
        ? "thing on my board"
        : "things on my board",
    items,
    growth,
    stats: [
      { label: "On the board", value: String(cards.length) },
      { label: "Pictures", value: String(pictures) },
      { label: "New this month", value: `+${newThisMonth}` },
    ],
    quote: word || undefined,
  };
}

