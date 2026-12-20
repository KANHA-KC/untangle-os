"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Image as ImageIcon,
  Moon,
  Palette,
  RotateCcw,
  Shapes,
  Shuffle,
  Smile,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { isSoundEnabled, playFeedback, setSoundEnabled } from "@/lib/soundEngine";
import type { UiDesignerSettings } from "@/types/untangle";
import { MascotArt } from "@/components/Mascots";
import { BackdropArt } from "@/components/Backdrop";
import { DEFAULT_PALETTE, PALETTES, isPaletteId, type PaletteId } from "@/lib/palettes";
import {
  BACKDROPS,
  HEADING_FONTS,
  CARD_TONES,
  HIGHLIGHTS,
  MASCOTS,
  MASCOT_TINTS,
  type BackdropId,
  type HeadingFont,
  type HighlightId,
  type MascotId,
  type MascotMood,
  type MascotTint,
  mascotLine,
  resolvePersonalization,
} from "@/lib/personalization";
import { useMascotContext } from "@/components/MascotCompanion";
import { openCardColors } from "@/components/CardColorBridge";

export type PersonalizeSection = "looks" | "colors" | "mascot" | "backdrop" | "style";

const SECTIONS: { id: PersonalizeSection; label: string; hint: string; icon: typeof Palette }[] = [
  { id: "looks", label: "Looks", hint: "Ready-made combos", icon: Sparkles },
  { id: "colors", label: "Colors", hint: "Palette, highlight, mode", icon: Palette },
  { id: "mascot", label: "Mascot", hint: "Your buddy", icon: Smile },
  { id: "backdrop", label: "Backgrounds", hint: "Graphics behind your day", icon: ImageIcon },
  { id: "style", label: "Style", hint: "Fonts, corners, glass", icon: Shapes },
];

interface Look {
  id: string;
  name: string;
  blurb: string;
  theme?: "light" | "dark";
  patch: Partial<UiDesignerSettings>;
}

const LOOKS: Look[] = [
  {
    id: "cozy",
    name: "Cozy night",
    blurb: "Dark, starry and sleepy",
    theme: "dark",
    patch: { paletteId: "butter", highlightId: "lavender", backdropId: "stars", mascotId: "hoot", mascotTint: "lilac", headingFont: "serif", cornerRadius: "pillowy" },
  },
  {
    id: "spring",
    name: "Spring garden",
    blurb: "Fresh greens and flowers",
    theme: "light",
    patch: { paletteId: "matcha", highlightId: "mint", backdropId: "garden", mascotId: "sprout", mascotTint: "mint", headingFont: "rounded", cornerRadius: "pillowy" },
  },
  {
    id: "focus",
    name: "Deep focus",
    blurb: "Quiet grid, no distractions",
    theme: "light",
    patch: { paletteId: "apricot", highlightId: "palette", backdropId: "grid", mascotId: "pebble", mascotTint: "sky", headingFont: "default", cornerRadius: "soft" },
  },
  {
    id: "party",
    name: "Confetti pop",
    blurb: "Bright, playful, a bit loud",
    theme: "light",
    patch: { paletteId: "volt", highlightId: "bubblegum", backdropId: "confetti", mascotId: "mochi", mascotTint: "pink", headingFont: "rounded", cornerRadius: "pillowy" },
  },
  {
    id: "dreamy",
    name: "Dreamy clouds",
    blurb: "Soft aurora and a cloud friend",
    theme: "light",
    patch: { paletteId: "glacier", highlightId: "sky", backdropId: "aurora", mascotId: "nimbus", mascotTint: "lilac", headingFont: "rounded", cornerRadius: "default" },
  },
  {
    id: "notebook",
    name: "Notebook",
    blurb: "Dot grid and typewriter type",
    theme: "light",
    patch: { paletteId: "butter", highlightId: "lemon", backdropId: "dots", mascotId: "knot", mascotTint: "peach", headingFont: "mono", cornerRadius: "soft" },
  },
];

