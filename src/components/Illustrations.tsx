"use client";

import React from "react";

/** Warm botanical / desk micrographic for Onboarding & Today Hero */
export function DeskAtmosphereIllustration({ className = "w-28 h-20" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M10 68 H110"
        stroke="var(--border-hairline)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <rect
        x="22"
        y="46"
        width="18"
        height="22"
        rx="4"
        fill="var(--bg-subtle)"
        stroke="var(--text-secondary)"
        strokeWidth="1.25"
      />
      <path
        d="M40 51 C45 51, 45 61, 40 61"
        stroke="var(--text-secondary)"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M28 40 C26 36, 31 33, 29 28"
        stroke="var(--accent-terracotta)"
        strokeOpacity="0.6"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M34 41 C33 37, 37 35, 35 30"
        stroke="var(--accent-terracotta)"
        strokeOpacity="0.45"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M54 68 L58 50 L82 50 L86 68 Z"
        fill="var(--bg-surface)"
        stroke="var(--text-primary)"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path d="M70 50 V68" stroke="var(--border-hairline)" strokeWidth="1.25" />
      <path
        d="M96 68 C96 52, 98 38, 102 24"
        stroke="var(--accent-sage)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M97 48 C89 45, 87 38, 94 37 C97 37, 98 43, 97 48 Z"
        fill="var(--accent-sage)"
        fillOpacity="0.25"
        stroke="var(--accent-sage)"
        strokeWidth="1.2"
      />
      <path
        d="M100 36 C107 32, 110 25, 103 24 C100 24, 99 30, 100 36 Z"
        fill="var(--accent-sage)"
        fillOpacity="0.25"
        stroke="var(--accent-sage)"
        strokeWidth="1.2"
      />
    </svg>
  );
}

/** Stepping stones & quiet path illustration for Path & Priorities */
export function PathCompassIllustration({ className = "w-28 h-16" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M12 58 H108"
        stroke="var(--border-hairline)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Winding calm trail */}
      <path
        d="M22 58 C34 46, 52 50, 66 36 C78 24, 90 28, 98 20"
        stroke="var(--accent-terracotta)"
        strokeOpacity="0.7"
        strokeWidth="1.5"
        strokeDasharray="3 4"
        strokeLinecap="round"
      />
      {/* Stepping pebbles */}
      <ellipse cx="32" cy="54" rx="7" ry="3.5" fill="var(--bg-subtle)" stroke="var(--text-secondary)" strokeWidth="1.15" />
      <ellipse cx="56" cy="46" rx="6" ry="3" fill="var(--bg-subtle)" stroke="var(--text-secondary)" strokeWidth="1.15" />
      {/* Small destination flag / sprout */}
      <path d="M98 58 V18" stroke="var(--text-primary)" strokeWidth="1.3" strokeLinecap="round" />
      <path
        d="M98 18 L110 23 L98 28 Z"
        fill="var(--accent-sage)"
        fillOpacity="0.3"
        stroke="var(--accent-sage)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="84" cy="20" r="5" fill="var(--accent-ochre)" fillOpacity="0.28" stroke="var(--accent-ochre)" strokeWidth="1.2" />
    </svg>
  );
}

/** Floating paper sheets & pen for Brain Dump & Triage */
export function DumpNotebookIllustration({ className = "w-28 h-16" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M14 58 H106"
        stroke="var(--border-hairline)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Back sheet */}
      <rect
        x="30"
        y="18"
        width="34"
        height="38"
        rx="5"
        transform="rotate(-6 30 18)"
        fill="var(--bg-subtle)"
        stroke="var(--text-secondary)"
        strokeOpacity="0.6"
        strokeWidth="1.2"
      />
      {/* Front sheet */}
      <rect
        x="44"
        y="16"
        width="36"
        height="40"
        rx="5"
        fill="var(--bg-surface)"
        stroke="var(--text-primary)"
        strokeWidth="1.25"
      />
      <path d="M52 27 H71 M52 34 H68 M52 41 H63" stroke="var(--border-hairline)" strokeWidth="1.5" strokeLinecap="round" />
      {/* Resting pen */}
      <path
        d="M86 50 L98 26"
        stroke="var(--accent-terracotta)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="99" cy="24" r="1.5" fill="var(--accent-terracotta)" />
    </svg>
  );
}

