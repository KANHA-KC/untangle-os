"use client";

import React from "react";
import type { MascotId, MascotMood, MascotTint } from "@/lib/personalization";
import { tintFor } from "@/lib/personalization";

const INK = "#24212B";
const CHEEK = "#FF8FA3";

interface FaceProps {
  cx: number;
  cy: number;
  gap?: number;
  mood: MascotMood;
}

/** Shared face: eyes, cheeks and mouth change with the mood. */
function Face({ cx, cy, gap = 13, mood }: FaceProps) {
  const lx = cx - gap;
  const rx = cx + gap;
  const my = cy + 10;
  const eye = (x: number) => {
    if (mood === "sleepy") {
      return <path d={`M${x - 4.5} ${cy} Q${x} ${cy + 4} ${x + 4.5} ${cy}`} stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />;
    }
    if (mood === "proud") {
      return <path d={`M${x - 4.5} ${cy + 2} Q${x} ${cy - 5} ${x + 4.5} ${cy + 2}`} stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />;
    }
    return (
      <g>
        <ellipse cx={x} cy={cy} rx="4.2" ry="4.8" fill={INK} />
        <circle cx={x + 1.5} cy={cy - 1.7} r="1.5" fill="#fff" />
      </g>
    );
  };
  return (
    <g>
      <g className={mood === "happy" || mood === "calm" ? "mascot-blink" : undefined} style={{ transformOrigin: `${cx}px ${cy}px` }}>
        {eye(lx)}
        {eye(rx)}
      </g>
      <ellipse cx={lx - 4} cy={cy + 8} rx="5" ry="3" fill={CHEEK} opacity="0.5" />
      <ellipse cx={rx + 4} cy={cy + 8} rx="5" ry="3" fill={CHEEK} opacity="0.5" />
      {mood === "sleepy" && <ellipse cx={cx} cy={my + 1} rx="2.4" ry="3" fill={INK} />}
      {mood === "calm" && (
        <path d={`M${cx - 4.5} ${my} Q${cx} ${my + 3.5} ${cx + 4.5} ${my}`} stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      )}
      {mood === "happy" && (
        <path d={`M${cx - 6} ${my - 1} Q${cx} ${my + 6} ${cx + 6} ${my - 1}`} stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      )}
      {mood === "proud" && (
        <g>
          <path d={`M${cx - 7} ${my - 2} Q${cx} ${my + 10} ${cx + 7} ${my - 2} Z`} fill={INK} />
          <path d={`M${cx - 3.5} ${my + 3.2} Q${cx} ${my + 1} ${cx + 3.5} ${my + 3.2} Q${cx} ${my + 6.5} ${cx - 3.5} ${my + 3.2} Z`} fill="#FF7A90" />
        </g>
      )}
    </g>
  );
}

/** Mood extras floating around the body (zZz, sparkles). */
function MoodExtras({ mood }: { mood: MascotMood }) {
  if (mood === "sleepy") {
    return (
      <g className="mascot-float-z" fill={INK} fontFamily="ui-rounded, system-ui, sans-serif" fontWeight="800">
        <text x="92" y="30" fontSize="13">z</text>
        <text x="101" y="19" fontSize="10" opacity="0.7">z</text>
      </g>
    );
  }
  if (mood === "proud") {
    const star = (x: number, y: number, s: number, c: string) => (
      <path
        d={`M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z`}
        fill={c}
        stroke={INK}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    );
    return (
      <g className="mascot-sparkle">
        {star(16, 26, 7, "#FDE68A")}
        {star(104, 22, 6, "#FFB8D9")}
        {star(108, 60, 4.5, "#A8DCFF")}
      </g>
    );
  }
  return null;
}

interface BodyProps {
  mood: MascotMood;
  fill: string;
  shade: string;
}