const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialSection?: PersonalizeSection;
}

export function PersonalizeStudio({ isOpen, onClose, initialSection = "looks" }: Props) {
  const { state, toggleTheme, updateUiDesigner, resetUiDesigner } = useUntangle();
  const [section, setSection] = useState<PersonalizeSection>(initialSection);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const ctx = useMascotContext();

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
  const p = resolvePersonalization(ui);
  const activePalette: PaletteId = isPaletteId(ui.paletteId) ? ui.paletteId : DEFAULT_PALETTE;
  const theme = state.settings.theme;
  const set = (patch: Partial<UiDesignerSettings>) => updateUiDesigner(patch);
  const setTheme = (next: "light" | "dark") => {
    if (theme !== next) toggleTheme();
  };

  const applyLook = (look: Look) => {
    set(look.patch);
    if (look.theme) setTheme(look.theme);
  };

  const surprise = () => {
    const mascot = pick(MASCOTS);
    set({
      paletteId: pick(PALETTES).id,
      highlightId: pick(HIGHLIGHTS).id,
      backdropId: pick(BACKDROPS.filter((b) => b.id !== "plain")).id,
      mascotId: mascot.id,
      mascotTint: pick(MASCOT_TINTS).id,
      headingFont: pick(HEADING_FONTS).id,
      cornerRadius: pick(["soft", "default", "pillowy"] as const),
      cardTone: pick(CARD_TONES).id,
    });
  };

  const resetAll = () => {
    resetUiDesigner();
  };

  return (
    <div
      className="animate-overlay-in fixed inset-0 z-50 flex items-end justify-center bg-black/25 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-panel-in flex h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-t-[28px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl sm:h-[88vh] sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Personalize"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {p.mascotId !== "none" ? (
              <MascotArt id={p.mascotId} mood="happy" tint={p.mascotTint} className="size-11 shrink-0" animated />
            ) : (
              <span className="flex size-11 items-center justify-center rounded-2xl bg-[var(--accent-lime)] text-[var(--on-accent)]">
                <Palette className="size-5" />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="font-display truncate text-lg font-semibold tracking-tight">Personalize</h2>
              <p className="truncate text-xs text-[var(--text-secondary)]">
                Make Untangle feel like yours: colors, graphics and a buddy.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={surprise}
              className="btn-tactile hidden items-center gap-1.5 rounded-full bg-[var(--accent-lilac)] px-3.5 py-2 text-xs font-semibold text-[var(--on-accent)] sm:inline-flex"
            >
              <Shuffle className="size-3.5" />
              Surprise me
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Personalize"
              className="btn-tactile flex size-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* Section nav */}
          <nav
            aria-label="Personalize sections"
            className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-[var(--border-hairline)] px-4 py-2.5 md:w-56 md:flex-col md:overflow-visible md:border-r md:border-b-0 md:px-3 md:py-4"
          >
            {SECTIONS.map((s) => {
              const Icon = s.icon;
              const active = section === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSection(s.id)}
                  aria-current={active ? "page" : undefined}
                  className={`flex shrink-0 items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-sm transition-colors md:py-2.5 ${
                    active
                      ? "bg-[var(--text-primary)] text-[var(--bg-surface)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="min-w-0">
                    <span className="block font-medium">{s.label}</span>
                    <span className={`hidden text-[11px] md:block ${active ? "opacity-70" : ""}`}>{s.hint}</span>
                  </span>
                </button>
              );
            })}
            <div className="hidden flex-1 md:block" />
            <button
              type="button"
              onClick={resetAll}
              className="hidden items-center gap-2 rounded-2xl px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] md:flex"
            >
              <RotateCcw className="size-3.5" />
              Reset everything
            </button>
          </nav>

          {/* Controls */}
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
            {section === "looks" && (
              <Section title="Pick a look" subtitle="One tap sets colors, background, mascot and fonts together. Tweak anything after.">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {LOOKS.map((look) => {
                    const pal = PALETTES.find((x) => x.id === look.patch.paletteId)!;
                    const active =
                      activePalette === look.patch.paletteId &&
                      p.backdropId === look.patch.backdropId &&
                      p.mascotId === look.patch.mascotId &&
                      p.highlightId === look.patch.highlightId;
                    return (
                      <button
                        key={look.id}
                        type="button"
                        onClick={() => applyLook(look)}
                        aria-pressed={active}
                        className={`group relative overflow-hidden rounded-3xl border text-left transition-all hover:-translate-y-0.5 hover:shadow-lg ${
                          active ? "border-[var(--text-primary)] shadow-[inset_0_0_0_1px_var(--text-primary)]" : "border-[var(--border-hairline)]"
                        }`}
                      >
                        <div
                          className="relative h-32 overflow-hidden"
                          style={{
                            backgroundColor: look.theme === "dark" ? pal.swatches.dark : pal.swatches.canvas,
                            color: look.theme === "dark" ? "#fff" : pal.swatches.dark,
                          }}
                        >
                          <div className="absolute inset-0 opacity-40" style={{ ["--text-primary" as string]: "currentColor", ["--bg-canvas" as string]: look.theme === "dark" ? pal.swatches.dark : pal.swatches.canvas, ["--accent-lime" as string]: HIGHLIGHTS.find((h) => h.id === look.patch.highlightId)?.id === "palette" ? pal.swatches.primary : HIGHLIGHTS.find((h) => h.id === look.patch.highlightId)!.fill, ["--accent-lilac" as string]: pal.swatches.secondary, ["--accent-sky" as string]: pal.swatches.secondary, ["--accent-terracotta" as string]: pal.swatches.priority, ["--accent-sage" as string]: pal.swatches.success }}>
                            <BackdropArt id={look.patch.backdropId as BackdropId} className="size-full" />
                          </div>
                          <div className="absolute bottom-3 left-3 flex gap-1">
                            {[pal.swatches.primary, pal.swatches.secondary, pal.swatches.success, pal.swatches.priority].map((c) => (
                              <span key={c} className="size-4 rounded-full ring-2 ring-white/70" style={{ background: c }} />
                            ))}
                          </div>
                          <MascotArt
                            id={look.patch.mascotId as Exclude<MascotId, "none">}
                            mood={look.theme === "dark" ? "sleepy" : "happy"}
                            tint={look.patch.mascotTint}
                            className="absolute right-3 bottom-1 size-20 transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-[-4deg]"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2 bg-[var(--bg-surface)] px-4 py-3">
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold">{look.name}</span>
                            <span className="block truncate text-xs text-[var(--text-secondary)]">{look.blurb}</span>
                          </span>
                          {active && <CheckDot />}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={surprise}
                  className="btn-tactile mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border-strong)] px-4 py-3 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <Shuffle className="size-4" />
                  Surprise me with a random mix
                </button>
              </Section>
            )}

            {section === "colors" && (
              <>
                <Section title="Mode">
                  <div className="grid grid-cols-2 gap-3">
                    {(["light", "dark"] as const).map((m) => (
                      <OptionCard key={m} active={theme === m} onClick={() => setTheme(m)}>
                        <div className={`flex h-20 items-center justify-center gap-2 rounded-2xl ${m === "light" ? "bg-[#F4F4F1] text-[#111315]" : "bg-[#15171A] text-[#F4F5F7]"}`}>
                          {m === "light" ? <Sun className="size-6" /> : <Moon className="size-6" />}
                          <span className="flex flex-col gap-1">
                            <span className="h-1.5 w-12 rounded-full bg-current opacity-80" />
                            <span className="h-1.5 w-8 rounded-full bg-current opacity-40" />
                          </span>
                        </div>
                        <p className="mt-2 text-sm font-semibold capitalize">{m}</p>
                      </OptionCard>
                    ))}
                  </div>
                </Section>

                <Section title="Color palette" subtitle="Each palette works in light and dark mode and keeps text easy to read.">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {PALETTES.map((palette) => {
                      const active = activePalette === palette.id;
                      const sw = palette.swatches;
                      return (
                        <OptionCard key={palette.id} active={active} onClick={() => set({ paletteId: palette.id })} row>
                          <span
                            aria-hidden="true"
                            className="relative grid h-14 w-20 shrink-0 grid-cols-2 grid-rows-2 gap-0.5 overflow-hidden rounded-xl p-1 ring-1 ring-black/5"
                            style={{ backgroundColor: sw.canvas }}
                          >
                            <span className="row-span-2 rounded-md" style={{ backgroundColor: sw.dark }}>
                              <span className="mx-auto mt-2 block size-3 rounded-full" style={{ backgroundColor: sw.primary }} />
                            </span>
                            <span className="rounded-md" style={{ backgroundColor: sw.primary }} />
                            <span className="flex items-center justify-center gap-0.5 rounded-md" style={{ backgroundColor: sw.secondary }}>
                              <span className="size-1.5 rounded-full" style={{ backgroundColor: sw.success }} />
                              <span className="size-1.5 rounded-full" style={{ backgroundColor: sw.priority }} />
                            </span>
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">{palette.name}</span>
                            <span className="block truncate text-xs text-[var(--text-secondary)]">{palette.mood}</span>
                          </span>
                        </OptionCard>
                      );
                    })}
                  </div>
                </Section>

                <Section title="Cards" subtitle="How much of your theme color the cards take. Text stays dark on light cards and light on dark cards.">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {CARD_TONES.map((t, i) => {
                      const pal = PALETTES.find((x) => x.id === activePalette)!;
                      const hl = HIGHLIGHTS.find((h) => h.id === p.highlightId)!;
                      const accent = hl.id === "palette" ? pal.swatches.primary : hl.fill;
                      const dark = theme === "dark";
                      const base = dark ? pal.swatches.dark : "#FFFFFF";
                      const pct = [0, dark ? 8 : 16, dark ? 15 : 34][i];
                      const fill = `color-mix(in srgb, ${accent} ${pct}%, ${base})`;
                      return (
                        <OptionCard key={t.id} active={p.cardTone === t.id} onClick={() => set({ cardTone: t.id })}>
                          <div
                            className="flex h-16 items-center gap-2 rounded-xl p-2"
                            style={{ background: dark ? pal.swatches.dark : pal.swatches.canvas }}
                          >
                            {[0, 1].map((k) => (
                              <span
                                key={k}
                                className="flex h-full flex-1 flex-col justify-center gap-1 rounded-lg px-2 ring-1 ring-black/5"
                                style={{ background: fill }}
                              >
                                <span className="h-1.5 w-3/4 rounded-full" style={{ background: dark ? "#F4F4F1" : "#141414" }} />
                                <span className="h-1.5 w-1/2 rounded-full opacity-50" style={{ background: dark ? "#F4F4F1" : "#141414" }} />
                              </span>
                            ))}
                          </div>
                          <p className="mt-2 text-sm font-semibold">{t.name}</p>
                          <p className="text-xs leading-snug text-[var(--text-secondary)]">{t.blurb}</p>
                        </OptionCard>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      window.setTimeout(openCardColors, 50);
                    }}
                    className="btn-tactile mt-3 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] px-4 py-2 text-sm font-semibold hover:bg-[var(--bg-subtle)]"
                  >
                    <Palette className="size-4" />
                    Pick colors card by card
                  </button>
                </Section>

                <Section title="Highlight color" subtitle="The fill used on buttons, the energy pill, tags and the active tab.">
                  <div className="flex flex-wrap gap-2.5">
                    {HIGHLIGHTS.map((h) => {
                      const active = p.highlightId === h.id;
                      const pal = PALETTES.find((x) => x.id === activePalette)!;
                      const fill = h.id === "palette" ? pal.swatches.primary : h.fill;
                      const second = h.id === "palette" ? pal.swatches.secondary : h.second;
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => set({ highlightId: h.id as HighlightId })}
                          aria-pressed={active}
                          className={`flex items-center gap-2 rounded-full border py-1.5 pr-3.5 pl-1.5 text-sm font-medium transition-all ${
                            active ? "border-[var(--text-primary)] shadow-[inset_0_0_0_1px_var(--text-primary)]" : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          <span className="relative flex size-7 overflow-hidden rounded-full ring-1 ring-black/10">
                            <span className="h-full w-1/2" style={{ background: fill }} />
                            <span className="h-full w-1/2" style={{ background: second }} />
                          </span>
                          {h.id === "palette" ? "From palette" : h.name}
                          {active && <Check className="size-3.5" strokeWidth={3} />}
                        </button>
                      );
                    })}
                  </div>
                </Section>
              </>
            )}

            {section === "mascot" && (
              <>
                <Section title="Choose your buddy" subtitle="Your buddy cheers when you finish a priority, and gets sleepy late at night.">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                    {MASCOTS.map((m) => (
                      <OptionCard
                        key={m.id}
                        active={p.mascotId === m.id}
                        onClick={() => set({ mascotId: m.id, mascotName: ui.mascotName && MASCOTS.some((x) => x.name === ui.mascotName) ? m.name : ui.mascotName })}
                      >
                        <div className="flex h-24 items-center justify-center rounded-2xl bg-[var(--bg-subtle)]">
                          <MascotArt id={m.id} mood={p.mascotId === m.id ? "happy" : "calm"} tint={p.mascotId === m.id ? p.mascotTint : undefined} className="size-20" animated={p.mascotId === m.id} />
                        </div>
                        <p className="mt-2 text-sm font-semibold">{m.name}</p>
                        <p className="text-xs leading-snug text-[var(--text-secondary)]">{m.blurb}</p>
                      </OptionCard>
                    ))}
                    <OptionCard active={p.mascotId === "none"} onClick={() => set({ mascotId: "none" })}>
                      <div className="flex h-24 items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] text-[var(--text-secondary)]">
                        <X className="size-6" />
                      </div>
                      <p className="mt-2 text-sm font-semibold">No buddy</p>
                      <p className="text-xs leading-snug text-[var(--text-secondary)]">Keep it quiet</p>
                    </OptionCard>
                  </div>
                </Section>

                {p.mascotId !== "none" && (
                  <>
                    <Section title="Moods" subtitle="How your buddy reacts through the day.">
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {(
                          [
                            ["calm", "Starting out"],
                            ["happy", "Making progress"],
                            ["proud", "Goal done"],
                            ["sleepy", "Late night"],
                          ] as [MascotMood, string][]
                        ).map(([mood, label]) => (
                          <div key={mood} className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 text-center">
                            <MascotArt id={p.mascotId as Exclude<MascotId, "none">} mood={mood} tint={p.mascotTint} className="mx-auto size-16" />
                            <p className="mt-1 text-xs font-medium text-[var(--text-secondary)]">{label}</p>
                          </div>
                        ))}
                      </div>
                    </Section>

                    <Section title="Name">
                      <input
                        type="text"
                        maxLength={20}
                        value={ui.mascotName ?? ""}
                        placeholder={MASCOTS.find((m) => m.id === p.mascotId)?.name}
                        onChange={(e) => set({ mascotName: e.target.value })}
                        className="w-full max-w-xs rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm outline-none focus:border-[var(--text-primary)]"
                        aria-label="Buddy name"
                      />
                    </Section>

                    <Section title="Color">
                      <div className="flex flex-wrap gap-2">
                        {MASCOT_TINTS.map((t) => {
                          const active = (p.mascotTint ?? MASCOTS.find((m) => m.id === p.mascotId)!.defaultTint) === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => set({ mascotTint: t.id as MascotTint })}
                              aria-pressed={active}
                              aria-label={t.label}
                              title={t.label}
                              className={`relative flex size-10 items-center justify-center rounded-full ring-offset-2 ring-offset-[var(--bg-surface)] transition-transform hover:scale-110 ${active ? "ring-2 ring-[var(--text-primary)]" : "ring-1 ring-black/10"}`}
                              style={{ background: t.id === "palette" ? "conic-gradient(var(--accent-lime), var(--accent-lilac), var(--accent-sky), var(--accent-lime))" : t.fill }}
                            >
                              {active && <Check className="size-4 text-[#24212B]" strokeWidth={3} />}
                            </button>
                          );
                        })}
                      </div>
                    </Section>

                    <Section title="Size">
                      <Segmented
                        value={p.mascotSize}
                        options={[
                          ["small", "Small"],
                          ["medium", "Medium"],
                          ["large", "Large"],
                        ]}
                        onChange={(v) => set({ mascotSize: v as UiDesignerSettings["mascotSize"] })}
                      />
                    </Section>

                    <Section title="Where it shows">
                      <div className="space-y-2">
                        <Toggle label="Floating in the corner" hint="Tap it any time for a short message." checked={p.mascotInCorner} onChange={(v) => set({ mascotInCorner: v })} />
                        <Toggle label="On the Today card" hint="Next to your greeting." checked={p.mascotOnToday} onChange={(v) => set({ mascotOnToday: v })} />
                        <Toggle label="Speech bubbles" hint="Short, kind nudges. Never sounds or popups." checked={p.mascotTalks} onChange={(v) => set({ mascotTalks: v })} />
                      </div>
                    </Section>
                  </>
                )}
              </>
            )}

            {section === "backdrop" && (
              <>
                <Section title="Background graphic" subtitle="Drawn in your palette colors, so it always matches.">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {BACKDROPS.map((b) => (
                      <OptionCard key={b.id} active={p.backdropId === b.id} onClick={() => set({ backdropId: b.id })}>
                        <div className="relative h-24 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                          <div className="absolute inset-0" style={{ opacity: b.id === "aurora" ? 0.85 : 0.75 }}>
                            <BackdropArt id={b.id} className="absolute inset-0 size-full" />
                          </div>
                          {b.id === "plain" && (
                            <span className="absolute inset-0 flex items-center justify-center text-xs text-[var(--text-secondary)]">None</span>
                          )}
                        </div>
                        <p className="mt-2 text-sm font-semibold">{b.name}</p>
                        <p className="text-xs text-[var(--text-secondary)]">{b.blurb}</p>
                      </OptionCard>
                    ))}
                  </div>
                </Section>
                {p.backdropId !== "plain" && (
                  <Section title="How visible">
                    <Slider value={p.backdropIntensity} onChange={(v) => set({ backdropIntensity: v })} left="Barely there" right="Bold" label="Background visibility" />
                  </Section>
                )}
              </>
            )}

            {section === "style" && (
              <>
                <Section title="Heading font" subtitle="Used for your greeting and page titles.">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {HEADING_FONTS.map((f) => (
                      <OptionCard key={f.id} active={p.headingFont === f.id} onClick={() => set({ headingFont: f.id as HeadingFont })}>
                        <div className="flex h-16 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-2xl font-semibold" style={{ fontFamily: f.stack }}>
                          Aa
                        </div>
                        <p className="mt-2 text-sm font-semibold">{f.name}</p>
                      </OptionCard>
                    ))}
                  </div>
                </Section>

                <Section title="Corners">
                  <div className="grid grid-cols-3 gap-3">
                    {(
                      [
                        ["soft", "Sharp", 6],
                        ["default", "Balanced", 14],
                        ["pillowy", "Pillowy", 24],
                      ] as const
                    ).map(([id, label, r]) => (
                      <OptionCard key={id} active={ui.cornerRadius === id} onClick={() => set({ cornerRadius: id })}>
                        <div className="flex h-16 items-center justify-center">
                          <span className="h-12 w-16 border-2 border-[var(--text-primary)] bg-[var(--accent-lime)]" style={{ borderRadius: r }} />
                        </div>
                        <p className="mt-2 text-center text-sm font-semibold">{label}</p>
                      </OptionCard>
                    ))}
                  </div>
                </Section>

                <Section title="Buttons">
                  <Segmented
                    value={ui.buttonStyle}
                    options={[
                      ["matte", "Matte"],
                      ["crisp", "Crisp"],
                      ["liquid-glass", "Glassy"],
                    ]}
                    onChange={(v) => set({ buttonStyle: v as UiDesignerSettings["buttonStyle"] })}
                  />
                </Section>

                <Section title="Glass effect" subtitle="How frosted menus and panels look.">
                  <Slider value={ui.glassIntensity} onChange={(v) => set({ glassIntensity: v })} left="Clear" right="Frosted" label="Glass intensity" />
                </Section>

                <Section title="Feedback" subtitle="Gentle taps and chimes as you check things off.">
                  <Toggle
                    label="Sounds & haptics"
                    hint="Plays soft clicks and vibrations on supported devices."
                    checked={soundOn}
                    onChange={(next) => {
                      setSoundEnabled(next);
                      setSoundOn(next);
                      if (next) playFeedback("toggle");
                    }}
                  />
                </Section>
              </>
            )}

            <button
              type="button"
              onClick={resetAll}
              className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] md:hidden"
            >
              <RotateCcw className="size-3.5" />
              Reset everything
            </button>
          </div>

          {/* Live preview */}
          <aside className="hidden w-80 shrink-0 border-l border-[var(--border-hairline)] p-4 lg:block">
            <p className="mb-2 text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase">Live preview</p>
            <LivePreview ctxLine={p.mascotId !== "none" ? mascotLine(ctx, p.mascotName) : ""} />
          </aside>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-hairline)] px-5 py-3 sm:px-6">
          <span className="mr-auto text-xs text-[var(--text-secondary)]">Changes save as you go.</span>
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile rounded-full bg-[var(--text-primary)] px-5 py-2 text-sm font-medium text-[var(--bg-canvas)]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

