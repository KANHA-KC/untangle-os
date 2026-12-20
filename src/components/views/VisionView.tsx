"use client";

// Vision board: a free canvas for the year.
// Write anywhere (double-click), paste or drop pictures, add sticky notes, loose text, goals and
// quotes, then drag, resize and arrange them. Pan by dragging empty space or scrolling; zoom with
// Ctrl/⌘ + scroll, a trackpad pinch, or the toolbar.

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  ImagePlus,
  Maximize2,
  Minus,
  Plus,
  Quote,
  Share2,
  StickyNote,
  Target,
  Trash2,
  Type,
} from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { TrackColor, VisionArea, VisionCard } from "@/types/untangle";
import { DEFAULT_CARD_SIZE, PAPER, PAPER_ORDER, boxOf } from "@/lib/visionBoard";
import { openShareCard } from "@/components/ShareCardModal";

const AREAS: { id: VisionArea; label: string; color: TrackColor }[] = [
  { id: "health", label: "Health", color: "sage" },
  { id: "work", label: "Work", color: "slate" },
  { id: "money", label: "Money", color: "ochre" },
  { id: "people", label: "People", color: "rose" },
  { id: "growth", label: "Growth", color: "lavender" },
  { id: "home", label: "Home", color: "teal" },
  { id: "fun", label: "Fun", color: "terracotta" },
];
const AREA_BY_ID = Object.fromEntries(AREAS.map((a) => [a.id, a])) as Record<VisionArea, (typeof AREAS)[number]>;

const STARTERS: { title: string; area: VisionArea }[] = [
  { title: "Run a 10k without stopping", area: "health" },
  { title: "Save three months of rent", area: "money" },
  { title: "Read 12 books", area: "growth" },
  { title: "Take one trip somewhere new", area: "fun" },
];

type Kind = VisionCard["kind"];

const DEFAULT_SIZE = DEFAULT_CARD_SIZE;
const MIN_SIZE = { w: 120, h: 56 };
const MIN_SCALE = 0.25;
const MAX_SCALE = 2.5;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface View {
  x: number;
  y: number;
  scale: number;
}

/** In December, plan the coming year; otherwise this one. */
function defaultYear(now = new Date()) {
  return now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
}

/** Shrinks a picture so it can be saved and synced with the workspace. */
function compressImage(file: Blob, maxSide = 900, quality = 0.74): Promise<{ url: string; w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const src = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      URL.revokeObjectURL(src);
      if (!ctx) return reject(new Error("no canvas"));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve({ url: canvas.toDataURL("image/jpeg", quality), w: canvas.width, h: canvas.height });
    };
    img.onerror = () => {
      URL.revokeObjectURL(src);
      reject(new Error("bad image"));
    };
    img.src = src;
  });
}

