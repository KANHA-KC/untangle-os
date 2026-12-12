"use client";

import React, { useMemo, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { buildThreads } from "@/lib/untangleGeometry";
import { LiquidGlass } from "@/components/LiquidGlass";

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
    sorted: { x: 245, y: LINE_Y },
  },
  {
    text: "Internship app",
    colorIndex: 1,
    chaos: { x: 352, y: 46, r: 7 },
    sorted: { x: 460, y: LINE_Y },
  },
  {
    text: "Gym 3×/week",
    colorIndex: 2,
    chaos: { x: 448, y: 146, r: -6 },
    sorted: { x: 680, y: LINE_Y },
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

const VIEW_H = H - VIEW_TOP;
const toPctX = (x: number) => `${(x / W) * 100}%`;
const toPctY = (y: number) => `${((y - VIEW_TOP) / VIEW_H) * 100}%`;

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
      const chips = gsap.utils.toArray<HTMLElement>(".hs-chip", root);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const toChaosVars = (i: number) => {
        const c = CHIPS[i];
        return {
          x: () => ((c.chaos.x - c.sorted.x) / W) * root.clientWidth,
          y: () => ((c.chaos.y - c.sorted.y) / VIEW_H) * root.clientHeight,
          rotation: c.chaos.r,
        };
      };

      if (reduced) {
        paths.forEach((el, i) => {
          el.setAttribute("d", threads[i].straight);
          gsap.set(el, {
            opacity: i === 0 ? 1 : 0,
            stroke: i === 0 ? "var(--text-secondary)" : THREAD_COLORS[i % THREAD_COLORS.length],
            strokeOpacity: i === 0 ? 0.28 : 1,
          });
        });
        chips.forEach((el, i) =>
          gsap.set(el, {
            x: 0,
            y: 0,
            xPercent: -50,
            yPercent: -50,
            rotation: 0,
            scale: 1,
            opacity: CHIPS[i].colorIndex === null ? 0.65 : 1,
          })
        );
        gsap.set(".hs-end, .hs-parking", { opacity: 1 });
        return;
      }

      const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.25, paused: true });

      /* Reset: tangled ball, thoughts scattered via pure transforms, destination ghosted */
      tl.set(".hs-scene", { opacity: 1 })
        .set(".hs-ball", {
          rotation: -18,
          scale: 0.88,
          svgOrigin: `${BALL.cx} ${BALL.cy}`,
        })
        .set(".hs-end, .hs-parking", { opacity: GHOST })
        .set(".hs-end-ring", { scale: 0.35, transformOrigin: "50% 50%" });

      paths.forEach((el, i) =>
        tl.set(
          el,
          {
            attr: { d: threads[i].ball },
            opacity: 1,
            stroke: THREAD_COLORS[i % THREAD_COLORS.length],
            strokeOpacity: 1,
          },
          0
        )
      );

      chips.forEach((el, i) => {
        tl.set(
          el,
          {
            ...toChaosVars(i),
            xPercent: -50,
            yPercent: -50,
            opacity: 0,
            scale: 0.78,
          },
          0
        );
      });

      /* 1. Everything in your head: yarn winds up, thoughts pop & drift organically */
      tl.fromTo(
        paths,
        { strokeDashoffset: 1 },
        {
          strokeDashoffset: 0,
          duration: 1.1,
          ease: "expo.out",
          stagger: 0.035,
        },
        0
      )
        .to(".hs-ball", { rotation: 0, scale: 1, duration: 1.35, ease: "power4.out" }, 0)
        .to(
          chips,
          {
            opacity: 1,
            scale: 1,
            duration: 0.48,
            ease: "back.out(1.45)",
            stagger: 0.055,
          },
          0.25
        );

      // Gentle staggered weightless drift while tangled
      chips.forEach((el, i) => {
        const dir = i % 2 === 0 ? -1 : 1;
        tl.to(
          el,
          {
            y: `+=${dir * 7}`,
            rotation: `+=${dir * 2.4}`,
            duration: 0.85,
            ease: "sine.inOut",
            yoyo: true,
            repeat: 1,
          },
          0.85 + i * 0.06
        );
      });

      /* 2. Untangle: smooth curved-arc physics into one calm single line */
      paths.forEach((el, i) => {
        tl.to(
          el,
          {
            attr: { d: threads[i].straight },
            duration: 1.45,
            ease: "expo.inOut",
          },
          2.65 + i * 0.03
        );
      });
      tl.to(
        paths[0],
        {
          stroke: "var(--text-secondary)",
          strokeOpacity: 0.28,
          duration: 0.7,
          ease: "power2.out",
        },
        3.55
      );
      tl.to(
        paths.slice(1),
        {
          opacity: 0,
          duration: 0.4,
          ease: "power2.out",
        },
        3.75
      );

      // Split X & Y eases create a natural curved flight path instead of linear motion
      chips.forEach((el, i) => {
        const tStart = 2.8 + i * 0.055;
        const targetOpacity = CHIPS[i].colorIndex === null ? 0.65 : 1;
        tl.to(
          el,
          {
            x: 0,
            duration: 1.3,
            ease: "expo.inOut",
          },
          tStart
        )
          .to(
            el,
            {
              y: 0,
              duration: 1.22,
              ease: "power3.inOut",
            },
            tStart
          )
          .to(
            el,
            {
              rotation: 0,
              opacity: targetOpacity,
              duration: 1.15,
              ease: "power3.out",
            },
            tStart
          )
          // Soft magnetic settle on arrival
          .fromTo(
            el,
            { scale: 0.95 },
            { scale: 1, duration: 0.35, ease: "back.out(1.7)" },
            tStart + 1.0
          );
      });

      /* 3. Single line lands on Today with an elastic ring settle */
      tl.to(".hs-end", { opacity: 1, duration: 0.4, ease: "power2.out" }, 4.05)
        .to(".hs-end-ring", { scale: 1, duration: 0.75, ease: "elastic.out(1, 0.55)" }, 4.05)
        .to(".hs-parking", { opacity: 1, duration: 0.45, ease: "power2.out" }, 4.25);

      /* 4. Rest on the calm single line, then breathe out before next loop */
      tl.to(".hs-scene", { opacity: 0, duration: 0.55, ease: "power2.inOut" }, 7.9)
        .to(".hs-end, .hs-parking", { opacity: GHOST, duration: 0.55, ease: "power2.inOut" }, 7.9);

      const handleResize = () => tl.invalidate();
      window.addEventListener("resize", handleResize);

      const io = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) tl.play();
        else tl.pause();
      });
      io.observe(root);

      return () => {
        io.disconnect();
        window.removeEventListener("resize", handleResize);
      };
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
          <g className="hs-ball will-change-transform">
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

        </g>
      </svg>

      {/* Real Apple Liquid Glass Thought Pills (HTML layer so SVG displacement refraction works over the line) */}
      <div className="hs-scene pointer-events-none absolute inset-0 max-sm:hidden">
        {CHIPS.map((c) => {
          const accent =
            c.colorIndex === null ? "var(--text-secondary)" : THREAD_COLORS[c.colorIndex];
          return (
            <div
              key={c.text}
              className="hs-chip absolute opacity-0 will-change-transform"
              style={{ left: toPctX(c.sorted.x), top: toPctY(c.sorted.y) }}
            >
              <LiquidGlass
                variant="pill"
                options={{ scale: -40, chroma: 1, border: 0.08, blur: 1.5, saturate: 1.2, fallbackBlur: 8 }}
                className="inline-flex items-center gap-2.5 px-4 py-1.5"
              >
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                <span className="whitespace-nowrap text-[13px] font-normal tracking-[-0.01em] text-[var(--text-primary)]">
                  {c.text}
                </span>
              </LiquidGlass>
            </div>
          );
        })}
      </div>
    </div>
  );
}
