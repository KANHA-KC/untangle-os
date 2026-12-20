"use client";

import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";

interface StudySandclockProps {
  /** 0 = full top bulb, 1 = all sand in bottom bulb */
  progress: number;
  running: boolean;
  finished: boolean;
  isBreak: boolean;
}

/* ------------------------------------------------------------------ */
/* Geometry — viewBox 0 0 120 200, glass is symmetric under 180° turn  */
/* ------------------------------------------------------------------ */

const CX = 60;
const NECK_Y = 100;
const CAP_Y = 22; // inner edge of the top cap
const FULL_Y = 44; // sand surface when the top bulb is "full"

const GLASS_PATH =
  "M 34 22 H 86 C 97 46 90 68 72 83 C 64.5 89.5 62.6 94 62.6 100 C 62.6 106 64.5 110.5 72 117 C 90 132 97 154 86 178 H 34 C 23 154 30 132 48 117 C 55.5 110.5 57.4 106 57.4 100 C 57.4 94 55.5 89.5 48 83 C 30 68 23 46 34 22 Z";
const TOP_BULB =
  "M 34 22 H 86 C 97 46 90 68 72 83 C 64.5 89.5 62.6 94 62.6 100 H 57.4 C 57.4 94 55.5 89.5 48 83 C 30 68 23 46 34 22 Z";
const BOTTOM_BULB =
  "M 57.4 100 H 62.6 C 62.6 106 64.5 110.5 72 117 C 90 132 97 154 86 178 H 34 C 23 154 30 132 48 117 C 55.5 110.5 57.4 106 57.4 100 Z";

type Pt = [number, number];
function bez(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
}

/**
 * The bulb is a solid of revolution, so sand volume per unit height ∝ r².
 * Precompute cumulative volume from the cap down to the neck so sand levels
 * move the way real sand does (fast through the narrow neck, slow in the belly).
 */
const VOL = (() => {
  const samples: Pt[] = [];
  const segs: [Pt, Pt, Pt, Pt][] = [
    [[86, 22], [97, 46], [90, 68], [72, 83]],
    [[72, 83], [64.5, 89.5], [62.6, 94], [62.6, 100]],
  ];
  for (const s of segs) {
    for (let i = 0; i <= 160; i++) samples.push(bez(s[0], s[1], s[2], s[3], i / 160));
  }
  samples.sort((a, b) => a[1] - b[1]);
  const radiusAt = (y: number) => {
    for (let i = 1; i < samples.length; i++) {
      if (samples[i][1] >= y) {
        const [x0, y0] = samples[i - 1];
        const [x1, y1] = samples[i];
        const k = y1 === y0 ? 0 : (y - y0) / (y1 - y0);
        return x0 + (x1 - x0) * k - CX;
      }
    }
    return samples[samples.length - 1][0] - CX;
  };
  const step = 0.25;
  const ys: number[] = [];
  const cum: number[] = []; // volume from CAP_Y to y
  let acc = 0;
  for (let y = CAP_Y; y <= NECK_Y + 1e-6; y += step) {
    const r = radiusAt(y);
    ys.push(y);
    cum.push(acc);
    acc += r * r * step;
  }
  const volBetween = (a: number, b: number) => {
    const at = (y: number) => {
      const idx = Math.min(cum.length - 1, Math.max(0, Math.round((y - CAP_Y) / step)));
      return cum[idx];
    };
    return at(b) - at(a);
  };
  const total = volBetween(FULL_Y, NECK_Y);
  /** y (from cap) at which volume measured from the cap reaches v */
  const yForCapVolume = (v: number) => {
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < v) lo = mid + 1;
      else hi = mid;
    }
    return ys[lo];
  };
  const neckVol = cum[cum.length - 1];
  return {
    /** surface height of the sand still in the top bulb */
    topLevel(remaining: number) {
      return yForCapVolume(neckVol - remaining * total);
    },
    /** surface height of the sand already fallen (bottom bulb, mirrored math) */
    bottomLevel(fallen: number) {
      return 200 - yForCapVolume(fallen * total);
    },
  };
})();

