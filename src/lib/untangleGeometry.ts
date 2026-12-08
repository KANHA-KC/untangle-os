/**
 * Geometry for the Untangle brand: many thin threads wound into a ball
 * ("everything in your head") that unravel into one straight line.
 *
 * For each thread, the ball path and the straight path are built from the same
 * number of anchor points with the same Catmull-Rom → cubic Bézier conversion,
 * so both `d` strings have identical command structure and GSAP can tween one
 * into the other number-by-number.
 */

type Pt = [number, number];

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Deterministic 0..1 noise, so server and client render identical paths. */
function hash(a: number, b: number) {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/** Smooth path through points (uniform Catmull-Rom as cubic Béziers). */
function smoothPath(pts: Pt[]): string {
  let d = `M ${r2(pts[0][0])} ${r2(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${r2(c1[0])} ${r2(c1[1])}, ${r2(c2[0])} ${r2(c2[1])}, ${r2(p2[0])} ${r2(p2[1])}`;
  }
  return d;
}

export interface BallSpec {
  /** Number of threads in the ball. */
  threads: number;
  /** Anchor points per thread (more = more loops). */
  anchors: number;
  /** Ball centre and radius. */
  cx: number;
  cy: number;
  radius: number;
  /** Where the straight line runs once untangled. */
  lineFrom: number;
  lineTo: number;
  /** Line height, or a function giving each thread its own lane. */
  lineY: number | ((thread: number) => number);
}

export interface ThreadGeometry {
  ball: string;
  straight: string;
}

export function buildThreads(spec: BallSpec): ThreadGeometry[] {
  const { threads, anchors, cx, cy, radius, lineFrom, lineTo, lineY } = spec;
  const out: ThreadGeometry[] = [];

  for (let k = 0; k < threads; k++) {
    // Each thread winds around the ball as a tilted ellipse (like yarn
    // wrapped on different axes), a little over one full turn.
    const tilt = (k / threads) * Math.PI + hash(k, 1) * 0.5;
    const squash = 0.28 + hash(k, 2) * 0.6;
    const turns = 1.15 + hash(k, 3) * 0.35;
    const start = hash(k, 4) * Math.PI * 2;
    const dir = k % 2 === 0 ? 1 : -1;
    const step = (turns * Math.PI * 2) / (anchors - 1);
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);

    const ball: Pt[] = [];
    const straight: Pt[] = [];
    for (let j = 0; j < anchors; j++) {
      const a = start + dir * j * step;
      const r = radius * (0.82 + 0.18 * hash(k + 3, j + 7));
      const ex = r * Math.cos(a);
      const ey = r * squash * Math.sin(a);
      ball.push([cx + ex * cosT - ey * sinT, cy + ex * sinT + ey * cosT]);

      const t = j / (anchors - 1);
      const y = typeof lineY === "function" ? lineY(k) : lineY;
      straight.push([lineFrom + (lineTo - lineFrom) * t, y]);
    }

    out.push({ ball: smoothPath(ball), straight: smoothPath(straight) });
  }

  return out;
}

/** Thread colours, cycled across the ball with calm editorial restraint. */
export const THREAD_COLORS = [
  "var(--accent-terracotta)",
  "var(--accent-sage)",
  "var(--text-secondary)",
  "var(--accent-ochre)",
  "var(--accent-slate)",
  "var(--accent-terracotta)",
] as const;

/** Static hex versions for icons rendered outside the CSS theme. */
export const THREAD_HEX = ["#D97757", "#7A9E7E", "#9E9890", "#E5B869", "#7B9BBF"] as const;

/* ---------- Brand mark (viewBox 0 0 38 24) ---------- */

export const MARK_THREADS = buildThreads({
  threads: 3,
  anchors: 9,
  cx: 9.5,
  cy: 12,
  radius: 7,
  lineFrom: 2.5,
  lineTo: 17,
  lineY: 12,
});

/** The calm line leaving the ball, and its anchor dot. */
export const MARK_LINE = "M 16.5 12 L 31 12";
export const MARK_DOT = { cx: 34, cy: 12, r: 2.4 };

/* ---------- Loader (viewBox 0 0 240 72) ---------- */

