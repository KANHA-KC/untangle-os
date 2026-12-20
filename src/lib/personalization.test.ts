import { test } from "node:test";
import assert from "node:assert/strict";
import { mascotLine, mascotMood, resolvePersonalization } from "./personalization.ts";

test("mood follows the day", () => {
  assert.equal(mascotMood({ hour: 9, done: 0, target: 3 }), "calm");
  assert.equal(mascotMood({ hour: 9, done: 1, target: 3 }), "happy");
  assert.equal(mascotMood({ hour: 23, done: 1, target: 3 }), "sleepy");
  assert.equal(mascotMood({ hour: 23, done: 3, target: 3 }), "proud");
  assert.equal(mascotMood({ hour: 14, done: 0, target: 0 }), "calm");
});

test("lines rotate with the seed and use the name", () => {
  const ctx = { hour: 9, done: 0, target: 2, name: "Sam" };
  assert.match(mascotLine(ctx, "Knot", 0), /Sam/);
  assert.notEqual(mascotLine(ctx, "Knot", 0), mascotLine(ctx, "Knot", 1));
  assert.equal(mascotLine(ctx, "Knot", 3), mascotLine(ctx, "Knot", 0));
  assert.equal(typeof mascotLine(ctx, "Knot", -1), "string");
});

test("resolver fills defaults and drops unknown values", () => {
  const r = resolvePersonalization(undefined);
  assert.equal(r.mascotId, "knot");
  assert.equal(r.mascotName, "Knot");
  assert.equal(r.backdropId, "plain");
  assert.equal(r.highlightId, "palette");
  assert.equal(r.mascotInCorner, true);

  const r2 = resolvePersonalization({
    mascotId: "hoot",
    mascotName: "  ",
    backdropId: "lava",
    backdropIntensity: 250,
    mascotInCorner: false,
  });
  assert.equal(r2.mascotName, "Hoot");
  assert.equal(r2.backdropId, "plain");
  assert.equal(r2.backdropIntensity, 100);
  assert.equal(r2.mascotInCorner, false);
  assert.equal(resolvePersonalization({ mascotId: "none" }).mascotName, "");
});
