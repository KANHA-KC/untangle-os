"use client";

import { useEffect } from "react";
import { playFeedback, wasSemanticSoundJustPlayed } from "@/lib/soundEngine";

const INTERACTIVE_SELECTOR =
  'button, a, [role="button"], [role="menuitem"], [role="tab"], input[type="checkbox"], summary';

/**
 * Global bubble-phase click listener that plays a subtle tactile tap + haptic
 * for any interactive element that didn't already trigger a semantic sound.
 */
export function SoundFeedbackBridge() {
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (!e.isTrusted) return;
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest<HTMLElement>(INTERACTIVE_SELECTOR);
      if (!interactive) return;
      if (
        interactive.hasAttribute("disabled") ||
        interactive.getAttribute("aria-disabled") === "true"
      ) {
        return;
      }
      if (interactive.dataset.sound === "none") return;
      if (wasSemanticSoundJustPlayed()) return;

      playFeedback("tap", { semantic: false });
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return null;
}
