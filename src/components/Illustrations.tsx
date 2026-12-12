"use client";

import React, { useId } from "react";

/** Isometric Bauhaus desk composition for Onboarding & Today Hero */
export function DeskAtmosphereIllustration({ className = "w-28 h-20" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Bauhaus warm sun circle */}
      <circle cx="88" cy="24" r="14" fill="var(--accent-ochre)" fillOpacity="0.85" />
      {/* Isometric desk base plane */}
      <path d="M16 58 L60 40 L104 58 L60 76 Z" fill="var(--bg-subtle)" />
      {/* Isometric open notebook (left & right pages) */}
      <path
        d="M36 53 L60 43 L74 49 L50 59 Z"
        fill="var(--bg-surface)"
        stroke="var(--text-primary)"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d="M50 59 L74 49 L88 55 L64 65 Z"
        fill="var(--accent-slate)"
        fillOpacity="0.22"
        stroke="var(--text-primary)"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {/* Isometric ceramic block mug */}
      <path d="M22 46 L31 42 L40 46 L31 50 Z" fill="var(--accent-terracotta)" />
      <path d="M22 46 L31 50 V60 L22 56 Z" fill="var(--accent-terracotta)" fillOpacity="0.85" />
      <path d="M31 50 L40 46 V56 L31 60 Z" fill="var(--text-primary)" fillOpacity="0.85" />
      {/* Bauhaus sage leaf / geometric fin */}
      <path d="M88 38 C98 38, 104 46, 104 56 L88 56 Z" fill="var(--accent-sage)" />
      <circle cx="88" cy="38" r="3" fill="var(--text-primary)" />
    </svg>
  );
}

/** Isometric stepping planes & Bauhaus horizon for Path & Priorities */
export function PathCompassIllustration({ className = "w-28 h-16" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Bauhaus sun */}
      <circle cx="92" cy="20" r="11" fill="var(--accent-terracotta)" />
      {/* Isometric ascending stepping tiles */}
      <path d="M16 54 L32 47 L48 54 L32 61 Z" fill="var(--accent-slate)" fillOpacity="0.85" />
      <path d="M44 42 L60 35 L76 42 L60 49 Z" fill="var(--accent-ochre)" />
      <path d="M72 30 L88 23 L104 30 L88 37 Z" fill="var(--accent-sage)" />
      {/* Crisp connecting thread */}
      <path
        d="M32 54 L60 42 L88 30"
        stroke="var(--text-primary)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="88" cy="30" r="3" fill="var(--text-primary)" />
    </svg>
  );
}

/** Isometric stacked paper planes & Bauhaus stylus for Brain Dump */
export function DumpNotebookIllustration({ className = "w-28 h-16" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Bottom ochre isometric sheet */}
      <path d="M24 46 L58 32 L92 46 L58 60 Z" fill="var(--accent-ochre)" fillOpacity="0.7" />
      {/* Middle sage isometric sheet */}
      <path d="M26 39 L60 25 L94 39 L60 53 Z" fill="var(--accent-sage)" fillOpacity="0.75" />
      {/* Top crisp paper sheet */}
      <path
        d="M28 32 L62 18 L96 32 L62 46 Z"
        fill="var(--bg-surface)"
        stroke="var(--text-primary)"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {/* Bauhaus terracotta ribbon accent */}
      <path d="M48 31 L64 24.5 L72 28 L56 34.5 Z" fill="var(--accent-terracotta)" />
      {/* Stylus dot */}
      <circle cx="96" cy="20" r="4.5" fill="var(--text-primary)" />
    </svg>
  );
}

/** Bauhaus geometric grid & crescent for Calendar view */
export function CalendarMoonIllustration({ className = "w-28 h-16" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Bauhaus color blocks */}
      <rect x="26" y="14" width="22" height="22" rx="4" fill="var(--accent-slate)" />
      <rect x="50" y="14" width="22" height="22" rx="4" fill="var(--accent-terracotta)" />
      <rect x="26" y="38" width="22" height="22" rx="4" fill="var(--accent-ochre)" />
      <rect x="50" y="38" width="22" height="22" rx="4" fill="var(--bg-subtle)" stroke="var(--text-primary)" strokeWidth="1.2" />
      {/* Geometric crescent & circle */}
      <path d="M76 14 A 22 22 0 0 1 76 58 Z" fill="var(--accent-sage)" />
      <circle cx="88" cy="36" r="6" fill="var(--text-primary)" />
    </svg>
  );
}