/** Calm calendar leaf & crescent for Calendar view */
export function CalendarMoonIllustration({ className = "w-28 h-16" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M16 58 H104" stroke="var(--border-hairline)" strokeWidth="1.5" strokeLinecap="round" />
      <rect
        x="38"
        y="18"
        width="40"
        height="36"
        rx="6"
        fill="var(--bg-surface)"
        stroke="var(--text-primary)"
        strokeWidth="1.25"
      />
      <path d="M38 28 H78" stroke="var(--border-hairline)" strokeWidth="1.25" />
      <path d="M49 14 V20 M67 14 V20" stroke="var(--text-secondary)" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="50" cy="38" r="2.2" fill="var(--accent-terracotta)" />
      <circle cx="58" cy="38" r="2.2" fill="var(--accent-sage)" />
      <circle cx="66" cy="45" r="2.2" fill="var(--accent-slate)" />
      <path
        d="M94 24 C89 26, 88 33, 93 36 C90 32, 91 27, 94 24 Z"
        fill="var(--accent-ochre)"
        fillOpacity="0.45"
        stroke="var(--accent-ochre)"
        strokeWidth="1.2"
      />
    </svg>
  );
}

/** Modular bento tray for Life Packs */
export function PacksTrayIllustration({ className = "w-28 h-16" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M14 58 H106" stroke="var(--border-hairline)" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="28" y="20" width="28" height="18" rx="4" fill="var(--accent-slate)" fillOpacity="0.16" stroke="var(--accent-slate)" strokeWidth="1.2" />
      <rect x="60" y="20" width="32" height="18" rx="4" fill="var(--accent-terracotta)" fillOpacity="0.16" stroke="var(--accent-terracotta)" strokeWidth="1.2" />
      <rect x="28" y="42" width="38" height="14" rx="4" fill="var(--accent-sage)" fillOpacity="0.18" stroke="var(--accent-sage)" strokeWidth="1.2" />
      <rect x="70" y="42" width="22" height="14" rx="4" fill="var(--accent-ochre)" fillOpacity="0.22" stroke="var(--accent-ochre)" strokeWidth="1.2" />
    </svg>
  );
}

/** Small quiet hourglass / tea cup for empty schedule blocks */
export function QuietSpaceIllustration({ className = "w-14 h-10" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 56 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M8 32 H48" stroke="var(--border-hairline)" strokeWidth="1.25" strokeLinecap="round" />
      <path
        d="M20 32 C20 23, 25 18, 28 18 C31 18, 36 23, 36 32"
        fill="var(--accent-sage)"
        fillOpacity="0.16"
        stroke="var(--accent-sage)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="28" cy="12" r="2.5" fill="var(--accent-ochre)" fillOpacity="0.55" />
    </svg>
  );
}

/** Organic river-stone stack micrographic for 7-Day Consistency */
export function RiverStonesGraphic({
  days,
  labels,
}: {
  days: boolean[];
  labels: string[];
}) {
  return (
    <div
      className="flex w-full items-end justify-between gap-1.5 py-2"
      aria-label="7-day consistency stones"
    >
      {days.map((balanced, i) => (
        <div key={i} className="stone-item flex min-w-0 flex-1 flex-col items-center gap-1.5">
          <svg
            className="h-6 w-full max-w-7 overflow-visible"
            viewBox="0 0 36 28"
            fill="none"
            aria-hidden="true"
          >
            {balanced ? (
              <path
                d="M4 16 C4 8, 11 4, 18 4 C26 4, 32 9, 32 16 C32 23, 25 25, 18 25 C10 25, 4 22, 4 16 Z"
                fill="var(--accent-sage)"
                fillOpacity="0.85"
              />
            ) : (
              <path
                d="M6 17 C6 11, 11 8, 18 8 C25 8, 30 12, 30 17 C30 22, 24 24, 18 24 C11 24, 6 22, 6 17 Z"
                fill="var(--bg-subtle)"
                stroke="var(--border-hairline)"
                strokeWidth="1.25"
                strokeDasharray="3 3"
              />
            )}
            {balanced && (
              <path
                d="M11 10 C14 8, 20 8, 24 10"
                stroke="white"
                strokeOpacity="0.45"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            )}
          </svg>
          <span className="text-[11px] text-[var(--text-secondary)]">{labels[i][0]}</span>
        </div>
      ))}
    </div>
  );
}

