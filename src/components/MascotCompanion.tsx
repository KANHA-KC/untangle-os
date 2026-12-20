"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Palette, X } from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { MascotArt } from "@/components/Mascots";
import {
  type MascotContext,
  mascotLine,
  mascotMood,
  resolvePersonalization,
} from "@/lib/personalization";
import {
  DEFAULT_PRIORITY_LIMIT,
  dailyTargetFor,
  effectivePriorityLimit,
  energyZoneOf,
} from "@/lib/todayFocus";

export const OPEN_PERSONALIZE_EVENT = "untangle:open-personalize";

/** Opens Settings > Personalize from anywhere (TopNav listens). */
export function openPersonalize(section?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_PERSONALIZE_EVENT, { detail: { section } }));
}

/** What the mascot knows about today: the hour, and today's priorities done vs. the goal. */
export function useMascotContext(): MascotContext {
  const { state, user } = useUntangle();
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => {
    const t = setInterval(() => setHour(new Date().getHours()), 5 * 60_000);
    return () => clearInterval(t);
  }, []);
  const todayIdx = (new Date().getDay() + 6) % 7;
  const anchors = state.tasks.filter(
    (t) => t.isAnchor && t.status !== "yesterday" && t.dayIndex === todayIdx
  );
  const energy = state.settings.energyMode;
  const level = state.settings.energyLevel ?? (energy === "low" ? 20 : energy === "mid" ? 55 : 90);
  const limit = effectivePriorityLimit(state.settings.priorityLimit ?? DEFAULT_PRIORITY_LIMIT, energyZoneOf(level));
  const done = anchors.filter((a) => a.status === "done").length;
  const name =
    user?.name && (!state.settings.name || state.settings.name === "Alex")
      ? user.name
      : state.settings.name || user?.name || "";
  return {
    hour,
    done,
    target: anchors.length ? dailyTargetFor(anchors.length, limit) : 0,
    name: name.split(" ")[0],
  };
}

const SIZE: Record<string, string> = {
  small: "size-12 md:size-14",
  medium: "size-14 md:size-20",
  large: "size-[72px] md:size-28",
};

const HIDE_KEY = "untangle_mascot_hidden_session";

/** The floating buddy in the corner: reacts to wins, says a short line when tapped. */
export function MascotCompanion() {
  const { state } = useUntangle();
  const p = resolvePersonalization(state.settings.uiDesigner);
  const ctx = useMascotContext();
  const mood = mascotMood(ctx);
  const [seed, setSeed] = useState(0);
  const [bubble, setBubble] = useState(false);
  const [hop, setHop] = useState(0);
  const [hidden, setHidden] = useState(() => {
    try {
      return sessionStorage.getItem(HIDE_KEY) === "1";
    } catch {
      return false;
    }
  });

  // Celebrate each finished priority (adjusting state during render, not in an effect)
  const [prevDone, setPrevDone] = useState(ctx.done);
  if (ctx.done !== prevDone) {
    setPrevDone(ctx.done);
    if (ctx.done > prevDone) {
      setHop((h) => h + 1);
      if (p.mascotTalks) {
        setSeed((s) => s + 1);
        setBubble(true);
      }
    }
  }

  // Say hello once shortly after the app opens
  useEffect(() => {
    if (!p.mascotTalks) return;
    const show = setTimeout(() => setBubble(true), 1400);
    return () => clearTimeout(show);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Each message fades away on its own
  useEffect(() => {
    if (!bubble) return;
    const t = setTimeout(() => setBubble(false), 7000);
    return () => clearTimeout(t);
  }, [bubble, seed]);

  const line = useMemo(() => mascotLine(ctx, p.mascotName, seed), [ctx, p.mascotName, seed]);

  if (p.mascotId === "none" || !p.mascotInCorner || hidden) return null;

  return (
    <div className="pointer-events-none fixed right-3 bottom-[calc(env(safe-area-inset-bottom)+9rem)] z-20 flex flex-col items-end gap-1.5 md:right-6 md:bottom-6">
      {bubble && p.mascotTalks && (
        <div
          role="status"
          aria-live="polite"
          className="bubble-in pointer-events-auto relative max-w-[230px] rounded-2xl rounded-br-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-[13px] leading-snug text-[var(--text-primary)] shadow-lg"
        >
          <p className="pr-4">{line}</p>
          <div className="mt-2 flex items-center gap-3 text-[11px] font-medium text-[var(--text-secondary)]">
            <button
              type="button"
              onClick={() => openPersonalize("mascot")}
              className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
            >
              <Palette className="size-3" aria-hidden="true" />
              Change buddy
            </button>
            <button
              type="button"
              onClick={() => {
                setHidden(true);
                try {
                  sessionStorage.setItem(HIDE_KEY, "1");
                } catch {
                  // ignore
                }
              }}
              className="hover:text-[var(--text-primary)]"
            >
              Hide for now
            </button>
          </div>
          <button
            type="button"
            onClick={() => setBubble(false)}
            aria-label="Close message"
            className="absolute top-1.5 right-1.5 rounded-full p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="size-3" />
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={() => {
          setHop((h) => h + 1);
          if (p.mascotTalks) {
            setSeed((s) => (bubble ? s + 1 : s));
            setBubble(true);
          }
        }}
        aria-label={`${p.mascotName}, your buddy. Tap for a message.`}
        className="pointer-events-auto rounded-full transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2"
      >
        <span key={hop} className={`block ${hop > 0 ? "mascot-hop" : ""}`}>
          <MascotArt id={p.mascotId} mood={mood} tint={p.mascotTint} className={`${SIZE[p.mascotSize]} drop-shadow-md`} animated />
        </span>
      </button>
    </div>
  );
}