/** Delicate line-art modular cards illustration for Life Packs */
export function PacksTrayIllustration({ className = "w-28 h-16" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Soft warm halo */}
      <circle
        cx="60"
        cy="34"
        r="22"
        fill="var(--accent-ochre)"
        fillOpacity="0.1"
      />

      {/* Desk horizon line */}
      <path
        d="M14 60 H106"
        stroke="var(--border-hairline)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Back left pack card */}
      <rect
        x="22"
        y="24"
        width="34"
        height="36"
        rx="6"
        fill="var(--bg-subtle)"
        stroke="var(--text-secondary)"
        strokeWidth="1.2"
      />
      <circle
        cx="31"
        cy="33"
        r="3"
        fill="var(--accent-slate)"
        fillOpacity="0.3"
        stroke="var(--accent-slate)"
        strokeWidth="1.15"
      />
      <path
        d="M28 42 H44 M28 48 H40"
        stroke="var(--border-hairline)"
        strokeWidth="1.25"
        strokeLinecap="round"
      />

      {/* Back right pack card */}
      <rect
        x="64"
        y="20"
        width="34"
        height="40"
        rx="6"
        fill="var(--bg-subtle)"
        stroke="var(--text-secondary)"
        strokeWidth="1.2"
      />
      <circle
        cx="73"
        cy="29"
        r="3"
        fill="var(--accent-sage)"
        fillOpacity="0.3"
        stroke="var(--accent-sage)"
        strokeWidth="1.15"
      />
      <path
        d="M70 38 H88 M70 44 H84"
        stroke="var(--border-hairline)"
        strokeWidth="1.25"
        strokeLinecap="round"
      />

      {/* Front center pack card */}
      <rect
        x="41"
        y="14"
        width="38"
        height="46"
        rx="7"
        fill="var(--bg-surface)"
        stroke="var(--text-primary)"
        strokeOpacity="0.75"
        strokeWidth="1.25"
      />
      <circle
        cx="51"
        cy="24"
        r="3.2"
        fill="var(--accent-terracotta)"
        fillOpacity="0.28"
        stroke="var(--accent-terracotta)"
        strokeWidth="1.2"
      />
      <path
        d="M58 24 H70"
        stroke="var(--text-secondary)"
        strokeOpacity="0.6"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M49 34 H71 M49 41 H67 M49 48 H62"
        stroke="var(--border-hairline)"
        strokeWidth="1.3"
        strokeLinecap="round"
      />

      {/* Subtle sparkle / add accent */}
      <path
        d="M96 11 V15 M94 13 H98"
        stroke="var(--accent-ochre)"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <circle cx="24" cy="15" r="1.5" fill="var(--accent-sage)" fillOpacity="0.7" />
    </svg>
  );
}

/** Minimal Bauhaus semicircle & pebble for quiet empty spaces */
export function QuietSpaceIllustration({ className = "w-14 h-10" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 56 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M8 28 H48" stroke="var(--border-hairline)" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M16 28 A 12 12 0 0 1 40 28 Z" fill="var(--accent-terracotta)" fillOpacity="0.85" />
      <circle cx="42" cy="14" r="4" fill="var(--accent-sage)" />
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
      aria-label="Active days this week"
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
          <span className="text-xs text-[var(--text-secondary)]">{labels[i][0]}</span>
        </div>
      ))}
    </div>
  );
}

/** Bauhaus interlocking ribbon loop unwinding into a calm single thread */
export function CalmThreadSpoolIllustration({ className = "w-20 h-16" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 96 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M 18 36 C 18 18, 42 18, 42 36 C 42 54, 22 54, 22 36"
        stroke="var(--accent-slate)"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M 22 36 C 22 22, 46 22, 46 36 C 46 48, 32 50, 28 42"
        stroke="var(--accent-ochre)"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M 28 30 C 34 18, 52 24, 52 36 L 82 36"
        stroke="var(--accent-terracotta)"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <circle cx="84" cy="36" r="4" fill="var(--text-primary)" />
    </svg>
  );
}

