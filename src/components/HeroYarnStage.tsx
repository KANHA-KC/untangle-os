"use client";

import React, { useMemo, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { buildThreads } from "@/lib/untangleGeometry";

gsap.registerPlugin(useGSAP);

/* ------------------------------------------------------------------
   Stage geometry (SVG viewBox 0 0 1200 340)
   Left: a ball of tangled yarn with scattered thoughts around it.
   Right: the same yarn pulled into one calm, single horizontal line.
   ------------------------------------------------------------------ */
const W = 1200;
const H = 340;
const VIEW_TOP = 20;
const LINE_Y = 175;
const BALL = { cx: 260, cy: LINE_Y, r: 108 };
const LINE_FROM = 120;
const LINE_TO = 1020;

const THREAD_COLORS = [
  "var(--accent-slate)",
  "var(--accent-terracotta)",
  "var(--accent-sage)",
] as const;

const THREADS_COUNT = 9;

type Chip = {
  text: string;
  colorIndex: number | null; // null = goes to the Parking Lot
  chaos: { x: number; y: number; r: number };
  sorted: { x: number; y: number };
};

/** Thoughts from a typical brain dump: where they float, and where they land on the single line. */
const CHIPS: Chip[] = [
  {
    text: "Midterm prep",
    colorIndex: 0,
    chaos: { x: 118, y: 66, r: -8 },
    sorted: { x: 260, y: LINE_Y },
  },
  {
    text: "Internship app",
    colorIndex: 1,
    chaos: { x: 352, y: 46, r: 7 },
    sorted: { x: 470, y: LINE_Y },
  },
  {
    text: "Gym 3×/week",
    colorIndex: 2,
    chaos: { x: 448, y: 146, r: -6 },
    sorted: { x: 685, y: LINE_Y },
  },
  {
    text: "Sleep by 12",
    colorIndex: 2,
    chaos: { x: 146, y: 292, r: -5 },
    sorted: { x: 890, y: LINE_Y },
  },
  {
    text: "Startup idea",
    colorIndex: null,
    chaos: { x: 470, y: 292, r: 6 },
    sorted: { x: 780, y: 282 },
  },
  {
    text: "Learn guitar",
    colorIndex: null,
    chaos: { x: 440, y: 224, r: -10 },
    sorted: { x: 930, y: 282 },
  },
];

/** Resting opacity of the destination track before the yarn lands on it */
const GHOST = 0.32;

const chipWidth = (text: string) => Math.round(text.length * 8.4 + 34);

export function HeroYarnStage() {
  const stageRef = useRef<HTMLDivElement>(null);

  const threads = useMemo(
    () =>
      buildThreads({
        threads: THREADS_COUNT,
        anchors: 14,
        cx: BALL.cx,
        cy: BALL.cy,
        radius: BALL.r,
        lineFrom: LINE_FROM,
        lineTo: LINE_TO,
        // All threads converge onto one exact single horizontal line
        lineY: LINE_Y,
      }),
    []
  );

  useGSAP(
    () => {
      const root = stageRef.current;
      if (!root) return;

      const paths = gsap.utils.toArray<SVGPathElement>(".hs-thread", root);
      const chips = gsap.utils.toArray<SVGGElement>(".hs-chip", root);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const toSorted = (el: SVGGElement, i: number) => ({
        x: CHIPS[i].sorted.x - chipWidth(CHIPS[i].text) / 2,
        y: CHIPS[i].sorted.y - 17,
        rotation: 0,
      });

      if (reduced) {
        paths.forEach((el, i) => {
          el.setAttribute("d", threads[i].straight);
          gsap.set(el, { opacity: i === 0 ? 1 : 0 });
        });
        chips.forEach((el, i) =>
          gsap.set(el, {
            ...toSorted(el, i),
            opacity: CHIPS[i].colorIndex === null ? 0.6 : 1,
          })
        );
        gsap.set(".hs-end, .hs-parking", { opacity: 1 });
        return;
      }

      const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.2, paused: true });

      /* Reset: tangled ball, thoughts scattered, destination ghosted */
      tl.set(".hs-scene", { opacity: 1 })
        .set(".hs-ball", {
          rotation: -24,
          scale: 0.9,
          svgOrigin: `${BALL.cx} ${BALL.cy}`,
        })
        .set(".hs-end, .hs-parking", { opacity: GHOST })
        .set(".hs-end-ring", { scale: 0.4, transformOrigin: "50% 50%" });
      paths.forEach((el, i) =>
        tl.set(el, { attr: { d: threads[i].ball }, opacity: 1 }, 0)
      );
      chips.forEach((el, i) => {
        const c = CHIPS[i];
        tl.set(
          el,
          {
            x: c.chaos.x - chipWidth(c.text) / 2,
            y: c.chaos.y - 17,
            rotation: c.chaos.r,
            svgOrigin: "0 0",
            opacity: 0,
            scale: 0.72,
          },
          0
        );
      });

      /* 1. Everything in your head: yarn winds up, thoughts pop in */
      tl.fromTo(
        paths,
        { strokeDashoffset: 1 },
        {
          strokeDashoffset: 0,
          duration: 1.2,
          ease: "power2.out",
          stagger: 0.04,
        },
        0
      )
        .to(".hs-ball", { rotation: 0, scale: 1, duration: 1.5, ease: "power3.out" }, 0)
        .to(
          chips,
          {
            opacity: 1,
            scale: 1,
            duration: 0.5,
            ease: "back.out(2)",
            stagger: 0.07,
          },
          0.3
        )
        .to(
          chips,
          {
            y: "-=6",
            duration: 0.9,
            ease: "sine.inOut",
            yoyo: true,
            repeat: 1,
            stagger: 0.05,
          },
          1.1
        );

      /* 2. Untangle: all threads pull into one calm single line */
      paths.forEach((el, i) => {
        tl.to(
          el,
          {
            attr: { d: threads[i].straight },
            duration: 1.7,
            ease: "power2.inOut",
          },
          2.9 + i * 0.04
        );
      });
      tl.to(
        paths.slice(1),
        {
          opacity: 0,
          duration: 0.45,
          ease: "sine.out",
        },
        4.15
      );
      chips.forEach((el, i) => {
        tl.to(
          el,
          {
            ...toSorted(el, i),
            opacity: CHIPS[i].colorIndex === null ? 0.65 : 1,
            duration: 1.35,
            ease: "power3.inOut",
          },
          3.15 + i * 0.06
        );
      });

      /* 3. Single line lands on Today; extras wait in the Parking Lot */
      tl.to(".hs-end", { opacity: 1, duration: 0.45, ease: "power2.out" }, 4.5)
        .to(".hs-end-ring", { scale: 1, duration: 0.6, ease: "back.out(2.2)" }, 4.5)
        .to(".hs-parking", { opacity: 1, duration: 0.5, ease: "power2.out" }, 4.7);

      /* 4. Rest on the calm single line, then reset */
      tl.to(".hs-scene", { opacity: 0, duration: 0.5, ease: "power2.in" }, 8.4)
        .to(".hs-end, .hs-parking", { opacity: GHOST, duration: 0.5 }, 8.4);

      const io = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) tl.play();
        else tl.pause();
      });
      io.observe(root);

      return () => io.disconnect();
    },
    { scope: stageRef, dependencies: [threads] }
  );

  return (
    <div
      ref={stageRef}
      className="hero-stagger relative mx-auto mt-4 w-full max-w-6xl select-none sm:mt-6"
      role="img"
      aria-label="Scattered thoughts around a tangled ball of yarn unravel into one calm, single horizontal line for Today. Extra ideas wait in a Parking Lot."
    >
      {/* Soft warm glow behind the illustration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[10%] inset-y-[5%] -z-10 rounded-full bg-[var(--accent-terracotta)] opacity-[0.07] blur-3xl"
      />

      <svg
        className="block h-auto w-full overflow-visible"
        viewBox={`0 ${VIEW_TOP} ${W} ${H - VIEW_TOP}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        style={{
          fontFamily: "var(--font-sans), ui-sans-serif, system-ui, sans-serif",
        }}
      >
        {/* Single endpoint + label */}
        <g className="hs-end" opacity={GHOST}>
          <circle
            className="hs-end-ring"
            cx={LINE_TO + 18}
            cy={LINE_Y}
            r="14"
            fill="var(--accent-terracotta)"
            fillOpacity={0.14}
          />
          <circle cx={LINE_TO + 18} cy={LINE_Y} r="7" fill="var(--accent-terracotta)" />
          <text
            x={LINE_TO + 44}
            y={LINE_Y + 6}
            fontSize="19"
            fontWeight="600"
            fill="var(--text-primary)"
          >
            Today
          </text>
        </g>

        {/* Parking Lot tray */}
        <g className="hs-parking" opacity={GHOST}>
          <rect
            x={700}
            y={250}
            width={330}
            height={64}
            rx={18}
            fill="var(--bg-subtle)"
            stroke="var(--text-secondary)"
            strokeOpacity={0.35}
            strokeDasharray="5 6"
          />
          <text
            x={LINE_TO + 44}
            y={287}
            fontSize="14"
            fontWeight="500"
            fill="var(--text-secondary)"
          >
            Parking Lot
          </text>
        </g>

        <g className="hs-scene">
          {/* The yarn: 9 threads weaving into one calm single line */}
          <g className="hs-ball">
            {threads.map((t, i) => (
              <path
                key={i}
                className="hs-thread"
                d={t.ball}
                stroke={THREAD_COLORS[i % THREAD_COLORS.length]}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
                strokeDasharray="1 1"
              />
            ))}
          </g>

          {/* Thought chips */}
          {CHIPS.map((c) => {
            const w = chipWidth(c.text);
            const accent =
              c.colorIndex === null ? "var(--text-secondary)" : THREAD_COLORS[c.colorIndex];
            return (
              <g key={c.text} className="hs-chip max-sm:hidden" opacity={0}>
                <rect
                  width={w}
                  height={34}
                  rx={17}
                  fill="var(--bg-surface)"
                  stroke="var(--border-hairline)"
                  strokeWidth="1.2"
                  style={{
                    filter: "drop-shadow(0 4px 10px rgba(28,27,26,0.10))",
                  }}
                />
                <circle cx={16} cy={17} r={4.5} fill={accent} />
                <text x={27} y={22} fontSize="14" fontWeight="500" fill="var(--text-primary)">
                  {c.text}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
