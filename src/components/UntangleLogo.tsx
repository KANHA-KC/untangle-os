"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  MONOGRAM_DOT,
  MONOGRAM_LEAD_PATH,
  MONOGRAM_THREAD_PATH,
  WORDMARK_DOT,
  WORDMARK_LEAD_PATH,
  WORDMARK_T_CROSS_PATH,
  WORDMARK_THREAD_PATH,
} from "@/lib/untangleGeometry";

gsap.registerPlugin(useGSAP);

/**
 * The Untangle logo: the wordmark itself rendered as a single,
 * continuous monoline thread flowing into a grounded terracotta anchor dot.
 */

interface UntangleLogoProps {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  wordmark?: string;
  badge?: boolean;
  interactive?: boolean;
  animateOnMount?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: {
    wordmarkClass: "h-7 w-auto",
    monogramClass: "h-5 w-auto",
    badgeClass: "size-8",
    osText: "text-[11px]",
  },
  md: {
    wordmarkClass: "h-8 w-auto",
    monogramClass: "h-6 w-auto",
    badgeClass: "size-9",
    osText: "text-xs",
  },
  lg: {
    wordmarkClass: "h-10 w-auto",
    monogramClass: "h-7 w-auto",
    badgeClass: "size-11",
    osText: "text-xs",
  },
} as const;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function animateThreadDraw(root: HTMLElement, durationScale: number) {
  const lead = root.querySelector<SVGPathElement>(".thread-lead");
  const word = root.querySelector<SVGPathElement>(".thread-word");
  const cross = root.querySelector<SVGPathElement>(".thread-cross");
  if (!lead || !word) return null;

  const leadLen = lead.getTotalLength();
  const wordLen = word.getTotalLength();
  const crossLen = cross?.getTotalLength() ?? 0;

  const tl = gsap.timeline({ defaults: { ease: "sine.inOut" } });
  tl.set(lead, { strokeDasharray: leadLen, strokeDashoffset: leadLen })
    .set(word, { strokeDasharray: wordLen, strokeDashoffset: wordLen });
  if (cross) {
    tl.set(cross, { strokeDasharray: crossLen, strokeDashoffset: crossLen });
  }

  tl.to(lead, { strokeDashoffset: 0, duration: 0.24 * durationScale }, 0)
    .to(word, { strokeDashoffset: 0, duration: 0.85 * durationScale }, 0.14 * durationScale);

  if (cross) {
    tl.to(
      cross,
      { strokeDashoffset: 0, duration: 0.22 * durationScale, ease: "power2.out" },
      0.82 * durationScale
    );
  }

  tl.fromTo(
    ".thread-dot",
    { scale: 0.75, transformOrigin: "50% 50%" },
    { scale: 1, duration: 0.3 * durationScale, ease: "power2.out" },
    0.92 * durationScale
  );

  return tl;
}

export function UntangleLogo({
  size = "sm",
  showWordmark = true,
  wordmark = "Untangle",
  badge = false,
  interactive = true,
  animateOnMount = false,
  className = "",
}: UntangleLogoProps) {
  const rootRef = useRef<HTMLSpanElement>(null);

  const { contextSafe } = useGSAP(
    () => {
      if (!animateOnMount || prefersReducedMotion() || !rootRef.current) return;
      animateThreadDraw(rootRef.current, 1.1);
    },
    { scope: rootRef }
  );

  const handleMouseEnter = contextSafe((e: React.MouseEvent<HTMLSpanElement>) => {
    if (!interactive || prefersReducedMotion()) return;
    const host = e.currentTarget;
    if (host.dataset.drawing) return;
    host.dataset.drawing = "1";

    const tl = animateThreadDraw(host, 0.8);
    if (tl) {
      tl.eventCallback("onComplete", () => {
        delete host.dataset.drawing;
      });
    } else {
      delete host.dataset.drawing;
    }
  });

  const dims = SIZE_MAP[size];
  const showOsSuffix = showWordmark && wordmark.toLowerCase().includes("os");

  const threadWordmark = (
    <svg
      className={`${dims.wordmarkClass} overflow-visible`}
      viewBox="0 0 156 38"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={wordmark}
    >
      <path
        className="thread-lead"
        d={WORDMARK_LEAD_PATH}
        stroke="var(--accent-terracotta)"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        className="thread-word"
        d={WORDMARK_THREAD_PATH}
        stroke="var(--text-primary)"
        strokeWidth="2.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="thread-cross"
        d={WORDMARK_T_CROSS_PATH}
        stroke="var(--accent-terracotta)"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle
        className="thread-dot"
        cx={WORDMARK_DOT.cx}
        cy={WORDMARK_DOT.cy}
        r={WORDMARK_DOT.r}
        fill="var(--accent-terracotta)"
      />
    </svg>
  );

  const threadMonogram = (
    <svg
      className={`${dims.monogramClass} overflow-visible`}
      viewBox="0 0 36 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        className="thread-lead"
        d={MONOGRAM_LEAD_PATH}
        stroke="var(--accent-terracotta)"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        className="thread-word"
        d={MONOGRAM_THREAD_PATH}
        stroke="var(--text-primary)"
        strokeWidth="2.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        className="thread-dot"
        cx={MONOGRAM_DOT.cx}
        cy={MONOGRAM_DOT.cy}
        r={MONOGRAM_DOT.r}
        fill="var(--accent-terracotta)"
      />
    </svg>
  );

  if (!showWordmark) {
    return (
      <span
        ref={rootRef}
        onMouseEnter={handleMouseEnter}
        className={`inline-flex items-center ${className}`}
      >
        {badge ? (
          <span
            className={`flex ${dims.badgeClass} shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/85`}
          >
            {threadMonogram}
          </span>
        ) : (
          threadMonogram
        )}
      </span>
    );
  }

  return (
    <span
      ref={rootRef}
      onMouseEnter={handleMouseEnter}
      className={`inline-flex items-center gap-1.5 ${className}`}
    >
      {threadWordmark}
      {showOsSuffix && (
        <span
          className={`rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-medium text-[var(--text-secondary)] ${dims.osText}`}
        >
          OS
        </span>
      )}
    </span>
  );
}
