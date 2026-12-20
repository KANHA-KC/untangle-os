"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, Download, Eye, EyeOff, ImagePlus, Share2, X } from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { trackEvent } from "@/lib/analytics";
import { buildShareData, type ShareTemplate } from "@/lib/shareStats";
import { PAPER, buildVisionShare, visionDefaultYear } from "@/lib/visionBoard";
import type { VisionCard } from "@/types/untangle";
import {
  SHARE_SIZES,
  SHARE_STYLES,
  canvasToBlob,
  loadShareFont,
  renderShareCard,
  type ShareSize,
  type ShareStyle,
} from "@/lib/shareCard";

/** Open the share sheet from anywhere (TopNav owns the modal and listens for this). */
export const SHARE_CARD_EVENT = "untangle:share-card";
export type ShareCardRequest = ShareTemplate | { template: ShareTemplate; year?: number };
export function openShareCard(template: ShareTemplate = "week", year?: number) {
  const detail: ShareCardRequest = year ? { template, year } : template;
  window.dispatchEvent(new CustomEvent<ShareCardRequest>(SHARE_CARD_EVENT, { detail }));
}

/** Loads a board picture for the canvas. Remote pictures need CORS, or the image can't be saved. */
function loadBoardImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith("data:")) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function detectFileShare(): boolean {
  if (typeof navigator === "undefined" || typeof File === "undefined") return false;
  try {
    const probe = new File([new Blob()], "x.png", { type: "image/png" });
    return Boolean(navigator.canShare?.({ files: [probe] }));
  } catch {
    return false;
  }
}

interface ShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTemplate?: ShareTemplate;
  /** Vision board year to start on */
  initialYear?: number;
}

const TEMPLATES: { id: ShareTemplate; label: string }[] = [
  { id: "day", label: "Today" },
  { id: "week", label: "This week" },
  { id: "habits", label: "Habits" },
  { id: "vision", label: "Vision board" },
];

const STYLE_SWATCH: Record<ShareStyle, string> = {
  ink: "bg-[#111214]",
  lime: "bg-[#D4F34A]",
  paper: "bg-[#F4F4F1] border border-[var(--border-strong)]",
  sticker:
    "bg-[conic-gradient(#cfcfcf_25%,#fff_0_50%,#cfcfcf_0_75%,#fff_0)] bg-[length:10px_10px]",
  photo: "bg-gradient-to-br from-[#94D7EC] via-[#7A69E0] to-[#EC5A56]",
};

const pill = (active: boolean) =>
  `btn-tactile rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
    active
      ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
      : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
  }`;