export const LOADER_THREADS = buildThreads({
  threads: 6,
  anchors: 12,
  cx: 112,
  cy: 36,
  radius: 25,
  lineFrom: 18,
  lineTo: 214,
  lineY: 36,
});

export const LOADER_LINE = "M 18 36 L 214 36";
export const LOADER_DOT = { cx: 222, cy: 36, r: 3.6 };

/* ---------- Tangled ball positioned at the start of the ThreadLoader wordmark ---------- */
export const LOADER_BALL_THREADS = buildThreads({
  threads: 5,
  anchors: 10,
  cx: 32,
  cy: 34,
  radius: 13,
  lineFrom: 32,
  lineTo: 52,
  lineY: 33,
});

/* ---------- Continuous Thread Wordmark ("Untangle", viewBox 0 0 156 38) ---------- */

export const WORDMARK_LEAD_PATH = "M 2 19 C 5.5 19, 8.5 15, 11 10";

export const WORDMARK_THREAD_PATH = [
  "M 11 10",
  "C 10 18, 10 25, 15.8 25",
  "C 21 25, 23 19, 23.5 11.5",
  "C 23 18.5, 23.2 24, 26.2 24.5",
  "C 28.2 24.8, 29.2 16.2, 30.8 15.2",
  "C 32.5 14.4, 33 20.5, 33 24.5",
  "C 33 18.2, 35.8 14.8, 39.2 15",
  "C 42.2 15.2, 42.2 21, 42.8 24.5",
  "C 43.4 25.5, 46.2 24.2, 48.2 20.8",
  "C 50.6 16.5, 52 10, 52 6.5",
  "C 52 12.5, 52 22.5, 55 24.5",
  "C 57 25.5, 59.5 24, 61.5 21",
  "C 63 17.5, 66.5 14.6, 71.2 15.6",
  "C 66.5 14.5, 62 17.5, 62.8 21.8",
  "C 63.6 25.2, 69 24.8, 72.2 19.6",
  "C 73 18, 73 15.2, 73 15.2",
  "C 72.8 19.5, 73.2 24.2, 76.2 24.5",
  "C 78.2 24.8, 79.2 16.2, 80.8 15.2",
  "C 82.5 14.4, 83 20.5, 83 24.5",
  "C 83 18.2, 85.8 14.8, 89.2 15",
  "C 92.2 15.2, 92.2 21, 92.8 24.5",
  "C 93.4 25.5, 95.8 24, 97.6 21",
  "C 99 17.5, 102.5 14.6, 107 15.6",
  "C 102.5 14.5, 98 17.5, 98.8 21.8",
  "C 99.6 25.2, 104.5 24.8, 107.2 19.6",
  "C 107.6 17.5, 107.6 15.4, 107.6 15.4",
  "C 107.6 20, 107.6 28.5, 106.5 32.8",
  "C 105.5 35.8, 101 35, 101 32",
  "C 101 29, 106 25.2, 112.5 20.6",
  "C 116.5 17.6, 119.5 10.6, 118 6.8",
  "C 116.5 4.5, 114.5 8.5, 115 16",
  "C 115.5 22, 116.5 24.8, 120 24.5",
  "C 124 24, 129 20, 128.5 16.5",
  "C 128 14, 123.5 14.5, 123 19",
  "C 122.5 23.5, 126.5 25.2, 132 23.5",
  "C 135.5 22.5, 139.5 22, 146 22",
].join(" ");

export const WORDMARK_T_CROSS_PATH = "M 47.5 14.2 C 50.5 13.7, 54 13.7, 57 14.2";
export const WORDMARK_DOT = { cx: 149.5, cy: 22, r: 2.3 };

/* ---------- Compact Thread Monogram ("u.", viewBox 0 0 36 28) ---------- */

export const MONOGRAM_LEAD_PATH = "M 2 18 C 5 18, 7 14, 9 9";
export const MONOGRAM_THREAD_PATH =
  "M 9 9 C 8 17, 8.5 23, 13.5 23 C 18.5 23, 20 17.5, 20.5 10.5 C 20 17.5, 20.5 22.5, 24.5 22.5 L 29 22.5";
export const MONOGRAM_DOT = { cx: 32.5, cy: 22.5, r: 2.2 };
