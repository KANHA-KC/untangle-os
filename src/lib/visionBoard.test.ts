import { test } from "node:test";
import assert from "node:assert/strict";
import { boxOf, buildVisionShare } from "./visionBoard.ts";
import type { UntangleState, VisionCard } from "../types/untangle.ts";

const NOW = new Date(2026, 11, 20, 12, 0, 0);
const day = 86_400_000;
const ago = (days: number) => new Date(NOW.getTime() - days * day).toISOString();

function card(p: Partial<VisionCard> & Pick<VisionCard, "id" | "kind">): VisionCard {
  return { year: 2027, area: "growth", title: "", color: "ochre", createdAt: ago(1), ...p };
}

function state(cards: VisionCard[]): UntangleState {
  return { visionCards: cards, visionWords: { "2027": "Steady" } } as unknown as UntangleState;
}

const CARDS = [
  card({ id: "g1", kind: "goal", title: "Run a 10k", achieved: true, createdAt: ago(60) }),
  card({ id: "g2", kind: "goal", title: "Secret goal", shareHidden: true, createdAt: ago(20) }),
  card({ id: "p1", kind: "picture", imageUrl: "data:image/png;base64,AAA", createdAt: ago(10) }),
  card({ id: "p2", kind: "picture", imageUrl: "data:image/png;base64,BBB", shareHidden: true, createdAt: ago(3) }),
  card({ id: "n1", kind: "note", title: "Cook more", year: 2026 }),
];

test("vision share: headline counts goals for the chosen year only", () => {
  const d = buildVisionShare(state(CARDS), NOW, { includeWords: false, year: 2027 });
  assert.equal(d.headline, "1/2");
  assert.equal(d.headlineLabel, "goals reached");
  assert.equal(d.kicker, "Vision board · 2027");
  assert.equal(d.stats[0].value, "4");
  assert.equal(d.stats[1].value, "2");
});

test("vision share: words only with includeWords, never for hidden cards", () => {
  const off = buildVisionShare(state(CARDS), NOW, { includeWords: false, year: 2027 });
  assert.ok(off.items.every((i) => i.title === undefined));
  assert.equal(off.quote, undefined);

  const on = buildVisionShare(state(CARDS), NOW, { includeWords: true, year: 2027 });
  assert.equal(on.items.find((i) => i.id === "g1")?.title, "Run a 10k");
  assert.equal(on.items.find((i) => i.id === "g2")?.title, undefined);
  assert.equal(on.quote, "Steady");
});

test("vision share: hidden pictures carry no image, and can be left out", () => {
  const blank = buildVisionShare(state(CARDS), NOW, { includeWords: true, year: 2027 });
  const p2 = blank.items.find((i) => i.id === "p2");
  assert.equal(p2?.hidden, true);
  assert.equal(p2?.imageUrl, undefined);
  assert.equal(blank.items.find((i) => i.id === "p1")?.imageUrl, "data:image/png;base64,AAA");

  const out = buildVisionShare(state(CARDS), NOW, { includeWords: true, year: 2027, showHiddenAsBlank: false });
  assert.deepEqual(out.items.map((i) => i.id).sort(), ["g1", "p1"]);
});

test("vision share: growth is cumulative over the last 12 weeks", () => {
  const d = buildVisionShare(state(CARDS), NOW, { includeWords: false, year: 2027 });
  assert.equal(d.growth.length, 12);
  assert.equal(d.growth[11], 4);
  assert.ok(d.growth.every((v, i) => i === 0 || v >= d.growth[i - 1]));
  assert.equal(d.stats[2].value, "+3");
});

test("boxOf: placed cards keep their spot, older cards get a grid spot", () => {
  assert.deepEqual(boxOf(card({ id: "a", kind: "note", x: 10, y: 20, w: 100, h: 90 }), 0), { x: 10, y: 20, w: 100, h: 90 });
  assert.deepEqual(boxOf(card({ id: "b", kind: "goal" }), 4), { x: 340, y: 260, w: 280, h: 150 });
});
