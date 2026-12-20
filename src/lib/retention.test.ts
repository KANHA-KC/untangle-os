import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cohortWeekOf,
  daysBetween,
  getRetentionContext,
  localDateKey,
  noteCoreAction,
} from "./retention.ts";

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

test("day N counts local calendar days from first seen", () => {
  assert.equal(daysBetween("2026-12-01", "2026-12-01"), 0);
  assert.equal(daysBetween("2026-12-01", "2026-12-08"), 7);
  assert.equal(daysBetween("2026-03-28", "2026-03-30"), 2); // across a DST change
  assert.equal(daysBetween("2026-12-08", "2026-12-01"), 0);
});

test("cohort week is the Monday of the first-seen week", () => {
  assert.equal(cohortWeekOf("2026-12-19"), "2026-12-14"); // Saturday
  assert.equal(cohortWeekOf("2026-12-14"), "2026-12-14"); // Monday
  assert.equal(cohortWeekOf("2026-12-20"), "2026-12-14"); // Sunday
});

test("context is created once and day_n grows with time", () => {
  const s = memoryStorage();
  const d0 = getRetentionContext(s, new Date(2026, 11, 19, 23, 30));
  assert.equal(d0.first_seen, "2026-12-19");
  assert.equal(d0.day_n, 0);
  const d7 = getRetentionContext(s, new Date(2026, 11, 26, 9, 0));
  assert.equal(d7.anon_id, d0.anon_id);
  assert.equal(d7.first_seen, "2026-12-19");
  assert.equal(d7.day_n, 7);
  assert.equal(d7.cohort_week, "2026-12-14");
});

test("activation fires once ever; active_day once per day", () => {
  const s = memoryStorage();
  const day1 = new Date(2026, 11, 19, 10);
  assert.deepEqual(noteCoreAction(s, day1), ["activation_reached", "active_day"]);
  assert.deepEqual(noteCoreAction(s, day1), []);
  assert.deepEqual(noteCoreAction(s, new Date(2026, 11, 20, 8)), ["active_day"]);
});

test("local date key uses local time, not UTC", () => {
  assert.equal(localDateKey(new Date(2026, 0, 2, 23, 59)), "2026-01-02");
});