/** Bauhaus 3 active focus tracks with paused items resting quietly behind */
export function FocusTracksIllustration({ className = "w-32 h-[72px]" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 128 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Quiet paused cards resting in the background */}
      <rect
        className="focus-track-paused"
        x="76"
        y="12"
        width="44"
        height="22"
        rx="6"
        fill="var(--bg-subtle)"
        stroke="var(--border-hairline)"
        strokeWidth="1.25"
        strokeDasharray="3 2.5"
      />
      <rect
        className="focus-track-paused"
        x="82"
        y="40"
        width="38"
        height="20"
        rx="6"
        fill="var(--bg-subtle)"
        stroke="var(--border-hairline)"
        strokeWidth="1.25"
        strokeDasharray="3 2.5"
      />
      {/* Subtle pause bars inside the resting card */}
      <g className="focus-track-paused">
        <rect x="95" y="19" width="2.5" height="8" rx="1.25" fill="var(--text-secondary)" fillOpacity="0.45" />
        <rect x="100" y="19" width="2.5" height="8" rx="1.25" fill="var(--text-secondary)" fillOpacity="0.45" />
      </g>

      {/* Warm Bauhaus ochre sun accent */}
      <circle className="focus-track-sun" cx="72" cy="14" r="6.5" fill="var(--accent-ochre)" fillOpacity="0.85" />

      {/* 3 active focus area cards (terracotta, sage, slate) */}
      <g className="focus-track-active">
        <rect
          x="8"
          y="10"
          width="58"
          height="15"
          rx="5"
          fill="var(--bg-surface)"
          stroke="var(--text-primary)"
          strokeWidth="1.25"
        />
        <circle cx="17" cy="17.5" r="3.5" fill="var(--accent-terracotta)" />
        <rect x="25" y="16" width="32" height="3" rx="1.5" fill="var(--text-primary)" fillOpacity="0.8" />
      </g>

      <g className="focus-track-active">
        <rect
          x="14"
          y="29"
          width="58"
          height="15"
          rx="5"
          fill="var(--bg-surface)"
          stroke="var(--text-primary)"
          strokeWidth="1.25"
        />
        <circle cx="23" cy="36.5" r="3.5" fill="var(--accent-sage)" />
        <rect x="31" y="35" width="28" height="3" rx="1.5" fill="var(--text-primary)" fillOpacity="0.65" />
      </g>

      <g className="focus-track-active">
        <rect
          x="8"
          y="48"
          width="58"
          height="15"
          rx="5"
          fill="var(--bg-surface)"
          stroke="var(--text-primary)"
          strokeWidth="1.25"
        />
        <circle cx="17" cy="55.5" r="3.5" fill="var(--accent-slate)" />
        <rect x="25" y="54" width="24" height="3" rx="1.5" fill="var(--text-primary)" fillOpacity="0.5" />
      </g>
    </svg>
  );
}

