"use client";

import React, { useEffect } from "react";
import { Check, Moon, RotateCcw, Star, Sun, X } from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { UiDesignerSettings } from "@/types/untangle";
import { LiquidGlass } from "@/components/LiquidGlass";
import { DEFAULT_PALETTE, PALETTES, isPaletteId } from "@/lib/palettes";

interface UiDesignerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function UiDesignerModal({ isOpen, onClose }: UiDesignerModalProps) {
  const { state, toggleTheme, updateUiDesigner, resetUiDesigner } = useUntangle();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const ui: UiDesignerSettings = state.settings.uiDesigner ?? {
    buttonStyle: "matte",
    cornerRadius: "default",
    glassIntensity: 65,
  };
  const activePalette = isPaletteId(ui.paletteId) ? ui.paletteId : DEFAULT_PALETTE;

  return (
    <div
      className="animate-overlay-in fixed inset-0 z-50 flex items-center justify-center bg-black/18 p-4"
      onClick={onClose}
    >
      <LiquidGlass
        variant="panel"
        options={{
          scale: -115,
          chroma: 7,
          border: 0.09,
          blur: 5,
          saturate: 1.85,
          fallbackBlur: 18,
        }}
        className="animate-panel-in max-h-[88vh] w-full max-w-lg overflow-y-auto p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Look and colors"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight">
              Look &amp; colors
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Choose a color palette for light and dark mode.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Look and colors"
            className="btn-tactile flex size-8 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Live Preview */}
        <div className="mt-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Preview
            </span>
            <button
              type="button"
              onClick={() => toggleTheme()}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium"
            >
              {state.settings.theme === "light" ? (
                <>
                  <Moon className="size-3.5" />
                  <span>Dark mode</span>
                </>
              ) : (
                <>
                  <Sun className="size-3.5" />
                  <span>Light mode</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
              Mon 7
            </span>
            <span className="rounded-full bg-[var(--text-primary)] px-3 py-1 text-xs font-medium text-[var(--bg-canvas)]">
              Sat 12
            </span>
            <span className="rounded-full bg-[var(--accent-lime)] px-3 py-1 text-xs font-medium text-[var(--on-accent)]">
              Energy
            </span>
            <span className="rounded-full bg-[var(--accent-lilac)] px-3 py-1 text-xs font-medium text-[var(--on-accent)]">
              This week
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-sage)] px-3 py-1 text-xs font-medium text-[var(--on-sage)]">
              <Check className="size-3" aria-hidden="true" />
              Done
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-terracotta)] px-3 py-1 text-xs font-medium text-[var(--on-terracotta)]">
              <Star className="size-3" aria-hidden="true" />
              Priority
            </span>
          </div>
        </div>

        {/* Color palettes */}
        <fieldset className="mt-5">
          <legend className="text-xs font-semibold text-[var(--text-primary)]">Color palette</legend>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Each palette works in light and dark mode and meets WCAG AA text contrast.
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {PALETTES.map((palette) => {
              const active = activePalette === palette.id;
              const sw = palette.swatches;
              return (
                <label
                  key={palette.id}
                  className={`row-interactive relative flex cursor-pointer items-center gap-3 rounded-2xl border bg-[var(--bg-surface)] p-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus-ring)] ${
                    active
                      ? "border-[var(--text-primary)] shadow-[inset_0_0_0_1px_var(--text-primary)]"
                      : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <input
                    type="radio"
                    name="color-palette"
                    value={palette.id}
                    checked={active}
                    aria-label={`${palette.name}: ${palette.mood}`}
                    onChange={() => updateUiDesigner({ paletteId: palette.id })}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className="relative grid h-12 w-16 shrink-0 grid-cols-2 grid-rows-2 gap-0.5 overflow-hidden rounded-xl p-1 ring-1 ring-black/5"
                    style={{ backgroundColor: sw.canvas }}
                  >
                    <span className="row-span-2 rounded-md" style={{ backgroundColor: sw.dark }}>
                      <span
                        className="mx-auto mt-1.5 block size-2.5 rounded-full"
                        style={{ backgroundColor: sw.primary }}
                      />
                    </span>
                    <span className="rounded-md" style={{ backgroundColor: sw.primary }} />
                    <span className="flex items-center justify-center gap-0.5 rounded-md" style={{ backgroundColor: sw.secondary }}>
                      <span className="size-1.5 rounded-full" style={{ backgroundColor: sw.success }} />
                      <span className="size-1.5 rounded-full" style={{ backgroundColor: sw.priority }} />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-[var(--text-primary)]">
                      {palette.name}
                    </span>
                    <span className="block truncate text-xs text-[var(--text-secondary)]">{palette.mood}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                      active
                        ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-surface)]"
                        : "border-[var(--border-strong)]"
                    }`}
                  >
                    {active && <Check className="size-3" strokeWidth={3} />}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Footer */}
        <div className="mt-6 flex items-center justify-between border-t border-[var(--border-hairline)] pt-4">
          <button
            type="button"
            onClick={resetUiDesigner}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="size-3.5" />
            <span>Reset to default</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="btn-tactile rounded-full bg-[var(--text-primary)] px-5 py-2 text-xs font-medium text-[var(--bg-canvas)]"
          >
            Done
          </button>
        </div>
      </LiquidGlass>
    </div>
  );
}