/* Sand body bounded by two wavy edges; bumps are +down / -up at the centre */
function sandBand(
  top: number,
  topBump: number,
  bottom: number,
  bottomBump: number,
  spread: number,
  cone = false
) {
  const shape = (x: number) => {
    const d = Math.abs(x - CX) / spread;
    if (d >= 1) return 0;
    return cone ? Math.pow(1 - d, 1.15) : (1 + Math.cos(Math.PI * d)) / 2;
  };
  const pts: string[] = [];
  for (let x = 14; x <= 106; x += 2) pts.push(`${x} ${(top + topBump * shape(x)).toFixed(2)}`);
  for (let x = 106; x >= 14; x -= 2) pts.push(`${x} ${(bottom + bottomBump * shape(x)).toFixed(2)}`);
  return `M ${pts.join(" L ")} Z`;
}

function surfaceLine(level: number, bump: number, spread: number, cone = false) {
  const shape = (x: number) => {
    const d = Math.abs(x - CX) / spread;
    if (d >= 1) return 0;
    return cone ? Math.pow(1 - d, 1.15) : (1 + Math.cos(Math.PI * d)) / 2;
  };
  const pts: string[] = [];
  for (let x = 14; x <= 106; x += 2) pts.push(`${x} ${(level + bump * shape(x)).toFixed(2)}`);
  return `M ${pts.join(" L ")}`;
}

/* ------------------------------------------------------------------ */
/* Flip choreography                                                   */
/* ------------------------------------------------------------------ */

