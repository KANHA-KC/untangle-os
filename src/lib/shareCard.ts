/**
 * Draws a shareable progress card onto a canvas, Strava style: a big headline number, a
 * "route" drawn as the Untangle thread, a row of stats, and the wordmark.
 *
 * Browser-only (canvas 2D + Path2D). Pure drawing: all numbers come from shareStats.ts.
 */

import {
  WORDMARK_DOT,
  WORDMARK_LEAD_PATH,
  WORDMARK_T_CROSS_PATH,
  WORDMARK_THREAD_PATH,
} from "@/lib/untangleGeometry";
import { DAY_LETTERS, type ShareData, type ShareStat } from "@/lib/shareStats";

export type ShareSize = "story" | "post";
export type ShareStyle = "ink" | "lime" | "paper" | "sticker" | "photo";

export const SHARE_SIZES: Record<ShareSize, { w: number; h: number; label: string }> = {
  story: { w: 1080, h: 1920, label: "Story 9:16" },
  post: { w: 1080, h: 1350, label: "Post 4:5" },
};

export const SHARE_STYLES: { id: ShareStyle; label: string; hint: string }[] = [
  { id: "ink", label: "Ink", hint: "Dark card" },
  { id: "lime", label: "Volt", hint: "Bright card" },
  { id: "paper", label: "Paper", hint: "Light card" },
  { id: "sticker", label: "Sticker", hint: "See-through, to lay over your own photo" },
  { id: "photo", label: "Photo", hint: "Stats over a photo you pick" },
];

interface Theme {
  bg: string | null;
  ink: string;
  muted: string;
  faint: string;
  thread: string;
  knot: string;
  dot: string;
  shadow: boolean;
}

const THEMES: Record<ShareStyle, Theme> = {
  ink: {
    bg: "#111214",
    ink: "#F4F4F1",
    muted: "#B4B8BF",
    faint: "rgba(244,244,241,0.16)",
    thread: "#D4F34A",
    knot: "#D4F34A",
    dot: "#EC5A56",
    shadow: false,
  },
  lime: {
    bg: "#D4F34A",
    ink: "#141414",
    muted: "rgba(20,20,20,0.66)",
    faint: "rgba(20,20,20,0.16)",
    thread: "#141414",
    knot: "#141414",
    dot: "#EC5A56",
    shadow: false,
  },
  paper: {
    bg: "#F4F4F1",
    ink: "#141414",
    muted: "#6A6A66",
    faint: "rgba(20,20,20,0.13)",
    thread: "#141414",
    knot: "#249F6A",
    dot: "#EC5A56",
    shadow: false,
  },
  sticker: {
    bg: null,
    ink: "#FFFFFF",
    muted: "rgba(255,255,255,0.88)",
    faint: "rgba(255,255,255,0.4)",
    thread: "#FFFFFF",
    knot: "#D4F34A",
    dot: "#D4F34A",
    shadow: true,
  },
  photo: {
    bg: null,
    ink: "#FFFFFF",
    muted: "rgba(255,255,255,0.86)",
    faint: "rgba(255,255,255,0.36)",
    thread: "#FFFFFF",
    knot: "#D4F34A",
    dot: "#D4F34A",
    shadow: true,
  },
};

export interface RenderOptions {
  size: ShareSize;
  style: ShareStyle;
  fontFamily: string;
  photo?: HTMLImageElement | null;
}

/** Resolve the app's sans font (next/font sets it as --font-sans) and make sure canvas can use it. */
export async function loadShareFont(): Promise<string> {
  const fallback = `system-ui, -apple-system, "Segoe UI", sans-serif`;
  if (typeof document === "undefined") return fallback;
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--font-sans").trim();
  const family = raw ? `${raw}, ${fallback}` : fallback;
  try {
    await Promise.all([
      document.fonts.load(`700 120px ${family}`),
      document.fonts.load(`600 40px ${family}`),
      document.fonts.load(`500 30px ${family}`),
    ]);
  } catch {
    // fall back silently
  }
  return family;
}

type Ctx = CanvasRenderingContext2D;

function withShadow(ctx: Ctx, theme: Theme, blur: number, fn: () => void) {
  ctx.save();
  if (theme.shadow) {
    ctx.shadowColor = "rgba(0,0,0,0.38)";
    ctx.shadowBlur = blur;
    ctx.shadowOffsetY = Math.max(1, blur / 6);
  }
  fn();
  ctx.restore();
}

