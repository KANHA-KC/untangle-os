"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  LOADER_BALL_THREADS,
  THREAD_COLORS,
  WORDMARK_DOT,
  WORDMARK_LEAD_PATH,
  WORDMARK_T_CROSS_PATH,
  WORDMARK_THREAD_PATH,
} from "@/lib/untangleGeometry";

gsap.registerPlugin(useGSAP);

interface ThreadLoaderProps {
  message?: string;
  fullScreen?: boolean;
}

/**
 * Calm, unhurried handwriting loader:
 * Begins with a small ball of tangled threads on the left that gently
 * unspools into a single thread writing "Untangle." smoothly across the horizon.
 */
export function ThreadLoader({ message, fullScreen = false }: ThreadLoaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = containerRef.current;
      if (!root) return;

      const ballThreads = Array.from(root.querySelectorAll<SVGPathElement>(".ld-ball-thread"));
      const bridge = root.querySelector<SVGPathElement>(".ld-bridge");
      const lead = root.querySelector<SVGPathElement>(".ld-wm-lead");
      const word = root.querySelector<SVGPathElement>(".ld-wm-word");
      const cross = root.querySelector<SVGPathElement>(".ld-wm-cross");
      if (!bridge || !lead || !word || !cross) return;

      const ballLens = ballThreads.map((el) => el.getTotalLength());
      const bridgeLen = bridge.getTotalLength();
      const leadLen = lead.getTotalLength();
      const wordLen = word.getTotalLength();
      const crossLen = cross.getTotalLength();

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (reduced) {
        ballThreads.forEach((el, i) =>
          gsap.set(el, { strokeDasharray: ballLens[i], strokeDashoffset: 0, opacity: 0.75 })
        );
        gsap.set(bridge, { strokeDasharray: bridgeLen, strokeDashoffset: 0, opacity: 1 });
        gsap.set(lead, { strokeDasharray: leadLen, strokeDashoffset: 0, opacity: 1 });
        gsap.set(word, { strokeDasharray: wordLen, strokeDashoffset: 0, opacity: 1 });
        gsap.set(cross, { strokeDasharray: crossLen, strokeDashoffset: 0, opacity: 1 });
        gsap.set(".ld-dot", { scale: 1, opacity: 1 });
        return;
      }

      const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.35 });

      // Initialize exact pixel dash lengths
      tl.set(".ld-stage", { opacity: 1 })
        .set(".ld-ball", { rotation: -20, scale: 0.9, opacity: 0, svgOrigin: "32 34" })
        .set(bridge, { strokeDasharray: bridgeLen, strokeDashoffset: bridgeLen, opacity: 0 })
        .set(lead, { strokeDasharray: leadLen, strokeDashoffset: leadLen, opacity: 0 })
        .set(word, { strokeDasharray: wordLen, strokeDashoffset: wordLen, opacity: 0 })
        .set(cross, { strokeDasharray: crossLen, strokeDashoffset: crossLen, opacity: 0 })
        .set(".ld-dot", { scale: 0.4, opacity: 0, transformOrigin: "50% 50%" })
        .set(".ld-ripple", { scale: 1, opacity: 0, transformOrigin: "50% 50%" });

      ballThreads.forEach((el, i) => {
        tl.set(el, { strokeDasharray: ballLens[i], strokeDashoffset: ballLens[i], opacity: 0.85 }, 0);
      });

      // 1. Tangled ball appears softly on the left (0s -> 0.55s)
      tl.to(".ld-ball", { opacity: 1, scale: 1, rotation: 0, duration: 0.45, ease: "sine.out" }, 0);
      ballThreads.forEach((el, i) => {
        tl.to(el, { strokeDashoffset: 0, duration: 0.52, ease: "sine.out" }, i * 0.045);
      });

      // 2. Ball gently rotates & softens as a single terracotta thread unspools out of it (0.45s -> 2.35s)
      tl.to(
        ".ld-ball",
        { rotation: 110, scale: 0.72, opacity: 0.3, duration: 1.9, ease: "sine.inOut" },
        0.48
      )
        .set(bridge, { opacity: 1 }, 0.44)
        .to(bridge, { strokeDashoffset: 0, duration: 0.24, ease: "sine.inOut" }, 0.44)
        .set(lead, { opacity: 1 }, 0.62)
        .to(lead, { strokeDashoffset: 0, duration: 0.28, ease: "sine.inOut" }, 0.62)

        // 3. Smooth, unhurried handwriting across "Untangle" (0.85s -> 2.55s)
        .set(word, { opacity: 1 }, 0.85)
        .to(word, { strokeDashoffset: 0, duration: 1.7, ease: "sine.inOut" }, 0.85)

        // 4. Soft t-crossbar glides in right as writing completes (2.38s -> 2.7s)
        .set(cross, { opacity: 1 }, 2.38)
        .to(cross, { strokeDashoffset: 0, duration: 0.32, ease: "power2.out" }, 2.38)

        // 5. Terracotta anchor dot settles with a gentle breath ripple (2.6s -> 3.55s)
        .to(".ld-dot", { scale: 1, opacity: 1, duration: 0.4, ease: "power2.out" }, 2.6)
        .fromTo(
          ".ld-ripple",
          { scale: 1, opacity: 0.24 },
          { scale: 3.4, opacity: 0, duration: 0.95, ease: "sine.out" },
          2.66
        )

        // 6. Rest calmly in legibility, then dissolve softly before next breath (3.65s -> 4.2s)
        .to(".ld-stage", { opacity: 0, duration: 0.55, ease: "sine.inOut" }, 3.65);
    },
    { scope: containerRef }
  );

  const inner = (
    <div
      ref={containerRef}
      className="inline-flex flex-col items-center justify-center select-none"
      role="status"
      aria-live="polite"
      aria-label={message || "Loading"}
    >
      <svg
        className={`overflow-visible ${
          fullScreen ? "w-[min(86vw,500px)] h-36" : "w-72 h-24"
        }`}
        viewBox="0 0 220 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Subtle ghost trace of the wordmark */}
        <g transform="translate(50, 14)" opacity={0.1}>
          <path
            d={WORDMARK_LEAD_PATH}
            stroke="var(--text-secondary)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d={WORDMARK_THREAD_PATH}
            stroke="var(--text-secondary)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={WORDMARK_T_CROSS_PATH}
            stroke="var(--text-secondary)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>

        <g className="ld-stage">
          {/* Beginning: small ball of tangled threads on the left */}
          <g className="ld-ball">
            {LOADER_BALL_THREADS.map((t, i) => (
              <path
                key={i}
                className="ld-ball-thread"
                d={t.ball}
                stroke={THREAD_COLORS[i % THREAD_COLORS.length]}
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </g>

          {/* Smooth bridge thread unspooling from the ball into the wordmark */}
          <path
            className="ld-bridge"
            d="M 41 34 C 45 34, 48 33.5, 52 33"
            stroke="var(--accent-terracotta)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />

          {/* Continuous "Untangle." handwriting wordmark */}
          <g transform="translate(50, 14)">
            <path
              className="ld-wm-lead"
              d={WORDMARK_LEAD_PATH}
              stroke="var(--accent-terracotta)"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              className="ld-wm-word"
              d={WORDMARK_THREAD_PATH}
              stroke="var(--text-primary)"
              strokeWidth="2.15"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              className="ld-wm-cross"
              d={WORDMARK_T_CROSS_PATH}
              stroke="var(--accent-terracotta)"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <circle
              className="ld-ripple"
              cx={WORDMARK_DOT.cx}
              cy={WORDMARK_DOT.cy}
              r={WORDMARK_DOT.r}
              fill="var(--accent-terracotta)"
              opacity={0}
            />
            <circle
              className="ld-dot"
              cx={WORDMARK_DOT.cx}
              cy={WORDMARK_DOT.cy}
              r={WORDMARK_DOT.r}
              fill="var(--accent-terracotta)"
            />
          </g>
        </g>
      </svg>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="animate-overlay-in fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-canvas)] px-4">
        {inner}
      </div>
    );
  }

  return inner;
}