/** Reads a remote picture's size (for a pasted image link). */
function measureImage(url: string): Promise<{ w: number; h: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

const IMAGE_LINK = /^https?:\/\/\S+\.(png|jpe?g|gif|webp|avif|svg)(\?\S*)?$/i;

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

export function VisionView() {
  const {
    state,
    setActiveTab,
    addVisionCard,
    updateVisionCard,
    deleteVisionCard,
    setVisionWord,
    visionCardToTrack,
  } = useUntangle();

  const boardRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [year, setYear] = useState(defaultYear);
  const [view, setView] = useState<View>({ x: 80, y: 80, scale: 1 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [live, setLive] = useState<({ id: string } & Box) | null>(null);
  const [panning, setPanning] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [notice, setNotice] = useState("");
  const [wordEdit, setWordEdit] = useState<{ year: number; text: string } | null>(null);
  const drag = useRef<
    | { mode: "pan"; sx: number; sy: number; view: View }
    | { mode: "move" | "resize"; id: string; sx: number; sy: number; box: Box; moved: boolean }
    | null
  >(null);
  const spaceDown = useRef(false);

  const savedWord = state.visionWords?.[String(year)] ?? "";
  const wordDraft = wordEdit?.year === year ? wordEdit.text : savedWord;

  const yearCards = useMemo(
    () =>
      (state.visionCards ?? [])
        .filter((c) => c.year === year)
        .map((c, i) => ({ card: c, box: boxOf(c, i) }))
        .sort((a, b) => (a.card.z ?? 0) - (b.card.z ?? 0)),
    [state.visionCards, year]
  );
  const goals = yearCards.filter(({ card }) => card.kind === "goal");
  const achieved = goals.filter(({ card }) => card.achieved).length;
  const topZ = yearCards.reduce((m, { card }) => Math.max(m, card.z ?? 0), 0);

  const flash = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(""), 2600);
  }, []);

  /* ---------- Coordinates ---------- */
  const toBoard = useCallback(
    (clientX: number, clientY: number) => {
      const r = boardRef.current?.getBoundingClientRect();
      if (!r) return { x: 0, y: 0 };
      return { x: (clientX - r.left - view.x) / view.scale, y: (clientY - r.top - view.y) / view.scale };
    },
    [view]
  );
  const viewCenter = useCallback(() => {
    const r = boardRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return toBoard(r.left + r.width / 2, r.top + r.height / 2);
  }, [toBoard]);

  /** Fit all cards in view (or reset to the origin when empty). */
  const fit = useCallback(() => {
    const r = boardRef.current?.getBoundingClientRect();
    if (!r) return;
    if (yearCards.length === 0) {
      setView({ x: 80, y: 80, scale: 1 });
      return;
    }
    const minX = Math.min(...yearCards.map((c) => c.box.x));
    const minY = Math.min(...yearCards.map((c) => c.box.y));
    const maxX = Math.max(...yearCards.map((c) => c.box.x + c.box.w));
    const maxY = Math.max(...yearCards.map((c) => c.box.y + c.box.h));
    const pad = 64;
    const scale = Math.min(1, Math.max(MIN_SCALE, Math.min((r.width - pad * 2) / (maxX - minX), (r.height - pad * 2) / (maxY - minY))));
    setView({
      scale,
      x: (r.width - (maxX - minX) * scale) / 2 - minX * scale,
      y: (r.height - (maxY - minY) * scale) / 2 - minY * scale,
    });
  }, [yearCards]);

  // Fit when the board opens and when the year changes
  const fittedYear = useRef<number | null>(null);
  useEffect(() => {
    if (fittedYear.current === year) return;
    fittedYear.current = year;
    const id = requestAnimationFrame(fit);
    return () => cancelAnimationFrame(id);
  }, [year, fit]);

  const zoomAt = useCallback((factor: number, cx?: number, cy?: number) => {
    setView((v) => {
      const r = boardRef.current?.getBoundingClientRect();
      const px = cx ?? (r ? r.left + r.width / 2 : 0);
      const py = cy ?? (r ? r.top + r.height / 2 : 0);
      const ox = px - (r?.left ?? 0);
      const oy = py - (r?.top ?? 0);
      const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.scale * factor));
      const k = scale / v.scale;
      return { scale, x: ox - (ox - v.x) * k, y: oy - (oy - v.y) * k };
    });
  }, []);

  // Wheel: scroll pans, Ctrl/⌘ + wheel (or trackpad pinch) zooms. Needs a non-passive listener.
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (isTyping(e.target) && !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.0025), e.clientX, e.clientY);
      else setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  /* ---------- Creating ---------- */
  const place = (kind: Kind, at: { x: number; y: number }, size = DEFAULT_SIZE[kind]) => ({
    x: Math.round(at.x - size.w / 2),
    y: Math.round(at.y - size.h / 2),
    w: Math.round(size.w),
    h: Math.round(size.h),
    z: topZ + 1,
  });

  const createItem = (
    kind: Kind,
    at = viewCenter(),
    extra: Partial<Omit<VisionCard, "id" | "createdAt">> = {},
    edit = true
  ) => {
    const area: VisionArea = extra.area ?? "growth";
    const color: TrackColor = extra.color ?? (kind === "note" ? "ochre" : AREA_BY_ID[area].color);
    const id = addVisionCard({
      kind,
      year,
      area,
      color,
      title: "",
      ...place(kind, at, extra.w && extra.h ? { w: extra.w, h: extra.h } : DEFAULT_SIZE[kind]),
      ...extra,
    });
    if (id) {
      setSelectedId(id);
      if (edit) setEditingId(id);
    }
    return id;
  };

  const pictureSize = (w: number, h: number) => {
    const width = Math.min(320, Math.max(180, w));
    return { w: width, h: Math.round(width * (h / w)) + 12 };
  };

  const addPictureFiles = async (files: File[], at = viewCenter()) => {
    const images = files.filter((f) => f.type.startsWith("image/"));
    if (images.length === 0) {
      if (files.length) flash("Only pictures can go on the board (JPG, PNG, WebP, GIF).");
      return;
    }
    let i = 0;
    for (const file of images) {
      try {
        const img = await compressImage(file);
        const size = pictureSize(img.w, img.h);
        createItem("picture", { x: at.x + i * 28, y: at.y + i * 28 }, { imageUrl: img.url, ...size }, false);
        i += 1;
      } catch {
        flash("We could not read one of the pictures. Try another one.");
      }
    }
  };

  const addFromText = async (text: string, at = viewCenter()) => {
    const value = text.trim();
    if (!value) return;
    if (IMAGE_LINK.test(value)) {
      const dims = await measureImage(value);
      const size = dims ? pictureSize(dims.w, dims.h) : DEFAULT_SIZE.picture;
      createItem("picture", at, { imageUrl: value, ...size }, false);
      return;
    }
    const lines = value.split("\n").length;
    createItem("note", at, { title: value.slice(0, 600), h: Math.min(360, 140 + lines * 22) }, false);
  };

  // Paste anywhere on the board: pictures become picture cards, text becomes a note
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (isTyping(e.target)) return;
      const items = Array.from(e.clipboardData?.items ?? []);
      const files = items.filter((it) => it.kind === "file").map((it) => it.getAsFile()).filter(Boolean) as File[];
      if (files.length) {
        e.preventDefault();
        void addPictureFiles(files);
        return;
      }
      const text = e.clipboardData?.getData("text/plain");
      if (text) {
        e.preventDefault();
        void addFromText(text);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });

  /* ---------- Keyboard ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" && !isTyping(e.target)) {
        spaceDown.current = e.type === "keydown";
        if (e.type === "keydown") e.preventDefault();
      }
      if (e.type !== "keydown" || isTyping(e.target)) return;
      const card = yearCards.find((c) => c.card.id === selectedId);
      if (e.key === "Escape") {
        setSelectedId(null);
        setEditingId(null);
      } else if (card && (e.key === "Delete" || e.key === "Backspace")) {
        e.preventDefault();
        deleteVisionCard(card.card.id);
        setSelectedId(null);
      } else if (card && e.key === "Enter" && card.card.kind !== "picture") {
        e.preventDefault();
        setEditingId(card.card.id);
      } else if (card && e.key.startsWith("Arrow")) {
        e.preventDefault();
        const step = e.shiftKey ? 40 : 10;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        updateVisionCard(card.card.id, { ...card.box, x: card.box.x + dx, y: card.box.y + dy });
      } else if ((e.metaKey || e.ctrlKey) && (e.key === "=" || e.key === "+")) {
        e.preventDefault();
        zoomAt(1.2);
      } else if ((e.metaKey || e.ctrlKey) && e.key === "-") {
        e.preventDefault();
        zoomAt(1 / 1.2);
      } else if (e.shiftKey && e.key === "!") {
        fit();
      } else if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === "n") {
        createItem("note");
      } else if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === "t") {
        createItem("text");
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  });

  /* ---------- Pointer: pan, move, resize ---------- */
  /** Ends typing in a card: blurring first lets the card save its text before it stops editing. */
  const stopEditing = () => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && boardRef.current?.contains(active) && isTyping(active)) active.blur();
    setEditingId(null);
  };

  const onBoardPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.button !== 1) return;
    const target = e.target as HTMLElement;
    const itemEl = target.closest<HTMLElement>("[data-board-item]");
    const handle = target.closest<HTMLElement>("[data-resize]");
    if (target.closest("[data-board-ui]")) return;

    if (itemEl && !spaceDown.current && e.button === 0) {
      const id = itemEl.dataset.boardItem!;
      const entry = yearCards.find((c) => c.card.id === id);
      if (!entry) return;
      if (editingId === id && !handle) return; // typing inside it
      if (isTyping(target) || target.closest("button")) {
        if (selectedId !== id) setSelectedId(id);
        return;
      }
      if (editingId && editingId !== id) stopEditing();
      setSelectedId(id);
      if ((entry.card.z ?? 0) < topZ) updateVisionCard(id, { z: topZ + 1 });
      drag.current = { mode: handle ? "resize" : "move", id, sx: e.clientX, sy: e.clientY, box: entry.box, moved: false };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }
    // Empty board (or space / middle button): pan
    setSelectedId(null);
    stopEditing();
    drag.current = { mode: "pan", sx: e.clientX, sy: e.clientY, view };
    setPanning(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onBoardPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (d.mode === "pan") {
      setView({ ...d.view, x: d.view.x + dx, y: d.view.y + dy });
      return;
    }
    if (!d.moved && Math.hypot(dx, dy) < 3) return;
    d.moved = true;
    const bx = dx / view.scale;
    const by = dy / view.scale;
    if (d.mode === "move") setLive({ id: d.id, ...d.box, x: Math.round(d.box.x + bx), y: Math.round(d.box.y + by) });
    else
      setLive({
        id: d.id,
        ...d.box,
        w: Math.round(Math.max(MIN_SIZE.w, d.box.w + bx)),
        h: Math.round(Math.max(MIN_SIZE.h, d.box.h + by)),
      });
  };

  const onBoardPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    setPanning(false);
    if (d && d.mode !== "pan" && d.moved && live && live.id === d.id) {
      updateVisionCard(d.id, { x: live.x, y: live.y, w: live.w, h: live.h });
    }
    setLive(null);
  };

  const onBoardDoubleClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest("[data-board-ui]")) return;
    const itemEl = target.closest<HTMLElement>("[data-board-item]");
    if (itemEl) {
      const id = itemEl.dataset.boardItem!;
      const entry = yearCards.find((c) => c.card.id === id);
      if (entry && entry.card.kind !== "picture") setEditingId(id);
      return;
    }
    createItem("note", toBoard(e.clientX, e.clientY));
  };

  /* ---------- Drop files ---------- */
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDropping(false);
    const at = toBoard(e.clientX, e.clientY);
    const files = Array.from(e.dataTransfer.files);
    if (files.length) void addPictureFiles(files, at);
    else {
      const text = e.dataTransfer.getData("text/uri-list") || e.dataTransfer.getData("text/plain");
      if (text) void addFromText(text, at);
    }
  };

  /* ---------- Editing ---------- */
  const finishEdit = (card: VisionCard, patch: Partial<VisionCard>) => {
    const next = { ...card, ...patch };
    const empty = !next.title.trim() && !next.imageUrl;
    if (empty && (card.kind === "note" || card.kind === "text" || card.kind === "goal" || card.kind === "quote")) {
      deleteVisionCard(card.id);
      setSelectedId(null);
    } else if (patch.title !== card.title || patch.note !== card.note) {
      updateVisionCard(card.id, patch);
    }
    setEditingId((cur) => (cur === card.id ? null : cur));
  };

  const saveWord = () => {
    if (wordDraft.trim() !== savedWord) setVisionWord(year, wordDraft);
    setWordEdit(null);
  };

  const trackExists = (card: VisionCard) =>
    Boolean(card.trackId && state.tracks.some((t) => t.id === card.trackId && t.status !== "deleted"));

  const selected = yearCards.find((c) => c.card.id === selectedId);
  const selectedBox = selected ? (live?.id === selected.card.id ? live : selected.box) : null;

  return (
    <div className="mx-auto flex h-dvh w-full max-w-[1600px] flex-col gap-2.5 px-3 pt-3 pb-[calc(env(safe-area-inset-bottom)+5.25rem)] sm:gap-4 sm:px-6 sm:pt-6 md:pb-6">
      {/* Header: compact 2-row on mobile, 1-row on desktop */}
      <header className="flex flex-wrap items-center gap-2 sm:gap-3">
        <h1 className="sr-only">Vision board {year}</h1>
        <div className="order-1 flex h-10 shrink-0 items-center gap-0.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] pr-1 pl-3 sm:h-11 sm:gap-1 sm:pl-4">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            <span className="hidden sm:inline">Vision board</span>
            <span className="sm:hidden">Board</span>
          </span>
          <span className="mx-1 h-4 w-px bg-[var(--border-hairline)] sm:mx-1.5 sm:h-5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setYear((y) => y - 1)}
            aria-label={`Show ${year - 1}`}
            className="btn-tactile flex size-7 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] sm:size-8"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="min-w-[2.75rem] text-center text-base font-semibold tracking-tight tabular-nums sm:min-w-[3.25rem] sm:text-lg" aria-live="polite">
            {year}
          </span>
          <button
            type="button"
            onClick={() => setYear((y) => y + 1)}
            aria-label={`Show ${year + 1}`}
            className="btn-tactile flex size-7 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] sm:size-8"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        <label className="order-3 flex h-10 w-full items-center gap-2.5 rounded-full bg-[var(--accent-lime)] px-4 text-[var(--on-accent)] focus-within:shadow-[inset_0_0_0_2px_var(--on-accent)] md:order-2 md:h-11 md:min-w-[240px] md:w-auto md:flex-1 md:max-w-3xl md:gap-3 md:px-5">
          <span className="shrink-0 text-xs font-semibold opacity-70">Word of the year</span>
          <input
            type="text"
            value={wordDraft}
            maxLength={48}
            onChange={(e) => setWordEdit({ year, text: e.target.value })}
            onBlur={saveWord}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            }}
            placeholder="Steady"
            aria-label="Word of the year"
            className="h-full min-w-0 flex-1 truncate bg-transparent font-serif text-base font-semibold italic placeholder:text-[var(--on-accent)]/40 focus:outline-none sm:text-lg"
          />
        </label>

        <div className="order-2 ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 md:order-3">
          {goals.length > 0 && (
            <div className="flex h-10 items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs sm:h-11 sm:gap-2 sm:px-4 sm:text-sm">
              <Target className="size-3.5 text-[var(--accent-sage)] sm:size-4" />
              <span className="font-semibold tabular-nums">
                {achieved}/{goals.length}
              </span>
              <span className="hidden text-[var(--text-secondary)] sm:inline">goals reached</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => openShareCard("vision", year)}
            className="btn-tactile inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-3.5 text-xs font-semibold text-[var(--bg-surface)] sm:h-11 sm:gap-2 sm:px-5 sm:text-sm"
          >
            <Share2 className="size-3.5 sm:size-4" />
            Share
          </button>
        </div>
      </header>

      {/* Board */}
      <div
        ref={boardRef}
        role="application"
        aria-label={`${year} vision board. Double-click to write, paste or drop pictures.`}
        tabIndex={-1}
        onPointerDown={onBoardPointerDown}
        onPointerMove={onBoardPointerMove}
        onPointerUp={onBoardPointerUp}
        onPointerCancel={onBoardPointerUp}
        onDoubleClick={onBoardDoubleClick}
        onDragOver={(e) => {
          e.preventDefault();
          setDropping(true);
        }}
        onDragLeave={(e) => {
          if (e.currentTarget === e.target) setDropping(false);
        }}
        onDrop={onDrop}
        className={`relative min-h-0 flex-1 touch-none overflow-hidden rounded-[24px] border bg-[var(--bg-surface)] select-none sm:rounded-[28px] ${
          dropping ? "border-[var(--text-primary)] border-dashed" : "border-[var(--border-hairline)]"
        } ${panning ? "cursor-grabbing" : "cursor-default"}`}
        style={{
          backgroundImage: "radial-gradient(color-mix(in srgb, var(--text-primary) 16%, transparent) 1.1px, transparent 1.2px)",
          backgroundSize: `${24 * view.scale}px ${24 * view.scale}px`,
          backgroundPosition: `${view.x}px ${view.y}px`,
        }}
      >
        {/* World */}
        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
        >
          {yearCards.map(({ card, box }) => (
            <BoardItem
              key={card.id}
              card={card}
              box={live?.id === card.id ? live : box}
              selected={selectedId === card.id}
              editing={editingId === card.id}
              lifting={live?.id === card.id}
              onFinish={(patch) => finishEdit(card, patch)}
              onToggle={() => updateVisionCard(card.id, { achieved: !card.achieved })}
              onSelect={() => setSelectedId(card.id)}
            />
          ))}
        </div>

        {/* Toolbar for the selected item */}
        {selected && selectedBox && !live && (
          <ItemToolbar
            card={selected.card}
            anchorX={view.x + (selectedBox.x + selectedBox.w / 2) * view.scale}
            cardTop={view.y + selectedBox.y * view.scale}
            cardBottom={view.y + (selectedBox.y + selectedBox.h) * view.scale}
            hasTrack={trackExists(selected.card)}
            onColor={(color) => updateVisionCard(selected.card.id, { color })}
            onShareHidden={(hidden) => updateVisionCard(selected.card.id, { shareHidden: hidden })}
            onEdit={() => setEditingId(selected.card.id)}
            onDelete={() => {
              deleteVisionCard(selected.card.id);
              setSelectedId(null);
            }}
            onMakeTrack={() => visionCardToTrack(selected.card.id)}
            onOpenTrack={() => setActiveTab("path")}
          />
        )}

        {/* Empty board */}
        {yearCards.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
            <div
              data-board-ui
              className="pointer-events-auto max-w-md rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/90 p-6 text-center shadow-[0_18px_48px_rgba(0,0,0,0.08)] backdrop-blur"
            >
              <p className="text-base font-semibold">Your {year} board is empty</p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Double-click anywhere to write. Paste or drop pictures right onto the board. Or start with a goal:
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {STARTERS.map((s, i) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => {
                      const c = viewCenter();
                      createItem("goal", { x: c.x + (i - 1.5) * 40, y: c.y + (i - 1.5) * 30 }, { title: s.title, area: s.area }, false);
                    }}
                    className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
                  >
                    {s.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Drop hint */}
        {dropping && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[var(--bg-surface)]/40">
            <p className="rounded-full bg-[var(--text-primary)] px-4 py-2 text-sm font-semibold text-[var(--bg-surface)]">
              Drop to add to your board
            </p>
          </div>
        )}

        {notice && (
          <p
            role="status"
            data-board-ui
            className="absolute top-4 left-1/2 -translate-x-1/2 rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-surface)]"
          >
            {notice}
          </p>
        )}

        {/* Main toolbar — left-aligned beside + Note on phones, centered on sm+ */}
        <div
          data-board-ui
          className="no-scrollbar absolute bottom-3 left-2.5 flex h-11 max-w-[calc(100%-7.25rem)] items-center gap-0.5 overflow-x-auto rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1 shadow-[0_14px_36px_rgba(0,0,0,0.14)] sm:bottom-4 sm:left-1/2 sm:h-auto sm:max-w-[calc(100%-2rem)] sm:-translate-x-1/2 sm:gap-1 sm:p-1.5"
        >
          <ToolButton label="Note (N)" onClick={() => createItem("note")}>
            <StickyNote className="size-4" />
            <span className="hidden sm:inline">Note</span>
          </ToolButton>
          <ToolButton label="Text (T)" onClick={() => createItem("text")}>
            <Type className="size-4" />
            <span className="hidden sm:inline">Text</span>
          </ToolButton>
          <ToolButton label="Picture (or paste / drop one)" onClick={() => fileRef.current?.click()}>
            <ImagePlus className="size-4" />
            <span className="hidden sm:inline">Picture</span>
          </ToolButton>
          <ToolButton label="Goal" onClick={() => createItem("goal")}>
            <Target className="size-4" />
            <span className="hidden sm:inline">Goal</span>
          </ToolButton>
          <ToolButton label="Quote" onClick={() => createItem("quote")}>
            <Quote className="size-4" />
            <span className="hidden sm:inline">Quote</span>
          </ToolButton>
          <span className="mx-0.5 h-5 w-px shrink-0 bg-[var(--border-hairline)] sm:mx-1 sm:h-6" />
          <ToolButton label="Zoom out (⌘ −)" onClick={() => zoomAt(1 / 1.2)}>
            <Minus className="size-4" />
          </ToolButton>
          <button
            type="button"
            onClick={() => setView((v) => ({ ...v, scale: 1 }))}
            title="Reset zoom to 100%"
            className="min-w-[2.75rem] shrink-0 whitespace-nowrap rounded-full px-2 py-1.5 text-center text-[11px] font-semibold tabular-nums text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] sm:w-12 sm:px-0 sm:text-xs"
          >
            {Math.round(view.scale * 100)}%
          </button>
          <ToolButton label="Zoom in (⌘ +)" onClick={() => zoomAt(1.2)}>
            <Plus className="size-4" />
          </ToolButton>
          <ToolButton label="Fit everything (Shift 1)" onClick={fit}>
            <Maximize2 className="size-4" />
          </ToolButton>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            void addPictureFiles(files);
          }}
        />

        {/* Hint */}
        <p
          data-board-ui
          className="pointer-events-none absolute top-4 right-5 hidden text-[11px] text-[var(--text-secondary)] lg:block"
        >
          Double-click to write · Paste or drop pictures · Drag empty space to move around
        </p>
      </div>
    </div>
  );
}

function ToolButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="btn-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full px-1.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] sm:px-3 sm:py-2"
    >
      {children}
    </button>
  );
}

/* ---------- One item on the board ---------- */
function BoardItem({
  card,
  box,
  selected,
  editing,
  lifting,
  onFinish,
  onToggle,
  onSelect,
}: {
  card: VisionCard;
  box: Box;
  selected: boolean;
  editing: boolean;
  lifting: boolean;
  onFinish: (patch: Partial<VisionCard>) => void;
  onToggle: () => void;
  onSelect: () => void;
}) {
  const [title, setTitle] = useState(card.title);
  const [note, setNote] = useState(card.note ?? "");
  const [imgBroken, setImgBroken] = useState(false);
  const [wasEditing, setWasEditing] = useState(editing);
  // Start each edit from the saved text
  if (editing !== wasEditing) {
    setWasEditing(editing);
    if (editing) {
      setTitle(card.title);
      setNote(card.note ?? "");
    }
  }
  const finish = () => onFinish({ title: title.trim(), note: note.trim() || undefined });
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) {
      e.preventDefault();
      (e.target as HTMLElement).blur();
    }
  };
  const area = AREA_BY_ID[card.area] ?? AREAS[0];
  const paper = PAPER[card.color] ?? PAPER.ochre;
  const paperStyle = {
    background: paper.bg,
    color: paper.ink,
    ["--text-primary" as string]: paper.ink,
    ["--text-secondary" as string]: `color-mix(in srgb, ${paper.ink} 72%, ${paper.bg})`,
  } as React.CSSProperties;

  const frame = `absolute flex flex-col ${lifting ? "shadow-[0_24px_48px_rgba(0,0,0,0.22)]" : ""} ${
    selected ? "outline-2 outline-offset-4 outline-[var(--text-primary)] outline" : ""
  }`;
  const field = "w-full resize-none bg-transparent focus:outline-none";

  let body: React.ReactNode;
  if (card.kind === "note") {
    body = (
      <div className="flex size-full flex-col rounded-md p-4 shadow-[0_2px_0_rgba(0,0,0,0.04),0_10px_24px_-12px_rgba(0,0,0,0.25)]" style={paperStyle}>
        {editing ? (
          <textarea
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={finish}
            onKeyDown={onKeyDown}
            placeholder="Write anything…"
            aria-label="Note text"
            className={`${field} flex-1 text-[15px] leading-snug placeholder:text-[var(--text-secondary)]`}
          />
        ) : (
          <p className="flex-1 overflow-hidden text-[15px] leading-snug break-words whitespace-pre-wrap">{card.title}</p>
        )}
      </div>
    );
  } else if (card.kind === "text") {
    body = editing ? (
      <textarea
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={finish}
        onKeyDown={onKeyDown}
        placeholder="Type here"
        aria-label="Board text"
        className={`${field} font-display size-full text-3xl leading-tight font-semibold tracking-tight placeholder:text-[var(--text-secondary)]`}
      />
    ) : (
      <p className="font-display size-full overflow-hidden text-3xl leading-tight font-semibold tracking-tight break-words whitespace-pre-wrap">
        {card.title}
      </p>
    );
  } else if (card.kind === "picture") {
    body = (
      <figure className="flex size-full flex-col overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 shadow-[0_10px_24px_-12px_rgba(0,0,0,0.3)]">
        {card.imageUrl && !imgBroken ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={card.imageUrl}
            alt={card.title || `${area.label} picture`}
            draggable={false}
            onError={() => setImgBroken(true)}
            className="min-h-0 w-full flex-1 rounded-lg object-cover"
          />
        ) : (
          <div className="flex min-h-0 flex-1 items-center justify-center rounded-lg bg-[var(--bg-subtle)]">
            <ImagePlus className="size-6 text-[var(--text-secondary)]" />
          </div>
        )}
        {card.title && <figcaption className="truncate px-1.5 pt-1.5 text-xs font-medium">{card.title}</figcaption>}
      </figure>
    );
  } else if (card.kind === "quote") {
    body = (
      <div className="flex size-full flex-col rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[0_10px_24px_-14px_rgba(0,0,0,0.25)]">
        <Quote className="size-5 shrink-0" style={{ color: `var(--accent-${card.color})` }} />
        {editing ? (
          <>
            <textarea
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={onKeyDown}
              onBlur={(e) => {
                if (!e.currentTarget.parentElement?.contains(e.relatedTarget as Node)) finish();
              }}
              placeholder="A line you want to remember"
              aria-label="Quote"
              className={`${field} mt-2 flex-1 font-serif text-xl leading-snug italic`}
            />
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={onKeyDown}
              onBlur={(e) => {
                if (!e.currentTarget.parentElement?.contains(e.relatedTarget as Node)) finish();
              }}
              placeholder="Who said it (optional)"
              aria-label="Who said it"
              className={`${field} text-xs text-[var(--text-secondary)]`}
            />
          </>
        ) : (
          <>
            <p className="mt-2 flex-1 overflow-hidden font-serif text-xl leading-snug break-words italic">{card.title}</p>
            {card.note && <p className="truncate text-xs text-[var(--text-secondary)]">— {card.note}</p>}
          </>
        )}
      </div>
    );
  } else {
    // goal
    body = (
      <div
        className={`flex size-full flex-col rounded-2xl p-4 shadow-[0_10px_24px_-14px_rgba(0,0,0,0.28)] ${card.achieved ? "opacity-85" : ""}`}
        style={paperStyle}
      >
        <div className="flex min-h-0 flex-1 items-start gap-3">
          <button
            type="button"
            onClick={onToggle}
            role="checkbox"
            aria-checked={Boolean(card.achieved)}
            aria-label={card.achieved ? `Mark ${card.title} as not reached` : `Mark ${card.title} as reached`}
            className={`btn-tactile mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${
              card.achieved ? "border-transparent bg-[#03694A] text-white" : "border-current/40 hover:border-current"
            }`}
          >
            {card.achieved && <Check className="size-3.5" strokeWidth={3} />}
          </button>
          {editing ? (
            <textarea
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={finish}
              onKeyDown={onKeyDown}
              placeholder="A goal, like Run a 10k"
              aria-label="Goal"
              className={`${field} flex-1 text-base leading-snug font-semibold placeholder:text-[var(--text-secondary)]`}
            />
          ) : (
            <p
              className={`flex-1 overflow-hidden text-base leading-snug font-semibold break-words ${
                card.achieved ? "line-through decoration-2" : ""
              }`}
            >
              {card.title}
            </p>
          )}
        </div>
        <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
          <Target className="size-3" />
          {card.achieved ? "Reached" : area.label}
        </span>
      </div>
    );
  }

  return (
    <div
      data-board-item={card.id}
      tabIndex={0}
      role="group"
      aria-label={`${card.kind}${card.title ? `: ${card.title}` : ""}`}
      onFocus={onSelect}
      className={`${frame} ${editing ? "cursor-text" : "cursor-grab active:cursor-grabbing"} focus-visible:outline-none`}
      style={{ left: box.x, top: box.y, width: box.w, height: box.h, zIndex: card.z ?? 0 }}
    >
      {body}
      {card.shareHidden && (
        <span
          title="Hidden on shared images"
          className="absolute -top-2.5 -left-2.5 flex size-6 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] shadow-sm"
        >
          <EyeOff className="size-3.5" />
        </span>
      )}
      {selected && (
        <span
          data-resize
          aria-hidden="true"
          className="absolute -right-2 -bottom-2 size-4 cursor-nwse-resize rounded-full border-2 border-[var(--bg-surface)] bg-[var(--text-primary)] shadow"
        />
      )}
    </div>
  );
}

