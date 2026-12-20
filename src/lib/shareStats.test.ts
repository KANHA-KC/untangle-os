import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDayShare, buildHabitsShare, buildWeekShare, weekRangeLabel } from "./shareStats.ts";
import type { UntangleState } from "../types/untangle.ts";

// Thursday Dec 17 2026 (weekday index 3)
const NOW = new Date(2026, 11, 17, 15, 0, 0);

function makeState(): UntangleState {
  return {
    settings: { name: "", theme: "light", energyMode: "mid", activePacks: [], unlockedCalendar: false, unlockedPacks: false, showTimestamps: false, hasCompletedOnboarding: true, selectedDayIndex: 3 },
    tracks: [],
    tasks: [
      { id: "a", title: "secret A", isAnchor: true, timeBlock: "morning", status: "done", dayIndex: 3 },
      { id: "b", title: "secret B", isAnchor: true, timeBlock: "morning", status: "todo", dayIndex: 3 },
      { id: "c", title: "secret C", isAnchor: false, timeBlock: "evening", status: "done", dayIndex: 3 },
      { id: "d", title: "mon", isAnchor: false, timeBlock: "evening", status: "done", dayIndex: 0 },
      { id: "e", title: "future", isAnchor: false, timeBlock: "evening", status: "done", dayIndex: 5 },
    ],
    dumpNotes: [],
    habits: [
      { id: "h1", title: "Walk", weeklyLog: [true, false, true, false, false, false, false], showInLowEnergy: true, totalDays: 30 },
    ],
    reminders: [],
    calendarEvents: [],
    weeklyResets: [],
    quickTrackers: { mood: "" },
    dailyClosure: { date: "2026-12-17", winNote: "Shipped the thing" },
    packData: { weeklyBudget: 0, expenses: [], studyAssignments: [], mealsByDay: {}, cycleRoutines: [] },
  };
}

test("week range label spans Monday to Sunday", () => {
  assert.equal(weekRangeLabel(NOW), "Dec 14 – 20");
  assert.equal(weekRangeLabel(new Date(2026, 11, 2)), "Nov 30 – Dec 6");
});

test("day card counts priorities and keeps words private by default", () => {
  const d = buildDayShare(makeState(), NOW);
  assert.equal(d.headline, "1/2");
  assert.equal(d.headlineLabel, "priorities done");
  assert.equal(d.knots.length, 3);
  assert.deepEqual(d.knots[0], { done: true, priority: true });
  assert.equal(d.quote, undefined);
  assert.equal(JSON.stringify(d).includes("secret"), false);
  assert.equal(buildDayShare(makeState(), NOW, { includeWords: true }).quote, "Shipped the thing");
});

test("week card ignores future days", () => {
  const w = buildWeekShare(makeState(), NOW);
  assert.deepEqual(w.perDay, [1, 0, 0, 2, 0, 0, 0]);
  assert.deepEqual(w.active.slice(0, 4), [true, false, true, true]);
  assert.equal(w.headline, "3/7");
  assert.equal(w.stats[0].value, "3");
});

test("habit names only appear when asked", () => {
  assert.equal(buildHabitsShare(makeState(), NOW).rows[0].name, "Habit 1");
  assert.equal(buildHabitsShare(makeState(), NOW, { includeWords: true }).rows[0].name, "Walk");
  assert.equal(buildHabitsShare(makeState(), NOW).headline, "2");
});
