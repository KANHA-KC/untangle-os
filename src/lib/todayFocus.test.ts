import { test } from "node:test";
import assert from "node:assert/strict";
import {
  dailyTargetFor,
  effectivePriorityLimit,
  energyZoneOf,
  focusCopy,
} from "./todayFocus.ts";

test("energy zones follow the slider thresholds", () => {
  assert.equal(energyZoneOf(0), "low");
  assert.equal(energyZoneOf(33), "low");
  assert.equal(energyZoneOf(34), "mid");
  assert.equal(energyZoneOf(66), "mid");
  assert.equal(energyZoneOf(67), "high");
});

test("low energy shrinks the day to 1 priority; otherwise the setup choice wins", () => {
  assert.equal(effectivePriorityLimit(3, "low"), 1);
  assert.equal(effectivePriorityLimit(2, "mid"), 2);
  assert.equal(effectivePriorityLimit(1, "high"), 1);
  assert.equal(effectivePriorityLimit(undefined, "mid"), 3);
});

test("daily target never exceeds the priorities that exist, and is at least 1", () => {
  assert.equal(dailyTargetFor(5, 2), 2);
  assert.equal(dailyTargetFor(1, 3), 1);
  assert.equal(dailyTargetFor(0, 3), 1);
});

test("focus copy separates the small routine from the full list", () => {
  assert.equal(
    focusCopy({ priorityCount: 3, doneCount: 2, target: 2, zone: "mid" }),
    "Goal done: 2 of 3 priorities. The rest can wait."
  );
  assert.equal(
    focusCopy({ priorityCount: 3, doneCount: 1, target: 1, zone: "low" }),
    "That is enough for a low-energy day. You can stop here."
  );
  assert.equal(
    focusCopy({ priorityCount: 3, doneCount: 0, target: 1, zone: "low" }),
    "Low energy today. Do only P1. That is enough."
  );
  assert.equal(
    focusCopy({ priorityCount: 3, doneCount: 1, target: 3, zone: "mid" }),
    "Good progress. 2 more for today."
  );
  assert.equal(
    focusCopy({ priorityCount: 0, doneCount: 0, target: 1, zone: "high" }),
    "Add the tasks that matter most today."
  );
});
