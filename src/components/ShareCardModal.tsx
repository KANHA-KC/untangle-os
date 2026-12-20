"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, Download, ImagePlus, Share2, X } from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { trackEvent } from "@/lib/analytics";
import { buildShareData, type ShareTemplate } from "@/lib/shareStats";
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
export function openShareCard(template: ShareTemplate = "week") {
  window.dispatchEvent(new CustomEvent<ShareTemplate>(SHARE_CARD_EVENT, { detail: template }));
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
}

const TEMPLATES: { id: ShareTemplate; label: string }[] = [
  { id: "day", label: "Today" },
  { id: "week", label: "This week" },
  { id: "habits", label: "Habits" },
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

export function ShareCardModal({ isOpen, onClose, initialTemplate = "week" }: ShareCardModalProps) {
  const { state } = useUntangle();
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

  // Draw the preview whenever anything changes
  useEffect(() => {
    if (!isOpen || !fontFamily || !canvasRef.current) return;
    const data = buildShareData(template, state, new Date(), { includeWords });
    renderShareCard(canvasRef.current, data, { size, style, fontFamily, photo });
  }, [isOpen, fontFamily, template, style, size, includeWords, photo, state]);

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
                Make an image for your story or feed. Task titles are never on it.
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