export function ShareCardModal({ isOpen, onClose, initialTemplate = "week", initialYear }: ShareCardModalProps) {
  const { state, updateVisionCard } = useUntangle();
  const [visionYear, setVisionYear] = useState(() => initialYear ?? visionDefaultYear(new Date()));
  const [blankHidden, setBlankHidden] = useState(true);
  const [images, setImages] = useState<Map<string, HTMLImageElement>>(() => new Map());
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [template, setTemplate] = useState<ShareTemplate>(initialTemplate);
  const [style, setStyle] = useState<ShareStyle>("ink");
  const [size, setSize] = useState<ShareSize>("story");
  const [includeWords, setIncludeWords] = useState(false);
  const [fontFamily, setFontFamily] = useState<string | null>(null);
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  // Mounted only after a click (TopNav renders it on demand), so this runs in the browser
  const [canShareFiles] = useState(detectFileShare);

  useEffect(() => {
    if (!isOpen) return;
    let alive = true;
    void loadShareFont().then((f) => alive && setFontFamily(f));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      alive = false;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  const visionCards = (state.visionCards ?? []).filter((c) => c.year === visionYear);

  // Vision board: load the pictures that are shown (once each)
  // JSON, not a joined string: picture data URLs contain commas
  const pictureKey = JSON.stringify(
    visionCards
      .filter((c) => c.kind === "picture" && c.imageUrl && !c.shareHidden)
      .map((c) => ({ id: c.id, src: c.imageUrl as string }))
  );
  useEffect(() => {
    if (!isOpen || template !== "vision") return;
    const wanted = JSON.parse(pictureKey) as { id: string; src: string }[];
    if (wanted.length === 0) return;
    let alive = true;
    void Promise.all(wanted.map(async (w) => [w.id, await loadBoardImage(w.src)] as const)).then((pairs) => {
      if (!alive) return;
      const next = new Map<string, HTMLImageElement>();
      for (const [id, img] of pairs) if (img) next.set(id, img);
      setImages(next);
    });
    return () => {
      alive = false;
    };
  }, [isOpen, template, pictureKey]);

  // Draw the preview whenever anything changes
  useEffect(() => {
    if (!isOpen || !fontFamily || !canvasRef.current) return;
    const now = new Date();
    const data =
      template === "vision"
        ? buildVisionShare(state, now, { includeWords, year: visionYear, showHiddenAsBlank: blankHidden })
        : buildShareData(template, state, now, { includeWords });
    renderShareCard(canvasRef.current, data, { size, style, fontFamily, photo, images });
  }, [isOpen, fontFamily, template, style, size, includeWords, photo, state, visionYear, blankHidden, images]);

  // Free the photo's object URL when it changes or the modal closes
  useEffect(() => {
    return () => {
      if (photo?.src.startsWith("blob:")) URL.revokeObjectURL(photo.src);
    };
  }, [photo]);

  const say = (msg: string) => {
    setFlash(msg);
    setTimeout(() => setFlash(null), 2200);
  };

  const fileName = `untangle-${template}-${new Date().toISOString().slice(0, 10)}.png`;

  const getBlob = useCallback(async () => {
    if (!canvasRef.current) throw new Error("No card");
    return canvasToBlob(canvasRef.current);
  }, []);

  const handleDownload = async () => {
    setBusy(true);
    try {
      const blob = await getBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      trackEvent("share_card_exported", { template, style, size, method: "download" });
      say("Saved");
    } catch {
      say("Couldn't make the image. A picture from another site may block saving: hide it and try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    setBusy(true);
    try {
      const blob = await getBlob();
      const file = new File([blob], fileName, { type: "image/png" });
      await navigator.share({ files: [file] });
      trackEvent("share_card_exported", { template, style, size, method: "share" });
    } catch (err) {
      // Closing the share sheet is not an error worth showing
      if ((err as Error)?.name !== "AbortError") say("Couldn't open sharing, try Save");
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    setBusy(true);
    try {
      const blob = await getBlob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      trackEvent("share_card_exported", { template, style, size, method: "copy" });
      say("Copied");
    } catch {
      say("Copy isn't supported here, try Save");
    } finally {
      setBusy(false);
    }
  };

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    const img = new Image();
    img.onload = () => {
      setPhoto(img);
      setStyle("photo");
    };
    img.src = URL.createObjectURL(file);
  };

  if (!isOpen) return null;

  const { w, h } = SHARE_SIZES[size];
  const showWordsToggle = template !== "week";
  const transparent = style === "sticker";

  return (
    <div
      className="animate-overlay-in fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-panel-in flex max-h-[92vh] w-full max-w-3xl flex-col overflow-y-auto rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Share your progress"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-full bg-[var(--accent-lime)] text-[var(--on-accent)]">
              <Share2 className="size-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold tracking-tight">Share your progress</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {template === "vision"
                  ? "Show how your board is filling up. Hide any card you want to keep private."
                  : "Make an image for your story or feed. Task titles are never on it."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="btn-tactile flex size-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          {/* Preview */}
          <div className="flex items-start justify-center">
            <div
              className={`relative w-full overflow-hidden rounded-2xl shadow-lg ring-1 ring-black/5 ${
                transparent
                  ? "bg-[conic-gradient(#d8d8d4_25%,#efefec_0_50%,#d8d8d4_0_75%,#efefec_0)] bg-[length:24px_24px]"
                  : "bg-[var(--bg-subtle)]"
              }`}
              style={{ aspectRatio: `${w} / ${h}`, maxWidth: size === "story" ? 300 : 340 }}
            >
              {transparent && (
                <div className="absolute inset-0 bg-gradient-to-b from-[#3D88C8]/70 via-[#279BA6]/50 to-[#141414]/80" />
              )}
              <canvas
                ref={canvasRef}
                className="relative block size-full"
                aria-label="Preview of your share image"
              />
              {!fontFamily && (
                <div className="absolute inset-0 flex items-center justify-center text-xs text-[var(--text-secondary)]">
                  Drawing…
                </div>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-col gap-4">
            <fieldset>
              <legend className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">What to share</legend>
              <div className="flex flex-wrap gap-1.5">
                {TEMPLATES.map((t) => (
                  <button key={t.id} type="button" onClick={() => setTemplate(t.id)} className={pill(template === t.id)} aria-pressed={template === t.id}>
                    {t.label}
                  </button>
                ))}
              </div>
            </fieldset>

            {template === "vision" && (
              <VisionShareControls
                year={visionYear}
                onYear={setVisionYear}
                cards={visionCards}
                blankHidden={blankHidden}
                onBlankHidden={setBlankHidden}
                onToggle={(id, hidden) => updateVisionCard(id, { shareHidden: hidden })}
                onAll={(hidden) => visionCards.forEach((c) => !!c.shareHidden !== hidden && updateVisionCard(c.id, { shareHidden: hidden }))}
              />
            )}

            <fieldset>
              <legend className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">Look</legend>
              <div className="grid grid-cols-5 gap-2">
                {SHARE_STYLES.map((s) => {
                  const active = style === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      title={s.hint}
                      aria-pressed={active}
                      onClick={() => {
                        if (s.id === "photo" && !photo) {
                          fileRef.current?.click();
                          return;
                        }
                        setStyle(s.id);
                      }}
                      className={`btn-tactile flex flex-col items-center gap-1.5 rounded-xl p-1.5 text-[11px] font-medium ${
                        active ? "bg-[var(--bg-subtle)] text-[var(--text-primary)] ring-2 ring-[var(--text-primary)]" : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/70"
                      }`}
                    >
                      <span className={`h-9 w-full rounded-lg ${STYLE_SWATCH[s.id]}`} />
                      {s.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] leading-snug text-[var(--text-secondary)]">
                {style === "sticker"
                  ? "See-through PNG: add it as a sticker over a photo in Instagram or Snapchat."
                  : style === "photo"
                    ? "Your photo stays on this device. It is never uploaded."
                    : SHARE_STYLES.find((s) => s.id === style)?.hint}
              </p>
              {style === "photo" && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="btn-tactile mt-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium"
                >
                  <ImagePlus className="size-3.5" />
                  {photo ? "Change photo" : "Pick a photo"}
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">Size</legend>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(SHARE_SIZES) as ShareSize[]).map((s) => (
                  <button key={s} type="button" onClick={() => setSize(s)} className={pill(size === s)} aria-pressed={size === s}>
                    {SHARE_SIZES[s].label}
                  </button>
                ))}
              </div>
            </fieldset>

            {showWordsToggle && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-[var(--bg-subtle)] p-3 text-xs">
                <input
                  type="checkbox"
                  checked={includeWords}
                  onChange={(e) => setIncludeWords(e.target.checked)}
                  className="mt-0.5 size-4 accent-[var(--text-primary)]"
                />
                <span>
                  <span className="block font-semibold text-[var(--text-primary)]">Include my words</span>
                  <span className="text-[var(--text-secondary)]">
                    {template === "day"
                      ? "Adds today's “done today” note, if you ended your day."
                      : template === "vision"
                        ? "Shows the text on your cards and your word of the year. Hidden cards stay blank."
                        : "Shows your habit names instead of “Habit 1”."}
                  </span>
                </span>
              </label>
            )}

            <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
              {canShareFiles && (
                <button
                  type="button"
                  onClick={handleShare}
                  disabled={busy || !fontFamily}
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-2 text-sm font-medium text-[var(--bg-canvas)] disabled:opacity-50"
                >
                  <Share2 className="size-4" />
                  Share
                </button>
              )}
              <button
                type="button"
                onClick={handleDownload}
                disabled={busy || !fontFamily}
                className={`btn-tactile inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium disabled:opacity-50 ${
                  canShareFiles
                    ? "border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                    : "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                }`}
              >
                <Download className="size-4" />
                Save image
              </button>
              <button
                type="button"
                onClick={handleCopy}
                disabled={busy || !fontFamily}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium disabled:opacity-50"
              >
                <Copy className="size-4" />
                Copy
              </button>
              {flash && (
                <span role="status" className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                  <Check className="size-3.5" />
                  {flash}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Vision board: year, and which cards show ---------- */

const KIND_LABEL: Record<VisionCard["kind"], string> = {
  goal: "Goal",
  picture: "Picture",
  quote: "Quote",
  note: "Note",
  text: "Text",
};

function VisionShareControls({
  year,
  onYear,
  cards,
  blankHidden,
  onBlankHidden,
  onToggle,
  onAll,
}: {
  year: number;
  onYear: (y: number) => void;
  cards: VisionCard[];
  blankHidden: boolean;
  onBlankHidden: (v: boolean) => void;
  onToggle: (id: string, hidden: boolean) => void;
  onAll: (hidden: boolean) => void;
}) {
  const shown = cards.filter((c) => !c.shareHidden).length;
  return (
    <fieldset className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <legend className="text-xs font-semibold text-[var(--text-secondary)]">
          Cards on the image · {shown}/{cards.length}
        </legend>
        <div className="flex items-center gap-0.5 rounded-full border border-[var(--border-hairline)] px-1">
          <button type="button" onClick={() => onYear(year - 1)} aria-label={`Show ${year - 1}`} className="rounded-full p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <ChevronLeft className="size-3.5" />
          </button>
          <span className="text-xs font-semibold tabular-nums">{year}</span>
          <button type="button" onClick={() => onYear(year + 1)} aria-label={`Show ${year + 1}`} className="rounded-full p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <ChevronRight className="size-3.5" />
          </button>
        </div>
      </div>

      {cards.length === 0 ? (
        <p className="rounded-xl bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-secondary)]">
          Nothing on your {year} board yet. Add a few cards, then come back to share it.
        </p>
      ) : (
        <>
          <ul className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-[var(--border-hairline)] p-1">
            {cards.map((c) => {
              const hidden = Boolean(c.shareHidden);
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onToggle(c.id, !hidden)}
                    aria-pressed={!hidden}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-[var(--bg-subtle)]"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md ring-1 ring-black/5" style={{ background: c.kind === "picture" ? "var(--bg-subtle)" : (PAPER[c.color] ?? PAPER.ochre).bg }}>
                      {c.kind === "picture" && c.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={c.imageUrl} alt="" className={`size-full object-cover ${hidden ? "opacity-30 grayscale" : ""}`} />
                      ) : (
                        <span className="text-[10px] font-semibold" style={{ color: (PAPER[c.color] ?? PAPER.ochre).ink }}>
                          {KIND_LABEL[c.kind][0]}
                        </span>
                      )}
                    </span>
                    <span className={`min-w-0 flex-1 ${hidden ? "text-[var(--text-secondary)] line-through" : ""}`}>
                      <span className="block truncate font-medium">{c.title || KIND_LABEL[c.kind]}</span>
                      <span className="text-[11px] text-[var(--text-secondary)] no-underline">{KIND_LABEL[c.kind]}</span>
                    </span>
                    {hidden ? (
                      <EyeOff className="size-4 shrink-0 text-[var(--text-secondary)]" aria-label="Hidden" />
                    ) : (
                      <Eye className="size-4 shrink-0" aria-label="Shown" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={() => onAll(false)} className={pill(false)}>
              Show all
            </button>
            <button type="button" onClick={() => onAll(true)} className={pill(false)}>
              Hide all
            </button>
            <span className="mx-1 h-4 w-px bg-[var(--border-hairline)]" />
            <span className="text-[11px] text-[var(--text-secondary)]">Hidden cards:</span>
            <button type="button" onClick={() => onBlankHidden(true)} className={pill(blankHidden)} aria-pressed={blankHidden}>
              Blank tile
            </button>
            <button type="button" onClick={() => onBlankHidden(false)} className={pill(!blankHidden)} aria-pressed={!blankHidden}>
              Leave out
            </button>
          </div>
        </>
      )}
    </fieldset>
  );
}