function Knot({ mood, fill, shade }: BodyProps) {
  return (
    <g>
      <path d="M86 92 C 98 98, 104 88, 98 82 C 92 76, 86 86, 94 92 C 100 97, 108 100, 112 94" stroke={shade} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <circle cx="58" cy="64" r="38" fill={fill} stroke={INK} strokeWidth="3" />
      <clipPath id="knot-clip">
        <circle cx="58" cy="64" r="36" />
      </clipPath>
      <g clipPath="url(#knot-clip)" stroke={shade} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.9">
        <path d="M22 44 C 44 32, 74 30, 96 46" />
        <path d="M20 86 C 42 98, 76 98, 98 84" />
        <path d="M30 28 C 22 52, 24 80, 36 100" />
        <path d="M86 28 C 96 52, 94 80, 82 100" />
        <path d="M24 60 C 30 54, 36 52, 40 56" />
        <path d="M76 56 C 82 52, 88 54, 94 60" />
      </g>
      <Face cx={58} cy={64} mood={mood} />
    </g>
  );
}

function Pebble({ mood, fill, shade }: BodyProps) {
  return (
    <g>
      <ellipse cx="44" cy="100" rx="7" ry="4" fill={INK} />
      <ellipse cx="74" cy="100" rx="7" ry="4" fill={INK} />
      <path d="M20 72 C 18 46, 38 30, 60 30 C 86 30, 102 48, 100 72 C 98 92, 82 100, 60 100 C 36 100, 22 92, 20 72 Z" fill={fill} stroke={INK} strokeWidth="3" />
      <path d="M30 56 C 34 44, 44 38, 54 37" stroke="#fff" strokeOpacity="0.6" strokeWidth="4" fill="none" strokeLinecap="round" />
      <ellipse cx="80" cy="84" rx="8" ry="5" fill={shade} opacity="0.55" />
      <path d="M58 31 C 56 22, 62 16, 70 16 C 70 24, 64 30, 58 31 Z" fill="#7DD3A0" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <Face cx={60} cy={66} mood={mood} />
    </g>
  );
}

function Sprout({ mood, fill, shade }: BodyProps) {
  return (
    <g>
      <path d="M60 52 C 60 40, 60 34, 60 26" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M60 36 C 48 36, 38 28, 36 16 C 50 16, 60 24, 60 36 Z" fill="#7DD3A0" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M60 30 C 72 30, 82 22, 84 10 C 70 10, 60 18, 60 30 Z" fill="#A7F3D0" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      {mood === "proud" && (
        <g>
          <circle cx="60" cy="22" r="6" fill="#FDE68A" stroke={INK} strokeWidth="2.2" />
          <circle cx="60" cy="22" r="2" fill="#F59E0B" />
        </g>
      )}
      <path d="M24 52 L 96 52 L 88 104 C 87 108, 84 110, 80 110 L 40 110 C 36 110, 33 108, 32 104 Z" fill={fill} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <rect x="20" y="46" width="80" height="14" rx="6" fill={shade} stroke={INK} strokeWidth="3" />
      <Face cx={60} cy={78} mood={mood} gap={14} />
    </g>
  );
}

function Mochi({ mood, fill, shade }: BodyProps) {
  return (
    <g>
      <path d="M92 92 C 108 92, 112 74, 104 66" stroke={INK} strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M92 92 C 108 92, 112 74, 104 66" stroke={shade} strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M26 46 L 30 18 L 50 36 Z" fill={fill} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M94 46 L 90 18 L 70 36 Z" fill={fill} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M32 38 L 33 26 L 42 34 Z" fill={CHEEK} opacity="0.7" />
      <path d="M88 38 L 87 26 L 78 34 Z" fill={CHEEK} opacity="0.7" />
      <path d="M18 72 C 18 46, 36 32, 60 32 C 84 32, 102 46, 102 72 C 102 94, 86 104, 60 104 C 34 104, 18 94, 18 72 Z" fill={fill} stroke={INK} strokeWidth="3" />
      <path d="M50 34 L 54 44 M60 32 L 60 43 M70 34 L 66 44" stroke={shade} strokeWidth="3" strokeLinecap="round" />
      <g stroke={INK} strokeWidth="1.8" strokeLinecap="round" opacity="0.75">
        <path d="M22 76 L 34 77" />
        <path d="M23 83 L 34 81" />
        <path d="M98 76 L 86 77" />
        <path d="M97 83 L 86 81" />
      </g>
      <ellipse cx="44" cy="102" rx="9" ry="5" fill={fill} stroke={INK} strokeWidth="2.6" />
      <ellipse cx="76" cy="102" rx="9" ry="5" fill={fill} stroke={INK} strokeWidth="2.6" />
      <Face cx={60} cy={68} mood={mood} />
    </g>
  );
}