function font(weight: number, px: number, family: string) {
  return `${weight} ${Math.round(px)}px ${family}`;
}

function drawCover(ctx: Ctx, img: HTMLImageElement, w: number, h: number) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * s;
  const dh = img.naturalHeight * s;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

function drawBackground(ctx: Ctx, opts: RenderOptions, w: number, h: number, theme: Theme) {
  ctx.clearRect(0, 0, w, h);
  if (opts.style === "photo") {
    ctx.fillStyle = "#1D2024";
    ctx.fillRect(0, 0, w, h);
    if (opts.photo) drawCover(ctx, opts.photo, w, h);
    // Darken top and bottom so white text stays readable on any photo
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(0,0,0,0.55)");
    g.addColorStop(0.32, "rgba(0,0,0,0.12)");
    g.addColorStop(0.55, "rgba(0,0,0,0.18)");
    g.addColorStop(1, "rgba(0,0,0,0.72)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    return;
  }
  if (!theme.bg) return;
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);

  // A faint loose thread in the corner: brand texture, never behind the numbers
  ctx.save();
  ctx.globalAlpha = opts.style === "ink" ? 0.07 : 0.09;
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(w * 0.62, -20);
  ctx.bezierCurveTo(w * 0.95, h * 0.05, w * 0.7, h * 0.16, w + 30, h * 0.2);
  ctx.moveTo(w * 0.78, -20);
  ctx.bezierCurveTo(w * 1.02, h * 0.04, w * 0.84, h * 0.1, w + 30, h * 0.12);
  ctx.stroke();
  ctx.restore();
}

