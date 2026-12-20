import { test } from "node:test";
import assert from "node:assert/strict";
import {
  formatReminderTime,
  shouldOfferReminder,
  shouldSendReminder,
  type ReminderCheck,
} from "./eveningReminder.ts";

const base: ReminderCheck = {
  settings: { enabled: true, time: "21:00" },
  permission: "granted",
  todayKey: "2026-12-19",
  nowMinutes: 21 * 60 + 5,
  dayClosed: false,
  lastSentKey: null,
};

test("sends once, inside the window after the chosen time", () => {
  assert.equal(shouldSendReminder(base), true);
  assert.equal(shouldSendReminder({ ...base, nowMinutes: 20 * 60 + 59 }), false);
  assert.equal(shouldSendReminder({ ...base, nowMinutes: 24 * 60 - 1 }), true);
  assert.equal(shouldSendReminder({ ...base, lastSentKey: "2026-12-19" }), false);
  assert.equal(shouldSendReminder({ ...base, lastSentKey: "2026-12-18" }), true);
});

test("never sends without opt-in, permission, or when the day is already closed", () => {
  assert.equal(shouldSendReminder({ ...base, settings: undefined }), false);
  assert.equal(shouldSendReminder({ ...base, settings: { enabled: false, time: "21:00" } }), false);
  assert.equal(shouldSendReminder({ ...base, permission: "default" }), false);
  assert.equal(shouldSendReminder({ ...base, permission: "unsupported" }), false);
  assert.equal(shouldSendReminder({ ...base, dayClosed: true }), false);
  assert.equal(shouldSendReminder({ ...base, settings: { enabled: true, time: "9pm" } }), false);
});

test("window ends 3 hours after the chosen time", () => {
  const early = { ...base, settings: { enabled: true, time: "18:00" } };
  assert.equal(shouldSendReminder({ ...early, nowMinutes: 20 * 60 + 59 }), true);
  assert.equal(shouldSendReminder({ ...early, nowMinutes: 21 * 60 }), false);
});

test("offer appears once, after the first closed day", () => {
  assert.equal(shouldOfferReminder(undefined, true, true), true);
  assert.equal(shouldOfferReminder(undefined, false, true), false);
  assert.equal(shouldOfferReminder(undefined, true, false), false);
  assert.equal(shouldOfferReminder({ enabled: false, time: "21:00", offered: true }, true, true), false);
  assert.equal(shouldOfferReminder({ enabled: true, time: "21:00" }, true, true), false);
});

test("formats times for people", () => {
  assert.equal(formatReminderTime("21:00"), "9:00 pm");
  assert.equal(formatReminderTime("00:30"), "12:30 am");
  assert.equal(formatReminderTime("12:05"), "12:05 pm");
});