const FLIP_MS = 1150;

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number) => {
  const c1 = 1.9;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const easeInQuad = (t: number) => t * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Returns rotation (deg, 0→180), lift (px) and sand slump (0→1) at time t∈[0,1]. */
function flipFrame(t: number) {
  let angle: number;
  let lift: number;
  if (t < 0.13) {
    // wind-up: a small counter-tilt as the hand grips it
    const k = easeOutCubic(t / 0.13);
    angle = lerp(0, -9, k);
    lift = lerp(0, -3, k);
  } else if (t < 0.66) {
    // the turn itself, lifted off the table
    const k = easeInOutCubic((t - 0.13) / 0.53);
    angle = lerp(-9, 180, k);
    lift = -3 - Math.sin(k * Math.PI) * 9;
  } else {
    // set down: overshoot, rock, settle
    const k = clamp01((t - 0.66) / 0.34);
    angle = 180 + (1 - easeOutBack(k)) * -10 * (1 - k) + Math.sin(k * Math.PI * 3) * 2.2 * (1 - k);
    lift = lerp(-3, 0, easeOutCubic(Math.min(1, k * 2.2)));
  }
  // as the tall glass swings sideways it is drawn in a touch so it never
  // leaves the stage — reads like it is tilted toward you mid-turn
  const rad = (angle * Math.PI) / 180;
  const scale = 1 - 0.19 * Math.abs(Math.sin(rad));
  // sand only starts to slide once the glass is well past horizontal
  const slump = easeInQuad(clamp01((t - 0.5) / 0.38));
  // small squash on landing
  const landK = clamp01((t - 0.64) / 0.12);
  const squash = t > 0.64 && t < 0.86 ? Math.sin(landK * Math.PI) * 0.012 : 0;
  return { angle, lift, scale, slump, squash };
}

type Phase = "idle" | "flipping" | "live" | "draining";

export function StudySandclock({ progress, running, finished, isBreak }: StudySandclockProps) {
  const rawId = useId().replace(/:/g, "");
  const ids = {
    top: `sc-top-${rawId}`,
    bot: `sc-bot-${rawId}`,
    glass: `sc-glass-${rawId}`,
    sand: `sc-sand-${rawId}`,
    grain: `sc-grain-${rawId}`,
    plate: `sc-plate-${rawId}`,
    post: `sc-post-${rawId}`,
    soft: `sc-soft-${rawId}`,
  };

  const clamped = clamp01(progress);
  const atStart = clamped <= 0.0005 && !finished;

  const [phase, setPhase] = useState<Phase>("idle");
  const [flip, setFlip] = useState(() => flipFrame(0));
  const [drainP, setDrainP] = useState(1);
  const rafRef = useRef<number | null>(null);
  const shownRef = useRef(1);
  const prevRunning = useRef(running);

  const stopRaf = () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  };

  const startFlip = useCallback(() => {
    stopRaf();
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setPhase("live");
      return;
    }
    setPhase("flipping");
    setFlip(flipFrame(0));
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = clamp01((now - t0) / FLIP_MS);
      setFlip(flipFrame(t));
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else {
        rafRef.current = null;
        setPhase("live");
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const startDrain = useCallback((from: number) => {
    stopRaf();
    setPhase("draining");
    const t0 = performance.now();
    const dur = 650;
    const tick = (now: number) => {
      const t = clamp01((now - t0) / dur);
      setDrainP(lerp(from, 1, easeInOutCubic(t)));
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else {
        rafRef.current = null;
        setPhase("idle");
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  // Start pressed on a fresh timer → turn the glass over. Layout effects so the
  // phase switch lands before paint (no one-frame flash of the wrong sand).
  useLayoutEffect(() => {
    const was = prevRunning.current;
    prevRunning.current = running;
    if (!running || was) return;
    // Intentional: the phase must switch before paint, see comment above.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (atStart) startFlip();
    else setPhase("live");
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  // Timer reset / preset switched → let the remaining sand run out to rest.
  useLayoutEffect(() => {
    if (running || !atStart || phase !== "live") return;
    startDrain(shownRef.current);
  }, [running, atStart, phase, startDrain]);

  useEffect(() => stopRaf, []);

  const accent = isBreak ? "var(--accent-lilac)" : "var(--accent-lime)";
  const sandLight = `color-mix(in oklab, ${accent} 78%, white)`;
  const sandMid = accent;
  const sandDeep = `color-mix(in oklab, ${accent} 62%, #1a1206)`;

  /* ---------------- sand geometry for the current phase ---------------- */
  let shown: number;
  let topPath = "";
  let topSurface = "";
  let botPath = "";
  let botSurface = "";
  let streamTo = 0;
  let streaming = false;
  let rotation = 0;
  let lift = 0;
  let scale = 1;
  let squash = 0;

  const pileFor = (p: number) => Math.min(8, p * 46);

  if (phase === "flipping") {
    // Drawn in the post-flip frame: rotation runs -180 → 0, sand lives in the
    // top bulb and slumps from the cap down into the funnel.
    shown = 0;
    rotation = flip.angle - 180;
    lift = flip.lift;
    scale = flip.scale;
    squash = flip.squash;
    const restLevel = 200 - VOL.bottomLevel(1); // mirrored resting pile
    const s = flip.slump;
    const upper = lerp(CAP_Y - 2, VOL.topLevel(1), s);
    const upperBump = lerp(0, 1.5, s);
    const lower = lerp(restLevel, NECK_Y + 4, s);
    const lowerBump = lerp(pileFor(1), 0, s);
    topPath = sandBand(upper, upperBump, lower, lowerBump, 26, s < 0.5);
    topSurface = s > 0.6 ? surfaceLine(upper, upperBump, 30) : "";
    // first grains slip through right as it settles
    streaming = s > 0.92;
    streamTo = VOL.bottomLevel(0) - 0.5;
  } else {
    shown =
      phase === "idle" ? 1 : phase === "draining" ? drainP : finished ? 1 : clamped;
    const remaining = 1 - shown;

    if (remaining > 0.002) {
      const level = VOL.topLevel(remaining);
      // the draining crater deepens once grains are moving
      const dip = running ? Math.min(5, 1.5 + (1 - remaining) * 14) : 1.5;
      topPath = sandBand(level, dip, NECK_Y + 4, 0, 30);
      topSurface = surfaceLine(level, dip, 30);
    }
    if (shown > 0.002) {
      const level = VOL.bottomLevel(shown);
      const peak = pileFor(shown);
      botPath = sandBand(level, -peak, 184, 0, 34, true);
      botSurface = surfaceLine(level, -peak, 34, true);
      streamTo = level - peak + 0.6;
    } else {
      streamTo = VOL.bottomLevel(0) - 0.5;
    }
    streaming = (running && remaining > 0.002) || phase === "draining";
  }

  const lifted = Math.min(1, Math.abs(lift) / 12);

  useLayoutEffect(() => {
    shownRef.current = shown;
  });

  return (
    <div
      className="relative h-[184px] w-[120px] shrink-0 select-none"
      data-phase={phase}
      aria-hidden="true"
    >
      {/* Contact shadow on the "table" — shrinks as the glass is lifted */}
      <div
        className="pointer-events-none absolute bottom-[7px] left-1/2 h-[10px] w-[78px] rounded-[50%]"
        style={{
          background: "radial-gradient(closest-side, rgba(0,0,0,0.55), rgba(0,0,0,0))",
          transform: `translateX(-50%) scale(${1 - lifted * 0.35}, ${1 - lifted * 0.5})`,
          opacity: 1 - lifted * 0.55,
        }}
      />

      {/* The hourglass itself (frame + glass + sand) — this is what turns */}
      <div
        className="absolute inset-x-0 top-[6px] bottom-[10px] flex items-center justify-center"
        style={{
          transform: `translateY(${lift}px) rotate(${rotation}deg) scale(${scale * (1 + squash)}, ${
            scale * (1 - squash)
          })`,
          transformOrigin: "50% 50%",
          willChange: phase === "flipping" ? "transform" : undefined,
        }}
      >
        <svg viewBox="0 0 120 200" className="h-full w-auto overflow-visible">
          <defs>
            <clipPath id={ids.top}>
              <path d={TOP_BULB} />
            </clipPath>
            <clipPath id={ids.bot}>
              <path d={BOTTOM_BULB} />
            </clipPath>

            {/* Glass body: thicker (more opaque) at the walls, clear in the middle */}
            <linearGradient id={ids.glass} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
              <stop offset="0.22" stopColor="#fff" stopOpacity="0.035" />
              <stop offset="0.78" stopColor="#fff" stopOpacity="0.035" />
              <stop offset="1" stopColor="#fff" stopOpacity="0.16" />
            </linearGradient>

            <linearGradient id={ids.sand} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" style={{ stopColor: sandDeep }} />
              <stop offset="0.38" style={{ stopColor: sandLight }} />
              <stop offset="0.62" style={{ stopColor: sandMid }} />
              <stop offset="1" style={{ stopColor: sandDeep }} />
            </linearGradient>

            {/* Fine grain speckle so the sand reads as granular, not flat paint */}
            <filter id={ids.grain} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="2.8" numOctaves="1" seed="11" result="n" />
              <feColorMatrix
                in="n"
                type="matrix"
                values="0 0 0 0 0.1  0 0 0 0 0.07  0 0 0 0 0.02  1.1 0 0 0 -0.55"
                result="specks"
              />
              <feComposite in="specks" in2="SourceGraphic" operator="in" result="clipped" />
              <feMerge>
                <feMergeNode in="SourceGraphic" />
                <feMergeNode in="clipped" />
              </feMerge>
            </filter>

            <linearGradient id={ids.plate} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#4a4f57" />
              <stop offset="0.5" stopColor="#2f333a" />
              <stop offset="1" stopColor="#4a4f57" />
            </linearGradient>
            <linearGradient id={ids.post} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#2a2e34" />
              <stop offset="0.45" stopColor="#6b717b" />
              <stop offset="1" stopColor="#2a2e34" />
            </linearGradient>
            <filter id={ids.soft} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="0.7" />
            </filter>
          </defs>

          {/* Back post (seen through the glass) */}
          <rect x="58.6" y="16" width="2.8" height="168" rx="1.4" fill={`url(#${ids.post})`} opacity="0.35" />

          {/* Glass body */}
          <path d={GLASS_PATH} fill={`url(#${ids.glass})`} />

          {/* Sand — top bulb */}
          {topPath && (
            <g clipPath={`url(#${ids.top})`}>
              <path d={topPath} fill={`url(#${ids.sand})`} filter={`url(#${ids.grain})`} />
              {topSurface && (
                <path
                  d={topSurface}
                  fill="none"
                  stroke={sandLight}
                  strokeOpacity="0.9"
                  strokeWidth="1"
                />
              )}
            </g>
          )}

          {/* Falling stream through the neck */}
          {streaming && streamTo > NECK_Y + 2 && (
            <g clipPath={`url(#${ids.bot})`}>
              <line
                x1={CX}
                y1={NECK_Y - 1}
                x2={CX}
                y2={streamTo}
                stroke={sandMid}
                strokeOpacity="0.55"
                strokeWidth="0.9"
              />
              <line
                className="sand-stream"
                x1={CX}
                y1={NECK_Y - 1}
                x2={CX}
                y2={streamTo}
                stroke={sandLight}
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeDasharray="0.1 2.9"
              />
              {/* grains kicking off the pile */}
              <g transform={`translate(${CX} ${streamTo})`}>
                <circle className="sand-splash sand-splash-l" r="0.7" fill={sandLight} />
                <circle className="sand-splash sand-splash-r" r="0.6" fill={sandLight} />
              </g>
            </g>
          )}

          {/* Sand — bottom pile */}
          {botPath && (
            <g clipPath={`url(#${ids.bot})`}>
              <path d={botPath} fill={`url(#${ids.sand})`} filter={`url(#${ids.grain})`} />
              <path d={botSurface} fill="none" stroke={sandLight} strokeOpacity="0.85" strokeWidth="1" />
            </g>
          )}

          {/* Glass edges */}
          <path
            d={GLASS_PATH}
            fill="none"
            stroke="rgba(255,255,255,0.34)"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          {/* Specular streaks — placed with 180° symmetry so the flip is seamless */}
          <g filter={`url(#${ids.soft})`} fill="none" strokeLinecap="round">
            <path d="M 37 30 C 31 46 35 62 48 75" stroke="rgba(255,255,255,0.55)" strokeWidth="2.2" />
            <path d="M 83 170 C 89 154 85 138 72 125" stroke="rgba(255,255,255,0.55)" strokeWidth="2.2" />
            <path d="M 81 30 C 85 40 84 50 80 58" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
            <path d="M 39 170 C 35 160 36 150 40 142" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
          </g>
          {/* Neck collar */}
          <rect x="55.6" y="97.6" width="8.8" height="4.8" rx="2.4" fill="rgba(255,255,255,0.10)" stroke="rgba(255,255,255,0.28)" strokeWidth="0.6" />

          {/* Front posts */}
          <rect x="13" y="16" width="4.2" height="168" rx="2.1" fill={`url(#${ids.post})`} />
          <rect x="102.8" y="16" width="4.2" height="168" rx="2.1" fill={`url(#${ids.post})`} />

          {/* Caps */}
          <rect x="7" y="8" width="106" height="12" rx="4.5" fill={`url(#${ids.plate})`} />
          <rect x="7" y="180" width="106" height="12" rx="4.5" fill={`url(#${ids.plate})`} />
          <rect x="10" y="9" width="100" height="1" rx="0.5" fill="rgba(255,255,255,0.22)" />
          <rect x="10" y="190" width="100" height="1" rx="0.5" fill="rgba(255,255,255,0.22)" />
          <rect x="7" y="8" width="106" height="12" rx="4.5" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="0.6" />
          <rect x="7" y="180" width="106" height="12" rx="4.5" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="0.6" />
        </svg>
      </div>
    </div>
  );
}
