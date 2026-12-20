"use client";

// Card colors on any screen.
// - Always on: paints every saved card color (data-card-color) on the cards of the open screen.
// - Picker mode (OPEN_CARD_COLORS_EVENT, from the rail or Personalize): puts a "Color" button on
//   each card; the chosen color is saved per screen + card in settings.uiDesigner.cardColors.
// Cards are found by their look (white rounded panels, accent cards, the dark stat panel), so new
// screens get it without extra code. A card can pin its own key with data-card-id="…".

import React, { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Palette, RotateCcw, X } from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { CARD_COLORS, isCardColor, type CardColor } from "@/lib/personalization";

export const OPEN_CARD_COLORS_EVENT = "untangle:card-colors";

export function openCardColors() {
  window.dispatchEvent(new CustomEvent(OPEN_CARD_COLORS_EVENT));
}

const CARD_SELECTOR = [
  "[data-card-id]",
  ".bento-card",
  ".card-lime",
  ".card-lilac",
  ".card-sky",
  ".rail-panel:not(aside)",
  ".rounded-3xl[class*='bg-[var(--bg-surface)]']",
  ".rounded-\\[28px\\][class*='bg-[var(--bg-surface)]']",
  ".rounded-2xl[class*='bg-[var(--bg-surface)]'][class*='p-5']",
  ".rounded-2xl[class*='bg-[var(--bg-surface)]'][class*='p-6']",
].join(",");

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/\d+/g, "")
    .replace(/[^a-z]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

/** The outermost matching cards in the screen, each with a stable key. */
function findCards(main: HTMLElement): { el: HTMLElement; key: string }[] {
  const all = Array.from(main.querySelectorAll<HTMLElement>(CARD_SELECTOR));
  const outer = all.filter((el) => {
    if (el.closest("[role='dialog']")) return false;
    const parent = el.parentElement?.closest(CARD_SELECTOR);
    if (parent && main.contains(parent)) return false;
    return el.offsetWidth >= 160 && el.offsetHeight >= 72;
  });
  const seen = new Map<string, number>();
  return outer.map((el, i) => {
    let base = el.dataset.cardId ?? "";
    if (!base) {
      const heading = el.querySelector("h1, h2, h3, h4, [data-card-title]");
      base = slug(heading?.textContent ?? "") || `card-${i + 1}`;
    }
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return { el, key: n > 1 ? `${base}-${n}` : base };
  });
}

interface Spot {
  key: string;
  top: number;
  left: number;
  width: number;
}

export function CardColorBridge() {
  const { state, activeTab, updateUiDesigner } = useUntangle();
  const saved = state.settings.uiDesigner?.cardColors;
  const [editing, setEditing] = useState(false);
  const [spots, setSpots] = useState<Spot[]>([]);
  const [menu, setMenu] = useState<{ tab: string; key: string } | null>(null);
  // A swatch menu belongs to one screen; leaving the screen or picker mode closes it
  const openKey = editing && menu?.tab === activeTab ? menu.key : null;
  const setOpenKey = (key: string | null) => setMenu(key ? { tab: activeTab, key } : null);

  const fullKey = useCallback((key: string) => `${activeTab}:${key}`, [activeTab]);

  // Paint saved colors, and (in picker mode) measure where each card sits
  const sync = useCallback(() => {
    const main = document.querySelector("main");
    if (!main) return;
    const cards = findCards(main as HTMLElement);
    const map = saved ?? {};
    const live = new Set<HTMLElement>();
    for (const { el, key } of cards) {
      live.add(el);
      const color = map[`${activeTab}:${key}`];
      if (el.dataset.cardKey !== key) el.dataset.cardKey = key;
      if (color && color !== "auto" && isCardColor(color)) {
        if (el.dataset.cardColor !== color) el.dataset.cardColor = color;
      } else if (el.dataset.cardColor) {
        delete el.dataset.cardColor;
      }
    }
    // Cards that stopped matching (layout changed): clear what we set
    main.querySelectorAll<HTMLElement>("[data-card-key]").forEach((el) => {
      if (!live.has(el)) {
        delete el.dataset.cardKey;
        delete el.dataset.cardColor;
      }
    });
    if (editing) {
      setSpots(
        cards.map(({ el, key }) => {
          const r = el.getBoundingClientRect();
          return { key, top: r.top, left: r.left, width: r.width };
        }),
      );
    }
  }, [activeTab, editing, saved]);

  // Re-run when the screen's DOM or saved colors change
  useLayoutEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(sync);
    };
    schedule();
    const observer = new MutationObserver(schedule);
    observer.observe(main, { childList: true, subtree: true });
    window.addEventListener("resize", schedule);
    if (editing) window.addEventListener("scroll", schedule, { passive: true, capture: true });
    // Animated entrances (gsap) move cards after mount
    const late = window.setTimeout(schedule, 700);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(late);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, { capture: true } as EventListenerOptions);
    };
  }, [sync, editing]);

  // Open / close picker mode
  useEffect(() => {
    const onOpen = () => {
      setMenu(null);
      setEditing((e) => !e);
    };
    window.addEventListener(OPEN_CARD_COLORS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CARD_COLORS_EVENT, onOpen);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (editing) root.setAttribute("data-card-editing", "");
    else root.removeAttribute("data-card-editing");
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (openKey) setMenu(null);
      else setEditing(false);
    };
    if (editing) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing, openKey]);

  const setColor = (key: string, color: CardColor) => {
    const next = { ...(saved ?? {}) };
    if (color === "auto") delete next[fullKey(key)];
    else next[fullKey(key)] = color;
    updateUiDesigner({ cardColors: next });
  };

  const resetScreen = () => {
    const next = { ...(saved ?? {}) };
    for (const k of Object.keys(next)) if (k.startsWith(`${activeTab}:`)) delete next[k];
    updateUiDesigner({ cardColors: next });
    setOpenKey(null);
  };

  if (!editing || typeof document === "undefined") return null;

  const screenCount = Object.keys(saved ?? {}).filter((k) => k.startsWith(`${activeTab}:`)).length;

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-40" aria-live="polite">
      {/* Click-away layer for an open swatch menu */}
      {openKey && (
        <div className="pointer-events-auto absolute inset-0" onClick={() => setOpenKey(null)} aria-hidden="true" />
      )}

      {spots.map((spot) => {
        const current = saved?.[fullKey(spot.key)] ?? "auto";
        const open = openKey === spot.key;
        const top = Math.max(8, spot.top - 14);
        const menuLeft = Math.min(Math.max(8, spot.left + spot.width / 2 - 150), window.innerWidth - 308);
        const menuAbove = top + 260 > window.innerHeight;
        if (spot.top > window.innerHeight || spot.top < -400) return null;
        return (
          <React.Fragment key={spot.key}>
            <button
              type="button"
              onClick={() => setOpenKey(open ? null : spot.key)}
              aria-expanded={open}
              aria-label={`Change this card's color (now ${CARD_COLORS.find((c) => c.id === current)?.name ?? "Theme"})`}
              className="btn-tactile pointer-events-auto absolute flex h-7 -translate-x-1/2 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] py-0 pr-3 pl-1 text-xs font-semibold text-[var(--text-primary)] shadow-[0_6px_18px_rgba(0,0,0,0.16)]"
              style={{ top, left: spot.left + spot.width / 2 }}
            >
              <span
                className="flex size-5 items-center justify-center rounded-full ring-1 ring-black/15"
                style={{ background: CARD_COLORS.find((c) => c.id === current)?.fill }}
              >
                <Palette className="size-3" style={{ color: CARD_COLORS.find((c) => c.id === current)?.ink }} />
              </span>
              Color
            </button>

            {open && (
              <div
                role="dialog"
                aria-label="Card color"
                className="animate-panel-in pointer-events-auto absolute w-[300px] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-[var(--text-primary)] shadow-[0_18px_48px_rgba(0,0,0,0.22)]"
                style={menuAbove ? { bottom: window.innerHeight - top + 6, left: menuLeft } : { top: top + 34, left: menuLeft }}
              >
                <p className="px-1 pb-2 text-xs font-semibold text-[var(--text-secondary)]">Card color</p>
                <div className="grid grid-cols-4 gap-2">
                  {CARD_COLORS.map((c) => {
                    const active = current === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setColor(spot.key, c.id)}
                        aria-pressed={active}
                        title={c.name}
                        className={`btn-tactile flex flex-col items-center gap-1 rounded-xl p-1 text-[11px] font-medium ${
                          active ? "shadow-[inset_0_0_0_2px_var(--text-primary)]" : ""
                        }`}
                      >
                        <span
                          className="relative flex h-9 w-full items-center justify-center rounded-lg text-sm font-semibold ring-1 ring-black/10"
                          style={{ background: c.fill, color: c.ink }}
                        >
                          {active ? <Check className="size-4" strokeWidth={3} /> : "Aa"}
                        </span>
                        <span className="truncate">{c.name}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="px-1 pt-2 text-[11px] leading-snug text-[var(--text-secondary)]">
                  Each color comes with its own text color, so words stay easy to read.
                </p>
              </div>
            )}
          </React.Fragment>
        );
      })}

      {/* Bottom bar */}
      <div className="pointer-events-auto absolute bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1.5 pr-1.5 pl-4 text-sm text-[var(--text-primary)] shadow-[0_14px_40px_rgba(0,0,0,0.2)] md:bottom-6">
        <Palette className="size-4 shrink-0" />
        <span className="whitespace-nowrap font-medium">Pick a color for any card</span>
        {screenCount > 0 && (
          <button
            type="button"
            onClick={resetScreen}
            className="btn-tactile inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="size-3" />
            Reset screen
          </button>
        )}
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="btn-tactile inline-flex items-center gap-1 rounded-full bg-[var(--text-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--bg-surface)]"
        >
          <X className="size-3" />
          Done
        </button>
      </div>
    </div>,
    document.body,
  );
}