function Nimbus({ mood, fill, shade }: BodyProps) {
  return (
    <g>
      {mood === "sleepy" && (
        <g fill="#A8DCFF" stroke={INK} strokeWidth="1.8">
          <path d="M40 100 C 40 100, 35 107, 40 110 C 45 107, 40 100, 40 100 Z" />
          <path d="M78 102 C 78 102, 73 109, 78 112 C 83 109, 78 102, 78 102 Z" />
        </g>
      )}
      <path
        d="M28 92 C 12 92, 10 70, 26 66 C 22 48, 44 38, 54 50 C 58 34, 86 32, 88 54 C 106 52, 112 74, 98 82 C 104 92, 96 96, 88 94 Z"
        fill={fill}
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M30 70 C 30 62, 36 58, 42 58" stroke="#fff" strokeOpacity="0.7" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M36 92 C 50 96, 76 96, 88 92" stroke={shade} strokeWidth="3" fill="none" strokeLinecap="round" />
      <Face cx={58} cy={72} mood={mood} gap={12} />
    </g>
  );
}

function Hoot({ mood, fill, shade }: BodyProps) {
  return (
    <g>
      <path d="M30 36 L 34 16 L 48 30 Z" fill={shade} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M90 36 L 86 16 L 72 30 Z" fill={shade} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M22 66 C 22 38, 40 26, 60 26 C 80 26, 98 38, 98 66 C 98 94, 82 106, 60 106 C 38 106, 22 94, 22 66 Z" fill={fill} stroke={INK} strokeWidth="3" />
      <path d="M24 70 C 14 74, 14 90, 26 94" fill={shade} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M96 70 C 106 74, 106 90, 94 94" fill={shade} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <ellipse cx="60" cy="84" rx="20" ry="16" fill="#fff" opacity="0.55" />
      <g stroke={shade} strokeWidth="2.2" fill="none" strokeLinecap="round">
        <path d="M50 80 q 4 4 8 0 q 4 4 8 0" />
        <path d="M46 88 q 4 4 8 0 q 4 4 8 0 q 4 4 8 0" />
      </g>
      <circle cx="47" cy="56" r="11" fill="#fff" stroke={INK} strokeWidth="2.4" />
      <circle cx="73" cy="56" r="11" fill="#fff" stroke={INK} strokeWidth="2.4" />
      <path d="M56 64 L 64 64 L 60 71 Z" fill="#F5A524" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <g stroke="#F5A524" strokeWidth="3" strokeLinecap="round">
        <path d="M50 106 L 48 111 M54 106 L 54 111" />
        <path d="M66 106 L 66 111 M70 106 L 72 111" />
      </g>
      <Face cx={60} cy={56} mood={mood} gap={13} />
    </g>
  );
}

const BODIES: Record<Exclude<MascotId, "none">, (p: BodyProps) => React.ReactElement> = {
  knot: Knot,
  pebble: Pebble,
  sprout: Sprout,
  mochi: Mochi,
  nimbus: Nimbus,
  hoot: Hoot,
};

interface MascotArtProps {
  id: Exclude<MascotId, "none">;
  mood?: MascotMood;
  tint?: MascotTint;
  className?: string;
  /** Gentle idle bob (turned off for reduced motion in CSS). */
  animated?: boolean;
  title?: string;
}

export function MascotArt({ id, mood = "happy", tint, className = "size-24", animated = false, title }: MascotArtProps) {
  const Body = BODIES[id];
  const t = tintFor(id, tint);
  return (
    <svg
      viewBox="0 0 120 120"
      className={`${className} ${animated ? "mascot-bob" : ""} overflow-visible`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <ellipse cx="60" cy="114" rx="30" ry="4" fill={INK} opacity="0.12" />
      <Body mood={mood} fill={t.fill} shade={t.shade} />
      <MoodExtras mood={mood} />
    </svg>
  );
}
