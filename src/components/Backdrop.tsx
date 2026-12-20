"use client";

import React from "react";
import type { BackdropId } from "@/lib/personalization";

/**
 * Decorative graphic behind the workspace. Colored from the palette tokens, so it follows the
 * palette, the highlight and light/dark mode. Purely visual: hidden from assistive tech.
 */
export function BackdropArt({ id, className = "" }: { id: BackdropId; className?: string }) {
  if (id === "plain") return null;
  const pid = `bd-${id}`;
  const ink = "var(--text-primary)";
  const a = "var(--accent-lime)";
  const b = "var(--accent-lilac)";
  const c = "var(--accent-sky)";
  const d = "var(--accent-terracotta)";

  let body: React.ReactNode = null;
  switch (id) {
    case "aurora":
      return (
        <div className={`backdrop-aurora ${className}`} aria-hidden="true">
          <span style={{ background: a, left: "-8%", top: "-12%" }} />
          <span style={{ background: b, right: "-10%", top: "10%" }} />
          <span style={{ background: c, left: "30%", bottom: "-20%" }} />
        </div>
      );
    case "dots":
      body = (
        <>
          <pattern id={pid} width="26" height="26" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.6" fill={ink} />
          </pattern>
          <rect width="100%" height="100%" fill={`url(#${pid})`} />
        </>
      );
      break;
    case "grid":
      body = (
        <>
          <pattern id={pid} width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M32 0H0V32" fill="none" stroke={ink} strokeWidth="0.8" />
          </pattern>
          <pattern id={`${pid}-big`} width="160" height="160" patternUnits="userSpaceOnUse">
            <rect width="160" height="160" fill={`url(#${pid})`} />
            <path d="M160 0H0V160" fill="none" stroke={ink} strokeWidth="1.6" />
          </pattern>
          <rect width="100%" height="100%" fill={`url(#${pid}-big)`} />
        </>
      );
      break;
    case "threads":
      body = (
        <g fill="none" strokeWidth="2.4" strokeLinecap="round">
          <path d="M-50 180 C 200 60, 380 320, 640 180 S 1100 40, 1500 220" stroke={a} />
          <path d="M-50 420 C 260 300, 420 560, 760 420 S 1200 300, 1500 480" stroke={b} />
          <path d="M-50 700 C 180 620, 480 820, 800 690 S 1240 560, 1500 760" stroke={c} />
          <path d="M-50 260 C 220 150, 360 400, 660 260 S 1120 120, 1500 300" stroke={ink} strokeOpacity="0.25" strokeWidth="1.2" />
          <path d="M-50 560 C 240 460, 460 700, 780 560 S 1220 440, 1500 620" stroke={ink} strokeOpacity="0.25" strokeWidth="1.2" />
        </g>
      );
      break;
    case "confetti": {
      const shapes: React.ReactNode[] = [];
      const fills = [a, b, c, d];
      for (let i = 0; i < 46; i++) {
        // Deterministic scatter (no hydration mismatch)
        const x = (i * 271) % 1440;
        const y = (i * 419 + (i % 5) * 37) % 900;
        const f = fills[i % 4];
        const r = (i * 47) % 360;
        const k = i % 3;
        shapes.push(
          <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
            {k === 0 && <rect x="-7" y="-3" width="14" height="6" rx="3" fill={f} />}
            {k === 1 && <circle r="5" fill={f} />}
            {k === 2 && <path d="M0 -7 L6 5 L-6 5 Z" fill={f} />}
          </g>
        );
      }
      body = <g>{shapes}</g>;
      break;
    }
    case "topo":
      body = (
        <g fill="none" stroke={ink} strokeWidth="1.1">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <path
              key={`a${i}`}
              d={`M${1100 - i * 34} 160 C ${1260 + i * 30} ${40 - i * 20}, ${1460 + i * 26} ${260 + i * 20}, ${1300 + i * 22} ${400 + i * 26} C ${1160 + i * 10} ${520 + i * 20}, ${980 - i * 30} ${380 + i * 14}, ${1100 - i * 34} 160 Z`}
            />
          ))}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={`b${i}`}
              d={`M${120 - i * 26} ${640 - i * 20} C ${260 + i * 16} ${520 - i * 28}, ${460 + i * 30} ${620 + i * 10}, ${400 + i * 26} ${760 + i * 24} C ${320 + i * 14} ${880 + i * 24}, ${60 - i * 30} ${820 + i * 20}, ${120 - i * 26} ${640 - i * 20} Z`}
            />
          ))}
        </g>
      );
      break;
    case "stars": {
      const stars: React.ReactNode[] = [];
      for (let i = 0; i < 70; i++) {
        const x = (i * 337) % 1440;
        const y = (i * 211 + (i % 7) * 29) % 900;
        const s = 1 + (i % 4);
        stars.push(
          i % 6 === 0 ? (
            <path
              key={i}
              className="backdrop-twinkle"
              style={{ animationDelay: `${(i % 9) * 0.6}s` }}
              d={`M${x} ${y - 7} Q${x} ${y} ${x + 7} ${y} Q${x} ${y} ${x} ${y + 7} Q${x} ${y} ${x - 7} ${y} Q${x} ${y} ${x} ${y - 7} Z`}
              fill={i % 12 === 0 ? a : b}
            />
          ) : (
            <circle key={i} cx={x} cy={y} r={s * 0.7} fill={ink} />
          )
        );
      }
      body = (
        <g>
          <circle cx="1250" cy="150" r="56" fill={a} opacity="0.85" />
          <circle cx="1278" cy="130" r="50" fill="var(--bg-canvas)" />
          {stars}
        </g>
      );
      break;
    }
    case "garden": {
      const items: React.ReactNode[] = [];
      for (let i = 0; i < 30; i++) {
        const x = (i * 293) % 1440;
        const y = (i * 389 + (i % 4) * 53) % 900;
        const r = (i * 61) % 360;
        items.push(
          <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
            {i % 3 === 0 ? (
              <g>
                {[0, 72, 144, 216, 288].map((deg) => (
                  <ellipse key={deg} cx="0" cy="-8" rx="5" ry="8" fill={i % 2 ? b : c} transform={`rotate(${deg})`} />
                ))}
                <circle r="4" fill={a} />
              </g>
            ) : (
              <path d="M0 0 C 10 -14, 26 -14, 30 0 C 26 14, 10 14, 0 0 Z M0 0 L 26 0" fill={i % 2 ? a : "var(--accent-sage)"} stroke={ink} strokeOpacity="0.3" strokeWidth="1" />
            )}
          </g>
        );
      }
      body = <g>{items}</g>;
      break;
    }
  }

  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg"
    >
      {body}
    </svg>
  );
}

/** Fixed full-screen layer behind the app. Sits under content via negative z-index. */
export function WorkspaceBackdrop({ id, intensity }: { id: BackdropId; intensity: number }) {
  if (id === "plain") return null;
  // Line patterns need less opacity than soft color clouds to feel equally present.
  const max = id === "aurora" ? 0.75 : id === "stars" ? 0.75 : id === "confetti" || id === "garden" ? 0.5 : 0.32;
  const opacity = Math.max(0.05, Math.min(1, intensity / 100)) * max;
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" style={{ opacity }} aria-hidden="true">
      <BackdropArt id={id} className="absolute inset-0 size-full" />
    </div>
  );
}