/** Calm single-line spool illustration for empty Dump / Parking Lot */
export function CalmThreadSpoolIllustration({ className = "w-20 h-16" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 96 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle
        cx="34"
        cy="36"
        r="16"
        fill="var(--bg-subtle)"
        stroke="var(--text-secondary)"
        strokeOpacity="0.5"
        strokeWidth="1.25"
      />
      <circle
        cx="34"
        cy="36"
        r="5"
        fill="var(--bg-surface)"
        stroke="var(--text-secondary)"
        strokeOpacity="0.5"
        strokeWidth="1.25"
      />
      <path
        d="M50 36 C60 36, 66 42, 74 42 C80 42, 84 39, 88 39"
        stroke="var(--accent-terracotta)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Horizon sun micrographic for Weekly Reset */
export function WeeklyResetIllustration({ className = "w-16 h-12" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 72 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M8 34 H64"
        stroke="var(--border-hairline)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M22 34 C22 25.7, 28.3 19, 36 19 C43.7 19, 50 25.7, 50 34"
        fill="var(--accent-ochre)"
        fillOpacity="0.28"
        stroke="var(--accent-terracotta)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M36 9 V13 M20 15 L23 18 M52 15 L49 18"
        stroke="var(--accent-ochre)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Progressive botanical planter illustration that blooms as daily rituals are ticked */
export function RitualGardenIllustration({
  ratio,
  className = "w-40 h-28",
}: {
  ratio: number;
  className?: string;
}) {
  const stage = ratio >= 1 ? 3 : ratio >= 0.5 ? 2 : ratio > 0 ? 1 : 0;

  return (
    <svg
      className={className}
      viewBox="0 0 160 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Soft warm sun halo behind the planter */}
      <circle
        className="rg-sun"
        cx="80"
        cy="42"
        r={stage === 3 ? 28 : stage === 2 ? 22 : 16}
        fill="var(--accent-ochre)"
        fillOpacity={stage === 3 ? 0.16 : stage >= 1 ? 0.1 : 0.05}
      />

      {/* Desk horizon line */}
      <path
        d="M18 94 H142"
        stroke="var(--border-hairline)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Hand-crafted terracotta planter pot */}
      <path
        d="M58 76 H102 L97 94 H63 L58 76 Z"
        fill="var(--bg-surface)"
        stroke="var(--text-secondary)"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <rect
        x="55"
        y="71"
        width="50"
        height="6"
        rx="3"
        fill="var(--bg-subtle)"
        stroke="var(--text-secondary)"
        strokeWidth="1.3"
      />
      {/* Subtle soil mound */}
      <path
        d="M64 71 C72 67, 88 67, 96 71"
        fill="var(--accent-terracotta)"
        fillOpacity="0.18"
        stroke="var(--accent-terracotta)"
        strokeOpacity="0.55"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Stage 0: resting seed */}
      {stage === 0 && (
        <ellipse
          cx="80"
          cy="68"
          rx="4.5"
          ry="3"
          fill="var(--accent-ochre)"
          fillOpacity="0.6"
          stroke="var(--accent-terracotta)"
          strokeWidth="1.2"
        />
      )}

      {/* Botanical group (sways gently) */}
      <g className="rg-plant" style={{ transformOrigin: "80px 71px" }}>
        {/* Main stem (stage >= 1) */}
        {stage >= 1 && (
          <path
            className="rg-stem"
            d="M80 70 C80 56, 78 44, 80 30"
            stroke="var(--accent-sage)"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        )}

        {/* Tender leaves (stage >= 1) */}
        {stage >= 1 && (
          <>
            <path
              className="rg-leaf"
              d="M79 58 C67 55, 63 46, 72 45 C76 45, 79 51, 79 58 Z"
              fill="var(--accent-sage)"
              fillOpacity="0.28"
              stroke="var(--accent-sage)"
              strokeWidth="1.25"
            />
            <path
              className="rg-leaf"
              d="M80 52 C92 49, 96 40, 87 39 C83 39, 80 45, 80 52 Z"
              fill="var(--accent-sage)"
              fillOpacity="0.28"
              stroke="var(--accent-sage)"
              strokeWidth="1.25"
            />
          </>
        )}

        {/* Side stems & buds (stage >= 2) */}
        {stage >= 2 && (
          <>
            <path
              d="M79 44 C66 40, 56 33, 52 25"
              stroke="var(--accent-sage)"
              strokeWidth="1.45"
              strokeLinecap="round"
            />
            <circle
              cx="51"
              cy="24"
              r="4.5"
              fill="var(--accent-ochre)"
              fillOpacity="0.45"
              stroke="var(--accent-ochre)"
              strokeWidth="1.25"
            />
            <path
              d="M80 41 C93 37, 103 30, 108 23"
              stroke="var(--accent-sage)"
              strokeWidth="1.45"
              strokeLinecap="round"
            />
            <circle
              cx="109"
              cy="22"
              r="4"
              fill="var(--accent-slate)"
              fillOpacity="0.35"
              stroke="var(--accent-slate)"
              strokeWidth="1.25"
            />
          </>
        )}

        {/* Full multi-petal bloom (stage === 3) */}
        {stage >= 3 && (
          <g className="rg-bloom" style={{ transformOrigin: "80px 24px" }}>
            <circle cx="80" cy="17" r="4.5" fill="var(--accent-terracotta)" fillOpacity="0.75" />
            <circle cx="87" cy="22" r="4.5" fill="var(--accent-terracotta)" fillOpacity="0.7" />
            <circle cx="84" cy="29" r="4.5" fill="var(--accent-terracotta)" fillOpacity="0.75" />
            <circle cx="76" cy="29" r="4.5" fill="var(--accent-terracotta)" fillOpacity="0.7" />
            <circle cx="73" cy="22" r="4.5" fill="var(--accent-terracotta)" fillOpacity="0.75" />
            <circle cx="80" cy="24" r="4" fill="var(--accent-ochre)" stroke="var(--bg-surface)" strokeWidth="1" />
          </g>
        )}
      </g>

      {/* Rewarding sparkles (stage >= 2 / 3) */}
      {stage >= 2 && (
        <g className="rg-sparkles">
          <path
            className="rg-sparkle"
            d="M35 34 V40 M32 37 H38"
            stroke="var(--accent-ochre)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <circle cx="124" cy="40" r="1.7" fill="var(--accent-sage)" />
        </g>
      )}
      {stage >= 3 && (
        <g className="rg-sparkles">
          <path
            className="rg-sparkle"
            d="M126 24 V30 M123 27 H129"
            stroke="var(--accent-terracotta)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <circle cx="62" cy="12" r="1.6" fill="var(--accent-ochre)" />
          <circle cx="99" cy="12" r="1.6" fill="var(--accent-sage)" />
        </g>
      )}
    </svg>
  );
}

/** Mini glowing reward badge for each daily ritual card */
export function RitualSparkBadge({
  done,
  className = "size-7",
}: {
  done: boolean;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle
        cx="14"
        cy="14"
        r="9.5"
        fill={done ? "var(--accent-sage)" : "var(--bg-subtle)"}
        fillOpacity={done ? 0.18 : 0.75}
        stroke={done ? "var(--accent-sage)" : "var(--border-hairline)"}
        strokeWidth="1.3"
      />
      {done ? (
        <>
          <path
            d="M10 14.3 L12.7 17 L18.2 11.2"
            stroke="var(--accent-sage)"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            className="rb-rays"
            d="M14 1.8 V4 M14 24 V26.2 M1.8 14 H4 M24 14 H26.2 M5.4 5.4 L7 7 M21 21 L22.6 22.6 M22.6 5.4 L21 7 M7 21 L5.4 22.6"
            stroke="var(--accent-ochre)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </>
      ) : (
        <circle
          cx="14"
          cy="14"
          r="2.4"
          fill="var(--text-secondary)"
          fillOpacity="0.35"
        />
      )}
    </svg>
  );
}