/** The Untangle wordmark: one monoline thread plus the anchor dot. viewBox 156 x 38. */
function drawWordmark(ctx: Ctx, x: number, y: number, height: number, theme: Theme) {
  const s = height / 38;
  withShadow(ctx, theme, 10, () => {
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 2.15;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(new Path2D(WORDMARK_LEAD_PATH));
    ctx.stroke(new Path2D(WORDMARK_THREAD_PATH));
    ctx.stroke(new Path2D(WORDMARK_T_CROSS_PATH));
    ctx.fillStyle = theme.dot;
    ctx.beginPath();
    ctx.arc(WORDMARK_DOT.cx, WORDMARK_DOT.cy, WORDMARK_DOT.r * 1.15, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Smooth curve through points (Catmull-Rom converted to cubic Béziers). */
function threadPath(points: { x: number; y: number }[], clampY?: { min: number; max: number }): Path2D {
  const cy = (v: number) => (clampY ? Math.min(clampY.max, Math.max(clampY.min, v)) : v);
  const p = new Path2D();
  if (points.length === 0) return p;
  p.moveTo(points[0].x, points[0].y);
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const t = 0.5;
    p.bezierCurveTo(
      p1.x + ((p2.x - p0.x) / 6) * t * 2,
      cy(p1.y + ((p2.y - p0.y) / 6) * t * 2),
      p2.x - ((p3.x - p1.x) / 6) * t * 2,
      cy(p2.y - ((p3.y - p1.y) / 6) * t * 2),
      p2.x,
      p2.y
    );
  }
  return p;
}

function strokeThread(ctx: Ctx, path: Path2D, theme: Theme, width: number) {
  withShadow(ctx, theme, 18, () => {
    ctx.strokeStyle = theme.thread;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(path);
  });
}

function knot(ctx: Ctx, x: number, y: number, r: number, filled: boolean, theme: Theme, color?: string) {
  withShadow(ctx, theme, 10, () => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (filled) {
      ctx.fillStyle = color ?? theme.knot;
      ctx.fill();
      ctx.lineWidth = r * 0.32;
      ctx.strokeStyle = theme.thread;
      ctx.stroke();
    } else {
      ctx.fillStyle = theme.bg ?? "rgba(0,0,0,0.25)";
      ctx.fill();
      ctx.lineWidth = r * 0.32;
      ctx.strokeStyle = theme.thread;
      ctx.stroke();
    }
  });
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/* ---------- Route graphics, one per template ---------- */

function drawWeekRoute(ctx: Ctx, data: Extract<ShareData, { kind: "week" }>, box: Box, theme: Theme, family: string) {
  const n = 7;
  const labelH = box.h * 0.17;
  const graph: Box = { x: box.x, y: box.y, w: box.w, h: box.h - labelH };
  const max = Math.max(3, ...data.perDay);
  const step = graph.w / n;
  const baseY = graph.y + graph.h * 0.92;
  const top = graph.y + graph.h * 0.12;
  const pts = data.perDay.map((v, i) => ({
    x: graph.x + step * (i + 0.5),
    y: baseY - ((baseY - top) * v) / max,
  }));

  // Baseline (dotted for days still ahead)
  ctx.save();
  ctx.strokeStyle = theme.faint;
  ctx.lineWidth = 3;
  ctx.setLineDash([2, 16]);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(graph.x, baseY);
  ctx.lineTo(graph.x + graph.w, baseY);
  ctx.stroke();
  ctx.restore();

  // Thread: a lead-in from the left edge, then through each day up to today
  const upto = pts.slice(0, data.todayIndex + 1);
  const route = [{ x: graph.x - step * 0.15, y: baseY + graph.h * 0.04 }, ...upto];
  strokeThread(
    ctx,
    threadPath(route, { min: top - graph.h * 0.06, max: baseY + graph.h * 0.04 }),
    theme,
    Math.max(7, box.w * 0.0115)
  );

  // Counts above the knots
  ctx.save();
  ctx.font = font(700, box.w * 0.036, family);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  upto.forEach((p, i) => {
    if (data.perDay[i] <= 0) return;
    withShadow(ctx, theme, 8, () => {
      ctx.fillStyle = theme.ink;
      ctx.fillText(String(data.perDay[i]), p.x, p.y - box.w * 0.038);
    });
  });
  ctx.restore();

  upto.forEach((p, i) => {
    const last = i === upto.length - 1;
    if (last) {
      knot(ctx, p.x, p.y, box.w * 0.024, true, theme, theme.dot);
    } else {
      knot(ctx, p.x, p.y, box.w * 0.016, data.active[i], theme);
    }
  });

  // Day stones + letters
  const stoneY = graph.y + graph.h + labelH * 0.28;
  const letterY = graph.y + graph.h + labelH * 0.88;
  DAY_LETTERS.forEach((l, i) => {
    const x = graph.x + step * (i + 0.5);
    const future = i > data.todayIndex;
    withShadow(ctx, theme, 6, () => {
      ctx.beginPath();
      ctx.ellipse(x, stoneY, step * 0.3, labelH * 0.17, 0, 0, Math.PI * 2);
      if (data.active[i]) {
        ctx.fillStyle = theme.knot;
        ctx.fill();
      } else {
        ctx.lineWidth = 3;
        ctx.strokeStyle = future ? theme.faint : theme.muted;
        ctx.globalAlpha = future ? 0.7 : 1;
        ctx.stroke();
      }
    });
    withShadow(ctx, theme, 6, () => {
      ctx.font = font(i === data.todayIndex ? 700 : 600, box.w * 0.03, family);
      ctx.textAlign = "center";
      ctx.fillStyle = i === data.todayIndex ? theme.ink : theme.muted;
      ctx.globalAlpha = future ? 0.55 : 1;
      ctx.fillText(l, x, letterY);
    });
  });
}

function drawDayRoute(ctx: Ctx, data: Extract<ShareData, { kind: "day" }>, box: Box, theme: Theme, family: string) {
  const knots = data.knots.length > 0 ? data.knots : [];
  const n = Math.max(1, knots.length);
  const midY = box.y + box.h * 0.5;
  const amp = box.h * 0.26;
  const left = box.x + box.w * 0.08;
  const right = box.x + box.w * 0.86;
  const pts = Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    return { x: left + (right - left) * t, y: midY + Math.sin(i * 1.35 + 0.6) * amp * (n === 1 ? 0 : 1) };
  });
  const end = { x: box.x + box.w * 0.97, y: midY + amp * 0.35 };
  const route = [{ x: box.x - box.w * 0.02, y: midY + amp * 0.5 }, ...pts, end];
  strokeThread(ctx, threadPath(route), theme, Math.max(7, box.w * 0.0115));

  if (knots.length === 0) {
    ctx.save();
    ctx.font = font(600, box.w * 0.034, family);
    ctx.textAlign = "center";
    withShadow(ctx, theme, 8, () => {
      ctx.fillStyle = theme.muted;
      ctx.fillText("A calm day. That counts too.", box.x + box.w / 2, midY - amp * 0.7);
    });
    ctx.restore();
  }
  knots.forEach((k, i) => {
    const p = pts[i];
    knot(ctx, p.x, p.y, k.priority ? box.w * 0.026 : box.w * 0.017, k.done, theme);
  });
  knot(ctx, end.x, end.y, box.w * 0.02, true, theme, theme.dot);
}

function drawHabitsRoute(ctx: Ctx, data: Extract<ShareData, { kind: "habits" }>, box: Box, theme: Theme, family: string) {
  if (data.rows.length === 0) {
    const midY = box.y + box.h * 0.55;
    strokeThread(
      ctx,
      threadPath([
        { x: box.x, y: midY },
        { x: box.x + box.w * 0.5, y: midY - box.h * 0.1 },
        { x: box.x + box.w * 0.95, y: midY },
      ]),
      theme,
      Math.max(7, box.w * 0.0115)
    );
    knot(ctx, box.x + box.w * 0.95, midY, box.w * 0.02, true, theme, theme.dot);
    return;
  }
  const rowH = Math.min(box.h / data.rows.length, box.w * 0.2);
  const startY = box.y + (box.h - rowH * data.rows.length) / 2;
  const dotsX = box.x + box.w * 0.36;
  const dotsW = box.w * 0.46;
  const stepX = dotsW / 7;
  const r = Math.min(stepX * 0.34, rowH * 0.18);

  data.rows.forEach((row, ri) => {
    const cy = startY + rowH * (ri + 0.55);
    // Name
    withShadow(ctx, theme, 8, () => {
      ctx.font = font(700, box.w * 0.036, family);
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = theme.ink;
      let name = row.name;
      const maxW = dotsX - box.x - box.w * 0.03;
      while (name.length > 1 && ctx.measureText(name).width > maxW) name = name.slice(0, -1);
      if (name !== row.name) name = name.slice(0, -1) + "…";
      ctx.fillText(name, box.x, cy);
    });
    // Thread through the week, knots for each day
    const pts = Array.from({ length: 7 }, (_, i) => ({ x: dotsX + stepX * (i + 0.5), y: cy }));
    ctx.save();
    ctx.strokeStyle = theme.faint;
    ctx.lineWidth = Math.max(4, r * 0.3);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(pts[0].x, cy);
    ctx.lineTo(pts[6].x, cy);
    ctx.stroke();
    ctx.restore();
    const doneUpto = row.week.lastIndexOf(true);
    if (doneUpto > 0) {
      strokeThread(
        ctx,
        threadPath([pts[0], pts[doneUpto]]),
        theme,
        Math.max(5, r * 0.34)
      );
    }
    pts.forEach((p, i) => {
      if (i > data.todayIndex) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = theme.faint;
        ctx.fill();
        ctx.restore();
      } else {
        knot(ctx, p.x, p.y, row.week[i] ? r : r * 0.72, row.week[i], theme);
      }
    });
    // Lifetime days
    withShadow(ctx, theme, 8, () => {
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = theme.ink;
      ctx.font = font(700, box.w * 0.042, family);
      ctx.fillText(`${row.lifetime}`, box.x + box.w, cy - box.w * 0.008);
      ctx.fillStyle = theme.muted;
      ctx.font = font(600, box.w * 0.022, family);
      ctx.fillText("days", box.x + box.w, cy + box.w * 0.03);
    });
  });
}

