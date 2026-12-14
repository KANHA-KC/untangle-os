"use client";

import React, { useState } from "react";

export interface TrendPoint {
  label: string;
  shortLabel?: string;
  value: number;
  detail?: string;
}

/**
 * Smooth Catmull-Rom -> cubic Bézier SVG path for calm editorial trendlines.
 */
function buildSmoothCurve(pts: [number, number][]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0][0]} ${pts[0][1]}`;
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d;
}

/**
 * Smooth editorial trendline with subtle area tint and interactive point readout.
 */
export function CalmTrendLine({
  data,
  color = "var(--accent-sage)",
  height = 76,
  maxValue,
  unit = "",
  showLabels = true,
  emptyLabel = "Nothing logged yet",
}: {
  data: TrendPoint[];
  color?: string;
  height?: number;
  maxValue?: number;
  unit?: string;
  showLabels?: boolean;
  emptyLabel?: string;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <p className="py-3 text-xs text-[var(--text-secondary)]">{emptyLabel}</p>
    );
  }

  const W = 280;
  const H = height;
  const padTop = 10;
  const padBot = 10;
  const usableH = H - padTop - padBot;

  const computedMax = Math.max(
    maxValue ?? 0,
    ...data.map((d) => d.value),
    1
  );

  const coords: [number, number][] = data.map((d, i) => {
    const x = ((i + 0.5) / data.length) * W;
    const ratio = Math.min(1, Math.max(0, d.value / computedMax));
    const y = padTop + usableH - ratio * usableH;
    return [x, y];
  });

  const linePath = buildSmoothCurve(coords);
  const first = coords[0];
  const last = coords[coords.length - 1];
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${last[0].toFixed(2)} ${(H - padBot).toFixed(2)} L ${first[0].toFixed(2)} ${(H - padBot).toFixed(2)} Z`
      : "";

  const activePoint = activeIdx !== null ? data[activeIdx] : null;

  return (
    <div className="w-full space-y-1.5">
      <div className="flex h-4 items-center justify-between text-xs text-[var(--text-secondary)] tabular-nums">
        {activePoint ? (
          <>
            <span className="font-medium text-[var(--text-primary)]">
              {activePoint.label}
            </span>
            <span>
              {activePoint.detail ?? `${activePoint.value}${unit}`}
            </span>
          </>
        ) : (
          <span className="opacity-0" aria-hidden="true">
            &nbsp;
          </span>
        )}
      </div>
      <div className="relative w-full" style={{ height }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label="Trendline chart"
        >
          {/* Subtle dashed baseline */}
          <line
            x1={0}
            y1={H - padBot}
            x2={W}
            y2={H - padBot}
            stroke="var(--border-hairline)"
            strokeWidth="1"
            strokeDasharray="2 4"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={0}
            y1={padTop + usableH * 0.5}
            x2={W}
            y2={padTop + usableH * 0.5}
            stroke="var(--border-hairline)"
            strokeOpacity="0.65"
            strokeWidth="1"
            strokeDasharray="2 4"
            vectorEffect="non-scaling-stroke"
          />

          {/* Soft area tint */}
          {areaPath && <path d={areaPath} fill={color} fillOpacity={0.12} />}

          {/* Smooth trendline */}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke={color}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>

        {/* Crisp non-stretched interactive nodes aligned to column centers */}
        {coords.map(([, y], i) => {
          const isActive = activeIdx === i;
          const leftPct = `${((i + 0.5) / data.length) * 100}%`;
          const topPct = `${(y / H) * 100}%`;
          return (
            <button
              key={data[i].label + i}
              type="button"
              aria-label={`${data[i].label}: ${data[i].detail ?? `${data[i].value}${unit}`}`}
              onMouseEnter={() => setActiveIdx(i)}
              onMouseLeave={() => setActiveIdx(null)}
              onFocus={() => setActiveIdx(i)}
              onBlur={() => setActiveIdx(null)}
              style={{ left: leftPct, top: topPct }}
              className="absolute flex size-5 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center focus:outline-none"
            >
              <span
                className="block rounded-full transition-transform duration-150"
                style={{
                  width: isActive ? 8 : 5.5,
                  height: isActive ? 8 : 5.5,
                  backgroundColor: isActive ? color : "var(--bg-surface)",
                  border: `${isActive ? 2 : 1.75}px solid ${color}`,
                }}
              />
            </button>
          );
        })}
      </div>

      {showLabels && (
        <div
          className="grid text-center text-xs text-[var(--text-secondary)] tabular-nums"
          style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}
        >
          {data.map((d, i) => (
            <span
              key={d.label + i}
              className={
                activeIdx === i ? "font-semibold text-[var(--text-primary)]" : ""
              }
            >
              {d.shortLabel ?? d.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export interface BarDatum {
  label: string;
  value: number;
  max?: number;
  color?: string;
  hint?: string;
}

/**
 * Vertical capsule bar chart with subtle background tracks.
 */
export function CalmBarChart({
  data,
  height = 72,
  defaultColor = "var(--accent-terracotta)",
  compact = false,
}: {
  data: BarDatum[];
  height?: number;
  defaultColor?: string;
  compact?: boolean;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const maxVal = Math.max(1, ...data.map((d) => d.max ?? d.value));
  const itemClass = compact
    ? "w-24 shrink-0 sm:w-32"
    : "min-w-0 flex-1";

  return (
    <div className="w-full space-y-2">
      <div
        className={`flex items-end ${compact ? "justify-start gap-4 sm:gap-6" : "justify-between gap-2"}`}
        style={{ height }}
      >
        {data.map((d, i) => {
          const ratio = Math.min(1, Math.max(0, d.value / (d.max ?? maxVal)));
          const barColor = d.color ?? defaultColor;
          const isHover = hoverIdx === i;
          return (
            <div
              key={d.label + i}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              title={d.hint ?? `${d.label}: ${d.value}`}
              className={`flex h-full flex-col items-center justify-end gap-1 ${itemClass}`}
            >
              <span
                className={`text-xs tabular-nums transition-opacity ${
                  isHover
                    ? "font-semibold text-[var(--text-primary)] opacity-100"
                    : "text-[var(--text-secondary)] opacity-75"
                }`}
              >
                {d.value}
              </span>
              <div className="flex w-full max-w-6 flex-1 items-end overflow-hidden rounded-full bg-[var(--bg-subtle)] p-0.5">
                <div
                  className="w-full rounded-full transition-all duration-200 ease-out"
                  style={{
                    height: `${Math.max(ratio > 0 ? 12 : 0, Math.round(ratio * 100))}%`,
                    backgroundColor: barColor,
                    opacity: isHover ? 1 : 0.85,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div
        className={`flex items-center text-xs text-[var(--text-secondary)] tabular-nums ${
          compact ? "justify-start gap-4 sm:gap-6" : "justify-between gap-2"
        }`}
      >
        {data.map((d, i) => (
          <span
            key={d.label + i}
            className={`truncate text-center ${itemClass} ${
              hoverIdx === i ? "font-semibold text-[var(--text-primary)]" : ""
            }`}
          >
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export interface SegmentedDatum {
  label: string;
  value: number;
  color: string;
  formatted?: string;
}

/**
 * Proportional horizontal segmented bar + compact legend.
 */
export function CalmStackedBar({
  segments,
  totalOverride,
  emptyLabel = "No entries yet",
}: {
  segments: SegmentedDatum[];
  totalOverride?: number;
  emptyLabel?: string;
}) {
  const sum = segments.reduce((s, seg) => s + seg.value, 0);
  const denom = Math.max(totalOverride ?? sum, sum, 1);

  if (sum <= 0) {
    return (
      <div className="space-y-1.5">
        <div className="h-2 w-full rounded-full bg-[var(--bg-subtle)]" />
        <p className="text-xs text-[var(--text-secondary)]">{emptyLabel}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
        {segments
          .filter((s) => s.value > 0)
          .map((s) => (
            <div
              key={s.label}
              title={`${s.label}: ${s.formatted ?? s.value}`}
              className="h-full transition-all duration-200 first:rounded-l-full last:rounded-r-full"
              style={{
                width: `${(s.value / denom) * 100}%`,
                backgroundColor: s.color,
              }}
            />
          ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)] tabular-nums">
        {segments
          .filter((s) => s.value > 0)
          .map((s) => (
            <span key={s.label} className="inline-flex items-center gap-1.5">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              <span>{s.label}</span>
              <span className="font-medium text-[var(--text-primary)]">
                {s.formatted ?? s.value}
              </span>
            </span>
          ))}
      </div>
    </div>
  );
}

/**
 * Minimal circular progress gauge for budgets, hydration, and daily completion.
 */
export function CalmProgressRing({
  value,
  max,
  size = 44,
  strokeWidth = 4,
  color = "var(--accent-sage)",
  label,
}: {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
}) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const offset = circ * (1 - ratio);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--bg-subtle)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="transition-all duration-200 ease-out"
        />
      </svg>
      {label !== undefined && (
        <span className="absolute text-xs font-semibold text-[var(--text-primary)] tabular-nums">
          {label}
        </span>
      )}
    </div>
  );
}

/**
 * GitHub / coding-platform style daily contribution tiles with fixed intensity levels
 * (0, 1-2, 3-4, 5-7, 8+) and exact daily counts so progress visibly scales.
 */
export function CalmContributionHeatmap({
  data,
  todayIndex,
  unit = "tasks",
}: {
  data: TrendPoint[];
  todayIndex?: number;
  unit?: string;
}) {
  const getLevel = (v: number): 0 | 1 | 2 | 3 | 4 => {
    if (v <= 0) return 0;
    if (v <= 2) return 1;
    if (v <= 4) return 2;
    if (v <= 7) return 3;
    return 4;
  };

  const levelClasses: Record<0 | 1 | 2 | 3 | 4, string> = {
    0: "bg-[var(--text-primary)]/8 text-[var(--text-secondary)]/70 border border-[var(--text-primary)]/10",
    1: "bg-[var(--accent-sage)]/25 text-[var(--text-primary)] border border-[var(--accent-sage)]/30",
    2: "bg-[var(--accent-sage)]/50 text-[var(--text-primary)] border border-[var(--accent-sage)]/55",
    3: "bg-[var(--accent-sage)]/75 text-[var(--on-sage)] border border-[var(--accent-sage)]/80",
    4: "bg-[var(--text-primary)] text-[var(--bg-canvas)] border border-[var(--text-primary)]",
  };

  return (
    <div className="grid grid-cols-7 gap-1.5" role="list" aria-label="Daily tasks completed">
      {data.map((d, idx) => {
        const level = getLevel(d.value);
        const isToday = todayIndex === idx;
        return (
          <div
            key={`${d.label}-${idx}`}
            role="listitem"
            aria-label={`${d.label}: ${d.value} ${unit} done`}
            className="flex flex-col items-center gap-1"
          >
            <span
              className={`flex h-9 w-full items-center justify-center rounded-xl text-xs font-semibold tabular-nums transition-all duration-150 ${levelClasses[level]} ${
                isToday ? "ring-2 ring-[var(--text-primary)]/35 ring-offset-1 ring-offset-transparent" : ""
              }`}
            >
              {d.value}
            </span>
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">
              {d.shortLabel ?? d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