function LivePreview({ ctxLine }: { ctxLine: string }) {
  const { state } = useUntangle();
  const p = resolvePersonalization(state.settings.uiDesigner);
  return (
    <div className="relative h-[calc(100%-1.5rem)] overflow-hidden rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
      {p.backdropId !== "plain" && (
        <div className="pointer-events-none absolute inset-0" style={{ opacity: (p.backdropIntensity / 100) * (p.backdropId === "aurora" ? 0.75 : 0.4) + 0.05 }}>
          <BackdropArt id={p.backdropId} className="absolute inset-0 size-full" />
        </div>
      )}
      <div className="relative space-y-3 p-3">
        <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-display text-lg leading-tight font-semibold">Good morning</p>
              <p className="text-[11px] text-[var(--text-secondary)]">Sat 19 Dec · 72% energy</p>
            </div>
            {p.mascotId !== "none" && p.mascotOnToday && (
              <MascotArt id={p.mascotId} mood="happy" tint={p.mascotTint} className="size-12 shrink-0" animated />
            )}
          </div>
          <div className="mt-3 flex gap-1">
            <span className="h-1.5 flex-1 rounded-full bg-[var(--accent-lime)]" />
            <span className="h-1.5 flex-1 rounded-full bg-[var(--accent-lime)]" />
            <span className="h-1.5 flex-1 rounded-full bg-[var(--bg-subtle)]" />
          </div>
          <div className="mt-3 space-y-1.5">
            {["Send the draft", "Gym, 30 min", "Call mom"].map((t, i) => (
              <div key={t} className="flex items-center gap-2 rounded-[var(--radius-control)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs">
                <span className={`flex size-4 items-center justify-center rounded-full border ${i < 2 ? "border-transparent bg-[var(--accent-sage)] text-[var(--on-sage)]" : "border-[var(--border-strong)]"}`}>
                  {i < 2 && <Check className="size-2.5" strokeWidth={3} />}
                </span>
                <span className={i < 2 ? "text-[var(--text-secondary)] line-through" : ""}>{t}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-full bg-[var(--energy-pill-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--energy-pill-text)]">Energy 72</span>
          <span className="rounded-full bg-[var(--accent-lilac)] px-2.5 py-1 text-[11px] font-medium text-[var(--on-accent)]">This week</span>
          <span className="rounded-full bg-[var(--accent-terracotta)] px-2.5 py-1 text-[11px] font-medium text-[var(--on-terracotta)]">Priority</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="card-lime rounded-[var(--radius-card)] p-2.5">
            <p className="text-[10px] font-medium opacity-80">Done days</p>
            <p className="font-display text-xl font-semibold">12</p>
          </div>
          <div className="rounded-[var(--radius-card)] bg-[var(--rail-bg)] p-2.5 text-[var(--rail-ink)]">
            <p className="text-[10px] font-medium opacity-70">Streak</p>
            <p className="font-display text-xl font-semibold">4</p>
          </div>
        </div>
      </div>
      {p.mascotId !== "none" && p.mascotInCorner && (
        <div className="absolute right-2 bottom-2 flex flex-col items-end gap-1">
          {p.mascotTalks && ctxLine && (
            <div className="max-w-[190px] rounded-2xl rounded-br-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] leading-snug shadow-md">
              {ctxLine}
            </div>
          )}
          <MascotArt id={p.mascotId} mood="calm" tint={p.mascotTint} className={p.mascotSize === "large" ? "size-20" : p.mascotSize === "small" ? "size-11" : "size-14"} animated />
        </div>
      )}
    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="mb-7">
      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
      {subtitle && <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{subtitle}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function CheckDot() {
  return (
    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--text-primary)] text-[var(--bg-surface)]">
      <Check className="size-3" strokeWidth={3} />
    </span>
  );
}

function OptionCard({
  active,
  onClick,
  children,
  row = false,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  row?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`relative rounded-3xl border bg-[var(--bg-surface)] p-2.5 text-left transition-all hover:-translate-y-0.5 ${
        row ? "flex items-center gap-3" : "block"
      } ${active ? "border-[var(--text-primary)] shadow-[inset_0_0_0_1px_var(--text-primary)]" : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"}`}
    >
      {children}
      {active && (
        <span className={row ? "" : "absolute top-3.5 right-3.5"}>
          <CheckDot />
        </span>
      )}
    </button>
  );
}

function Segmented({
  value,
  options,
  onChange,
}: {
  value: string;
  options: readonly (readonly [string, string])[];
  onChange: (v: string) => void;
}) {
  return (
    <div role="group" className="inline-flex rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
      {options.map(([id, label]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
            value === id ? "bg-[var(--text-primary)] text-[var(--bg-surface)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-left"
    >
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-[var(--text-secondary)]">{hint}</span>}
      </span>
      <span className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${checked ? "bg-[var(--accent-sage)]" : "bg-[var(--border-strong)]"}`}>
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-[18px]" : "translate-x-0.5"}`} />
      </span>
    </button>
  );
}

function Slider({ value, onChange, left, right, label }: { value: number; onChange: (v: number) => void; left: string; right: string; label: string }) {
  return (
    <div className="max-w-md">
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--text-primary)]"
      />
      <div className="mt-1 flex justify-between text-xs text-[var(--text-secondary)]">
        <span>{left}</span>
        <span>{right}</span>
      </div>
    </div>
  );
}