/* ---------- Text blocks ---------- */

function drawStats(ctx: Ctx, stats: ShareStat[], box: Box, theme: Theme, family: string) {
  const colW = box.w / stats.length;
  stats.forEach((s, i) => {
    const x = box.x + colW * i;
    withShadow(ctx, theme, 10, () => {
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = theme.muted;
      ctx.font = font(600, box.w * 0.032, family);
      ctx.fillText(s.label, x, box.y + box.w * 0.03);
      ctx.fillStyle = theme.ink;
      let px = box.w * 0.075;
      ctx.font = font(700, px, family);
      while (ctx.measureText(s.value).width > colW - 16 && px > 24) {
        px -= 4;
        ctx.font = font(700, px, family);
      }
      ctx.fillText(s.value, x, box.y + box.w * 0.03 + box.w * 0.088);
    });
  });
  // Hairlines between columns
  ctx.save();
  ctx.strokeStyle = theme.faint;
  ctx.lineWidth = 2;
  for (let i = 1; i < stats.length; i++) {
    const x = box.x + colW * i - 22;
    ctx.beginPath();
    ctx.moveTo(x, box.y - box.w * 0.004);
    ctx.lineTo(x, box.y + box.w * 0.125);
    ctx.stroke();
  }
  ctx.restore();
}