/* ---------- Floating toolbar for the selected item ---------- */
function ItemToolbar({
  card,
  anchorX,
  cardTop,
  cardBottom,
  hasTrack,
  onColor,
  onShareHidden,
  onEdit,
  onDelete,
  onMakeTrack,
  onOpenTrack,
}: {
  card: VisionCard;
  anchorX: number;
  cardTop: number;
  cardBottom: number;
  hasTrack: boolean;
  onColor: (c: TrackColor) => void;
  onShareHidden: (hidden: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
  onMakeTrack: () => void;
  onOpenTrack: () => void;
}) {
  const colored = card.kind === "note" || card.kind === "goal" || card.kind === "quote";
  const barRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>({
    left: Math.max(12, anchorX - 160),
    top: cardTop - 52 >= 12 ? cardTop - 52 : cardBottom + 10,
  });

  useLayoutEffect(() => {
    const el = barRef.current;
    const parent = el?.offsetParent as HTMLElement | null;
    if (!el || !parent) return;
    const barW = el.offsetWidth;
    const barH = el.offsetHeight;
    const maxLeft = Math.max(12, parent.clientWidth - barW - 12);
    const left = Math.min(maxLeft, Math.max(12, anchorX - barW / 2));
    const aboveTop = cardTop - barH - 10;
    const top =
      aboveTop >= 12
        ? aboveTop
        : Math.min(Math.max(12, parent.clientHeight - barH - 12), cardBottom + 10);
    setPos({ left, top });
  }, [anchorX, cardTop, cardBottom, card.id, card.kind, hasTrack]);

  return (
    <div
      ref={barRef}
      data-board-ui
      className="animate-panel-in absolute z-[5] flex items-center gap-1 whitespace-nowrap rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 shadow-[0_10px_28px_rgba(0,0,0,0.16)]"
      style={{ left: pos.left, top: pos.top }}
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      {colored &&
        PAPER_ORDER.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onColor(c)}
            aria-label={`${PAPER[c].name} color`}
            aria-pressed={card.color === c}
            className={`size-6 rounded-full ring-1 ring-black/10 ${card.color === c ? "outline-2 outline-offset-1 outline-[var(--text-primary)] outline" : ""}`}
            style={{ background: card.kind === "quote" ? `var(--accent-${c})` : PAPER[c].bg }}
          />
        ))}
      {colored && <span className="mx-0.5 h-5 w-px bg-[var(--border-hairline)]" />}
      {card.kind === "goal" && card.title && (
        hasTrack ? (
          <button
            type="button"
            onClick={onOpenTrack}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-subtle)]"
          >
            <ArrowUpRight className="size-3.5" />
            Open in Path
          </button>
        ) : (
          <button
            type="button"
            onClick={onMakeTrack}
            className="rounded-full px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-subtle)]"
          >
            Make project
          </button>
        )
      )}
      <button
        type="button"
        onClick={() => onShareHidden(!card.shareHidden)}
        aria-pressed={Boolean(card.shareHidden)}
        title={card.shareHidden ? "Hidden on shared images. Click to show it." : "Hide this card on shared images"}
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-subtle)]"
      >
        {card.shareHidden ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
        {card.shareHidden ? "Private" : "Shared"}
      </button>
      {card.kind !== "picture" && (
        <button type="button" onClick={onEdit} className="rounded-full px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-subtle)]">
          Edit
        </button>
      )}
      <button
        type="button"
        onClick={onDelete}
        aria-label="Remove from board"
        title="Remove (Delete)"
        className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent-terracotta)]"
      >
        <Trash2 className="size-3.5" />
      </button>
    </div>
  );
}
