"use client";

import React, { useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Link2,
  Pencil,
  Plus,
  Quote,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { TrackColor, VisionArea, VisionCard } from "@/types/untangle";

gsap.registerPlugin(useGSAP);

const AREAS: { id: VisionArea; label: string; color: TrackColor }[] = [
  { id: "health", label: "Health", color: "sage" },
  { id: "work", label: "Work", color: "slate" },
  { id: "money", label: "Money", color: "ochre" },
  { id: "people", label: "People", color: "rose" },
  { id: "growth", label: "Growth", color: "lavender" },
  { id: "home", label: "Home", color: "teal" },
  { id: "fun", label: "Fun", color: "terracotta" },
];
const AREA_BY_ID = Object.fromEntries(AREAS.map((a) => [a.id, a])) as Record<
  VisionArea,
  (typeof AREAS)[number]
>;

const COLORS: TrackColor[] = ["terracotta", "sage", "ochre", "slate", "lavender", "rose", "teal"];

const DOT: Record<TrackColor, string> = {
  terracotta: "bg-[var(--accent-terracotta)]",
  sage: "bg-[var(--accent-sage)]",
  ochre: "bg-[var(--accent-ochre)]",
  slate: "bg-[var(--accent-slate)]",
  lavender: "bg-[var(--accent-lavender)]",
  rose: "bg-[var(--accent-rose)]",
  teal: "bg-[var(--accent-teal)]",
};

const TEXT: Record<TrackColor, string> = {
  terracotta: "text-[var(--accent-terracotta)]",
  sage: "text-[var(--accent-sage)]",
  ochre: "text-[var(--accent-ochre)]",
  slate: "text-[var(--accent-slate)]",
  lavender: "text-[var(--accent-lavender)]",
  rose: "text-[var(--accent-rose)]",
  teal: "text-[var(--accent-teal)]",
};

const TINT: Record<TrackColor, string> = {
  terracotta: "bg-[var(--accent-terracotta)]/12 border-[var(--accent-terracotta)]/30",
  sage: "bg-[var(--accent-sage)]/12 border-[var(--accent-sage)]/30",
  ochre: "bg-[var(--accent-ochre)]/12 border-[var(--accent-ochre)]/30",
  slate: "bg-[var(--accent-slate)]/12 border-[var(--accent-slate)]/30",
  lavender: "bg-[var(--accent-lavender)]/12 border-[var(--accent-lavender)]/30",
  rose: "bg-[var(--accent-rose)]/12 border-[var(--accent-rose)]/30",
  teal: "bg-[var(--accent-teal)]/12 border-[var(--accent-teal)]/30",
};

const STARTERS: { title: string; area: VisionArea }[] = [
  { title: "Run a 10k without stopping", area: "health" },
  { title: "Save three months of rent", area: "money" },
  { title: "Read 12 books", area: "growth" },
  { title: "Take one trip somewhere new", area: "fun" },
  { title: "Call family every Sunday", area: "people" },
];

type Kind = VisionCard["kind"];

interface Draft {
  kind: Kind;
  title: string;
  note: string;
  area: VisionArea;
  color: TrackColor;
  imageUrl: string;
}

const emptyDraft = (kind: Kind = "goal", area: VisionArea = "growth"): Draft => ({
  kind,
  title: "",
  note: "",
  area,
  color: AREA_BY_ID[area].color,
  imageUrl: "",
});

/** In December, plan the coming year; otherwise this one. */
function defaultYear(now = new Date()) {
  return now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
}

/** Shrinks an uploaded picture so it can be saved and synced with the workspace. */
function compressImage(file: File, maxSide = 720, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error("no canvas"));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("bad image"));
    };
    img.src = url;
  });
}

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

  const containerRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [year, setYear] = useState(defaultYear);
  const [areaFilter, setAreaFilter] = useState<VisionArea | "all">("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft());
  const [imageError, setImageError] = useState("");
  /** Text being typed for the word of the year; null shows the saved word. */
  const [wordEdit, setWordEdit] = useState<{ year: number; text: string } | null>(null);

  const savedWord = state.visionWords?.[String(year)] ?? "";
  const wordDraft = wordEdit?.year === year ? wordEdit.text : savedWord;

  const yearCards = useMemo(
    () => (state.visionCards ?? []).filter((c) => c.year === year),
    [state.visionCards, year]
  );
  const shownCards =
    areaFilter === "all" ? yearCards : yearCards.filter((c) => c.area === areaFilter);
  const usedAreas = AREAS.filter((a) => yearCards.some((c) => c.area === a.id));
  const goals = yearCards.filter((c) => c.kind === "goal");
  const achieved = goals.filter((c) => c.achieved).length;
  const pct = goals.length ? Math.round((achieved / goals.length) * 100) : 0;

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from(".vision-card", {
        y: 16,
        opacity: 0,
        duration: 0.45,
        stagger: 0.04,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
    },
    { scope: containerRef, dependencies: [year] }
  );

  const openNew = (kind: Kind = "goal", preset?: Partial<Draft>) => {
    const area = preset?.area ?? (areaFilter === "all" ? "growth" : areaFilter);
    setDraft({ ...emptyDraft(kind, area), ...preset });
    setEditingId(null);
    setImageError("");
    setFormOpen(true);
  };

  const openEdit = (card: VisionCard) => {
    setDraft({
      kind: card.kind,
      title: card.title,
      note: card.note ?? "",
      area: card.area,
      color: card.color,
      imageUrl: card.imageUrl ?? "",
    });
    setEditingId(card.id);
    setImageError("");
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
  };

  const canSave =
    draft.kind === "picture" ? Boolean(draft.imageUrl.trim()) : Boolean(draft.title.trim());

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    const fields = {
      kind: draft.kind,
      title: draft.title.trim(),
      note: draft.note.trim() || undefined,
      area: draft.area,
      color: draft.color,
      imageUrl: draft.kind === "picture" ? draft.imageUrl.trim() : undefined,
    };
    if (editingId) updateVisionCard(editingId, fields);
    else addVisionCard({ ...fields, year });
    closeForm();
  };

  const onPickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setImageError("Choose a picture file (JPG, PNG, WebP).");
      return;
    }
    try {
      const dataUrl = await compressImage(file);
      setImageError("");
      setDraft((d) => ({ ...d, imageUrl: dataUrl }));
    } catch {
      setImageError("We could not read this picture. Try another one.");
    }
  };

  const saveWord = () => {
    if (wordDraft.trim() !== savedWord) setVisionWord(year, wordDraft);
    setWordEdit(null);
  };

  const trackExists = (card: VisionCard) =>
    Boolean(card.trackId && state.tracks.some((t) => t.id === card.trackId && t.status !== "deleted"));

  return (
    <div ref={containerRef} className="mx-auto w-full max-w-6xl space-y-6 px-4 pt-6 pb-40 sm:px-6 md:pb-12">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-[var(--text-secondary)] uppercase">
            Vision board
          </p>
          <div className="mt-1 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setYear((y) => y - 1)}
              aria-label={`Show ${year - 1}`}
              className="btn-tactile rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <ChevronLeft className="size-5" />
            </button>
            <h1 className="text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">{year}</h1>
            <button
              type="button"
              onClick={() => setYear((y) => y + 1)}
              aria-label={`Show ${year + 1}`}
              className="btn-tactile rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            What you want this year to feel like, in goals, pictures and words.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openNew("picture")}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium hover:bg-[var(--bg-subtle)]"
          >
            <ImagePlus className="size-3.5" />
            <span>Picture</span>
          </button>
          <button
            type="button"
            onClick={() => openNew("quote")}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium hover:bg-[var(--bg-subtle)]"
          >
            <Quote className="size-3.5" />
            <span>Quote</span>
          </button>
          <button
            type="button"
            onClick={() => openNew("goal")}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-canvas)]"
          >
            <Plus className="size-3.5" />
            <span>Add goal</span>
          </button>
        </div>
      </header>

      {/* Word of the year + progress */}
      <section className="grid gap-4 md:grid-cols-3">
        <label className="flex flex-col justify-between gap-3 rounded-3xl border border-[var(--border-hairline)] bg-[var(--accent-lime)] p-5 text-[var(--on-accent)] md:col-span-2">
          <span className="text-xs font-medium opacity-70">Word of the year</span>
          <input
            type="text"
            value={wordDraft}
            maxLength={28}
            onChange={(e) => setWordEdit({ year, text: e.target.value })}
            onBlur={saveWord}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            }}
            placeholder="One word, like Steady"
            className="w-full bg-transparent font-serif !text-4xl font-semibold tracking-tight italic sm:!text-5xl placeholder:text-[var(--on-accent)]/25 focus:outline-none"
          />
        </label>
        <div className="flex flex-col justify-between gap-3 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <span className="text-xs font-medium text-[var(--text-secondary)]">Goals reached</span>
          <div>
            <p className="text-4xl font-semibold tabular-nums">
              {achieved}
              <span className="text-lg text-[var(--text-secondary)]"> / {goals.length}</span>
            </p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--accent-sage)] transition-[width] duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Area filter */}
      {usedAreas.length > 1 && (
        <div role="tablist" aria-label="Filter by life area" className="flex flex-wrap gap-1.5">
          {[{ id: "all" as const, label: "All" }, ...usedAreas].map((a) => {
            const selected = areaFilter === a.id;
            return (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setAreaFilter(a.id)}
                className={`btn-tactile inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  selected
                    ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                    : "border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {a.id !== "all" && <span className={`size-2 rounded-full ${DOT[AREA_BY_ID[a.id].color]}`} />}
                <span>{a.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Add / edit form */}
      {formOpen && (
        <form
          onSubmit={save}
          className="animate-panel-in space-y-3 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div role="radiogroup" aria-label="Card type" className="flex gap-1 rounded-full bg-[var(--bg-subtle)] p-1">
              {(
                [
                  { id: "goal", label: "Goal", icon: Target },
                  { id: "picture", label: "Picture", icon: ImagePlus },
                  { id: "quote", label: "Quote", icon: Quote },
                ] as const
              ).map((k) => {
                const Icon = k.icon;
                const on = draft.kind === k.id;
                return (
                  <button
                    key={k.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setDraft((d) => ({ ...d, kind: k.id }))}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      on ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm" : "text-[var(--text-secondary)]"
                    }`}
                  >
                    <Icon className="size-3.5" />
                    {k.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Close"
              className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              <X className="size-4" />
            </button>
          </div>

          {draft.kind === "picture" && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="flex aspect-[4/3] w-full shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)] sm:w-48">
                {draft.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={draft.imageUrl} alt="" className="size-full object-cover" />
                ) : (
                  <ImagePlus className="size-6 text-[var(--text-secondary)]" />
                )}
              </div>
              <div className="flex-1 space-y-2">
                <input ref={fileRef} type="file" accept="image/*" onChange={onPickFile} className="hidden" />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
                >
                  <ImagePlus className="size-3.5" />
                  Upload a picture
                </button>
                <div className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 focus-within:border-[var(--text-primary)]">
                  <Link2 className="size-3.5 shrink-0 text-[var(--text-secondary)]" />
                  <input
                    type="url"
                    value={draft.imageUrl.startsWith("data:") ? "" : draft.imageUrl}
                    onChange={(e) => setDraft((d) => ({ ...d, imageUrl: e.target.value }))}
                    placeholder="…or paste an image link"
                    className="w-full bg-transparent py-2 text-sm focus:outline-none"
                  />
                </div>
                {imageError && <p className="text-xs text-[var(--accent-terracotta)]">{imageError}</p>}
              </div>
            </div>
          )}

          {draft.kind === "quote" ? (
            <textarea
              value={draft.title}
              onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
              placeholder="A line you want to remember this year"
              rows={2}
              autoFocus
              className="w-full resize-none rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 font-serif text-base italic focus:border-[var(--text-primary)] focus:outline-none"
            />
          ) : (
            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
              placeholder={draft.kind === "goal" ? "Goal (example: Run a 10k)" : "Caption (optional)"}
              autoFocus={draft.kind === "goal"}
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[var(--text-primary)] focus:outline-none"
            />
          )}
          <input
            type="text"
            value={draft.note}
            onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
            placeholder={draft.kind === "quote" ? "Who said it (optional)" : "Why it matters to you (optional)"}
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[var(--text-primary)] focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-wrap gap-1.5" aria-label="Life area">
                {AREAS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={draft.area === a.id}
                    onClick={() => setDraft((d) => ({ ...d, area: a.id, color: a.color }))}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                      draft.area === a.id
                        ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                        : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span className={`size-2 rounded-full ${DOT[a.color]}`} />
                    {a.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, color: c }))}
                    aria-label={`Color ${c}`}
                    aria-pressed={draft.color === c}
                    className={`size-4 rounded-full ${DOT[c]} ${
                      draft.color === c ? "ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-surface)]" : ""
                    }`}
                  />
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-full px-3.5 py-1.5 text-xs text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!canSave}
                className="btn-tactile rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)] disabled:opacity-45"
              >
                {editingId ? "Save" : "Add to board"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Board */}
      {yearCards.length === 0 && !formOpen ? (
        <section className="rounded-3xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="text-base font-semibold">Your {year} board is empty</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--text-secondary)]">
            Start with 3 to 5 things you want to be true by the end of the year. Tap one to start, or write your own.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {STARTERS.map((s) => (
              <button
                key={s.title}
                type="button"
                onClick={() => openNew("goal", { title: s.title, area: s.area, color: AREA_BY_ID[s.area].color })}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
              >
                <span className={`size-2 rounded-full ${DOT[AREA_BY_ID[s.area].color]}`} />
                {s.title}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section key={year} className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4">
          {shownCards.map((card) => (
            <VisionCardView
              key={card.id}
              card={card}
              hasTrack={trackExists(card)}
              onToggle={() => updateVisionCard(card.id, { achieved: !card.achieved })}
              onEdit={() => openEdit(card)}
              onDelete={() => deleteVisionCard(card.id)}
              onMakeTrack={() => visionCardToTrack(card.id)}
              onOpenTrack={() => setActiveTab("path")}
            />
          ))}
        </section>
      )}
    </div>
  );
}

function VisionCardView({
  card,
  hasTrack,
  onToggle,
  onEdit,
  onDelete,
  onMakeTrack,
  onOpenTrack,
}: {
  card: VisionCard;
  hasTrack: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onMakeTrack: () => void;
  onOpenTrack: () => void;
}) {
  const area = AREA_BY_ID[card.area] ?? AREAS[0];
  const [imgBroken, setImgBroken] = useState(false);

  const actions = (
    <div className="flex items-center gap-0.5 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
      {card.kind === "goal" && card.title && (
        hasTrack ? (
          <button
            type="button"
            onClick={onOpenTrack}
            title="Open in Path"
            aria-label={`Open ${card.title} in Path`}
            className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <ArrowUpRight className="size-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onMakeTrack}
            title="Turn into a Path project"
            className="rounded-full px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            Make project
          </button>
        )
      )}
      <button
        type="button"
        onClick={onEdit}
        aria-label="Edit card"
        className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
      >
        <Pencil className="size-3.5" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label="Remove card"
        className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent-terracotta)]"
      >
        <Trash2 className="size-3.5" />
      </button>
    </div>
  );

  const areaTag = (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
      <span className={`size-2 rounded-full ${DOT[card.color]}`} />
      {area.label}
    </span>
  );

  if (card.kind === "picture") {
    return (
      <article className="vision-card group break-inside-avoid overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        {card.imageUrl && !imgBroken ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={card.imageUrl}
            alt={card.title || `${area.label} picture`}
            loading="lazy"
            onError={() => setImgBroken(true)}
            className="w-full object-cover"
          />
        ) : (
          <div className={`flex aspect-[4/3] items-center justify-center ${TINT[card.color]}`}>
            <ImagePlus className="size-6 text-[var(--text-secondary)]" />
          </div>
        )}
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="min-w-0">
            {card.title && <p className="text-sm font-medium break-words">{card.title}</p>}
            {card.note && <p className="mt-0.5 text-xs text-[var(--text-secondary)] break-words">{card.note}</p>}
            {!card.title && !card.note && areaTag}
          </div>
          {actions}
        </div>
      </article>
    );
  }

  if (card.kind === "quote") {
    return (
      <article className="vision-card group break-inside-avoid rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        <Quote className={`size-5 ${TEXT[card.color]}`} />
        <p className="mt-3 font-serif text-xl leading-snug italic break-words">{card.title}</p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="text-xs text-[var(--text-secondary)]">{card.note ? `— ${card.note}` : area.label}</span>
          {actions}
        </div>
      </article>
    );
  }

  return (
    <article
      className={`vision-card group break-inside-avoid rounded-3xl border p-5 transition-colors ${TINT[card.color]} ${
        card.achieved ? "opacity-80" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onToggle}
          role="checkbox"
          aria-checked={Boolean(card.achieved)}
          aria-label={card.achieved ? `Mark ${card.title} as not reached` : `Mark ${card.title} as reached`}
          className={`btn-tactile mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
            card.achieved
              ? "border-transparent bg-[var(--accent-sage)] text-[var(--on-sage)]"
              : "border-[var(--text-secondary)]/40 hover:border-[var(--text-primary)]"
          }`}
        >
          {card.achieved && <Check className="size-3.5" strokeWidth={3} />}
        </button>
        <div className="min-w-0 flex-1">
          <p className={`text-base leading-snug font-semibold break-words ${card.achieved ? "line-through decoration-2" : ""}`}>
            {card.title}
          </p>
          {card.note && <p className="mt-1 text-sm text-[var(--text-secondary)] break-words">{card.note}</p>}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        {card.achieved ? (
          <span className="text-xs font-medium text-[var(--accent-sage)]">Reached</span>
        ) : (
          areaTag
        )}
        {actions}
      </div>
    </article>
  );
}