function wrapLines(ctx: Ctx, text: string, maxW: number, maxLines: number): string[] {
  const words = text.replace(/\s+/g, " ").split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxW && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else {
      line = next;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines) {
    const used = lines.join(" ").length;
    if (used < text.length) {
      let last = lines[maxLines - 1];
      while (last.length > 1 && ctx.measureText(`${last}…`).width > maxW) last = last.slice(0, -1);
      lines[maxLines - 1] = `${last.trimEnd()}…`;
    }
  }
  return lines;
}

/* ---------- Main ---------- */

export function renderShareCard(canvas: HTMLCanvasElement, data: ShareData, opts: RenderOptions) {
  const { w, h } = SHARE_SIZES[opts.size];
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const theme = THEMES[opts.style];
  const fam = opts.fontFamily;
  const story = opts.size === "story";
  const pad = 88;
  const innerW = w - pad * 2;

  drawBackground(ctx, opts, w, h, theme);

  // Layout: header up top, stats + wordmark pinned to the bottom, route fills the middle
  const headerTop = story ? 190 : 104;
  const kickerY = headerTop;
  const headlineSize = story ? 230 : 190;
  const headlineY = kickerY + 40 + headlineSize * 0.82;
  const labelY = headlineY + (story ? 70 : 60);

  const footerH = 64;
  const footerY = h - (story ? 150 : 92) - footerH;
  const statsH = innerW * 0.13;
  const statsY = footerY - (story ? 90 : 56) - statsH;

  let routeTop = labelY + (story ? 120 : 64);
  let routeBottom = statsY - (story ? 110 : 64);

  // Optional quote sits between the label and the route
  if (data.kind === "day" && data.quote) {
    ctx.font = font(600, story ? 46 : 40, fam);
    const lines = wrapLines(ctx, `“${data.quote}”`, innerW, story ? 3 : 2);
    const lh = story ? 60 : 52;
    const qy = labelY + (story ? 96 : 72);
    withShadow(ctx, theme, 10, () => {
      ctx.fillStyle = theme.ink;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      lines.forEach((l, i) => ctx.fillText(l, pad, qy + i * lh));
    });
    routeTop = qy + lines.length * lh + (story ? 40 : 16);
  }
  if (routeBottom - routeTop < 180) routeBottom = routeTop + 180;

  // Kicker
  withShadow(ctx, theme, 10, () => {
    ctx.font = font(700, 32, fam);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = theme.muted;
    ctx.fillText(data.kicker.toUpperCase(), pad, kickerY);
  });

  // Headline number
  withShadow(ctx, theme, 24, () => {
    let px = headlineSize;
    ctx.font = font(700, px, fam);
    while (ctx.measureText(data.headline).width > innerW && px > 80) {
      px -= 8;
      ctx.font = font(700, px, fam);
    }
    ctx.fillStyle = theme.ink;
    ctx.textAlign = "left";
    ctx.fillText(data.headline, pad - 6, headlineY);
  });
  withShadow(ctx, theme, 10, () => {
    ctx.font = font(600, story ? 50 : 44, fam);
    ctx.fillStyle = theme.ink;
    ctx.textAlign = "left";
    ctx.fillText(data.headlineLabel, pad, labelY);
  });

  const routeBox: Box = { x: pad, y: routeTop, w: innerW, h: routeBottom - routeTop };
  if (data.kind === "week") drawWeekRoute(ctx, data, routeBox, theme, fam);
  else if (data.kind === "day") drawDayRoute(ctx, data, routeBox, theme, fam);
  else drawHabitsRoute(ctx, data, routeBox, theme, fam);

  drawStats(ctx, data.stats, { x: pad, y: statsY, w: innerW, h: statsH }, theme, fam);

  // Footer: wordmark left, a quiet line right
  drawWordmark(ctx, pad - 4, footerY, footerH, theme);
  withShadow(ctx, theme, 8, () => {
    ctx.font = font(600, 28, fam);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = theme.muted;
    ctx.fillText("no broken streaks", w - pad, footerY + footerH * 0.6);
  });
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not make the image"))), "image/png");
  });
}