/** Bauhaus sun over geometric horizon planes for Weekly Reset */
export function WeeklyResetIllustration({ className = "w-16 h-12" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 72 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M 20 30 A 16 16 0 0 1 52 30 Z" fill="var(--accent-terracotta)" />
      <path d="M 36 22 L 46 30 L 36 38 L 26 30 Z" fill="var(--accent-ochre)" />
      <rect x="12" y="32" width="48" height="4" rx="2" fill="var(--accent-sage)" />
      <rect x="20" y="39" width="32" height="3.5" rx="1.75" fill="var(--accent-slate)" />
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

/** Bauhaus geometric portrait emblem for the TopNav profile button */
export function ProfileAvatarIllustration({
  signedIn = false,
  className = "size-full",
}: {
  signedIn?: boolean;
  className?: string;
}) {
  const clipId = useId();

  return (
    <svg
      className={className}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="18" cy="18" r="18" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {/* Warm paper backdrop */}
        <circle cx="18" cy="18" r="18" fill="var(--bg-subtle)" />
        {/* Warm ochre sun in upper right */}
        <circle
          cx="29"
          cy="8"
          r="8.5"
          fill="var(--accent-ochre)"
          fillOpacity={signedIn ? 0.55 : 0.35}
        />
        {/* Sage hill behind shoulder */}
        <path
          d="M 14 36 C 18 27, 27 25, 36 29 L 36 36 Z"
          fill="var(--accent-sage)"
          fillOpacity={signedIn ? 0.5 : 0.32}
        />
        {/* Clean Bauhaus silhouette shoulders */}
        <path
          d="M 6.5 36 C 7.5 27, 12.2 24.5, 18 24.5 C 23.8 24.5, 28.5 27, 29.5 36 Z"
          fill="var(--accent-terracotta)"
          fillOpacity={signedIn ? 0.95 : 0.6}
        />
        {/* Crisp warm collar highlight */}
        <path
          d="M 14.5 25 C 16.5 26.5, 19.5 26.5, 21.5 25"
          stroke="var(--bg-surface)"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeOpacity="0.9"
        />
        {/* Minimalist geometric head */}
        <circle
          cx="18"
          cy="15.5"
          r="5.3"
          fill="var(--text-primary)"
          fillOpacity={signedIn ? 0.9 : 0.72}
        />
      </g>
    </svg>
  );
}

/** Bauhaus portrait & horizon scene for the Profile dropdown header */
export function ProfileCardIllustration({
  signedIn = false,
  className = "w-20 h-14",
}: {
  signedIn?: boolean;
  className?: string;
}) {
  const clipId = useId();

  return (
    <svg
      className={className}
      viewBox="0 0 96 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="0" y="0" width="96" height="64" rx="12" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="96" height="64" rx="12" fill="var(--bg-subtle)" />
        {/* Warm ochre sun */}
        <circle
          cx="72"
          cy="19"
          r="11"
          fill="var(--accent-ochre)"
          fillOpacity={signedIn ? 0.55 : 0.35}
        />
        {/* Slate distant ridge */}
        <path
          d="M 0 54 C 16 46, 36 48, 52 56 L 0 64 Z"
          fill="var(--accent-slate)"
          fillOpacity={signedIn ? 0.3 : 0.2}
        />
        {/* Rolling sage hill */}
        <path
          d="M 40 64 C 46 43, 70 36, 96 47 L 96 64 Z"
          fill="var(--accent-sage)"
          fillOpacity={signedIn ? 0.52 : 0.35}
        />
        {/* Clean Bauhaus figure */}
        <path
          d="M 17 64 C 18.5 45, 26.5 40, 36 40 C 45.5 40, 53.5 45, 55 64 Z"
          fill="var(--accent-terracotta)"
          fillOpacity={signedIn ? 0.95 : 0.65}
        />
        <path
          d="M 30.5 41 C 33.5 43.4, 38.5 43.4, 41.5 41"
          stroke="var(--bg-surface)"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeOpacity="0.9"
        />
        <circle
          cx="36"
          cy="26.5"
          r="8.2"
          fill="var(--text-primary)"
          fillOpacity={signedIn ? 0.92 : 0.75}
        />
        {/* Calm Untangle thread resting on horizon */}
        <path
          d="M 59 53 C 66 48, 74 53, 82 50"
          stroke="var(--text-primary)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="85" cy="49.5" r="2.1" fill="var(--accent-terracotta)" />
      </g>
      <rect
        x="0.5"
        y="0.5"
        width="95"
        height="63"
        rx="11.5"
        stroke="var(--border-hairline)"
        strokeWidth="1"
      />
    </svg>
  );
}

/** Monocolor geometric human figure reflecting current energy state (sleepy / steady / sporty) */
export function EnergyFigureIllustration({
  level,
  className = "size-9",
}: {
  level: "low" | "mid" | "high";
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {level === "low" && (
        /* Sleepy / resting seated figure with tilted head & gentle 'z' */
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          {/* Head */}
          <circle cx="15.5" cy="17" r="3.6" fill="currentColor" stroke="none" />
          {/* Curved resting torso & legs */}
          <path d="M16 21.5 C16 26.5, 19.5 29, 24.5 29 L29 33" />
          {/* Relaxed resting arm */}
          <path d="M16.5 23.5 C19.5 24, 21.5 26, 22.5 28.5" />
          {/* Gentle sleepy 'z' */}
          <path d="M25.5 9.5 H30 L25.5 14 H30" strokeWidth="1.5" />
          <path d="M31.5 15 H34.5 L31.5 18 H34.5" strokeWidth="1.35" opacity="0.7" />
        </g>
      )}

      {level === "mid" && (
        /* Steady, balanced walking figure */
        <g stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
          {/* Head */}
          <circle cx="20" cy="9.5" r="3.5" fill="currentColor" stroke="none" />
          {/* Upright torso */}
          <path d="M20 14.5 L19.5 23.5" />
          {/* Easy striding arms */}
          <path d="M14 19.5 L20 16.5 L25.5 20.5" />
          {/* Balanced stride legs */}
          <path d="M19.5 23.5 L15.5 33" />
          <path d="M19.5 23.5 L24 33" />
        </g>
      )}

      {level === "high" && (
        /* Sporty, energized sprinting/leaping figure with motion lines */
        <g stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          {/* Head */}
          <circle cx="24" cy="9" r="3.5" fill="currentColor" stroke="none" />
          {/* Forward-leaning athletic torso */}
          <path d="M22.5 14 L18.5 22.5" />
          {/* Pumping runner arms */}
          <path d="M13 17 L21.5 15.5 L28 13" />
          {/* Dynamic sprint stride */}
          <path d="M18.5 22.5 L25.5 26 L23.5 33" />
          <path d="M18.5 22.5 L12.5 28.5 L8.5 27.5" />
          {/* Crisp speed lines */}
          <path d="M7 13 H10.5" strokeWidth="1.5" opacity="0.7" />
          <path d="M5.5 18 H9.5" strokeWidth="1.5" opacity="0.55" />
        </g>
      )}
    </svg>
  );
}
