import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseIcsEvents } from "./icsParser.ts";

describe("parseIcsEvents", () => {
  it("parses folded VEVENT summaries and filters by target month/year", () => {
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VEVENT",
      "DTSTART;TZID=America/New_York:20261209T140000",
      "SUMMARY:Studio Midterm",
      "  Critique\\, Room 4B",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "DTSTART;VALUE=DATE:20261130",
      "SUMMARY:November Event",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "DTSTART:20261222T090000Z",
      "SUMMARY:Dentist\\; Checkup",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const events = parseIcsEvents(ics, 2026, 12);
    assert.equal(events.length, 2);
    assert.deepEqual(events[0], { title: "Studio Midterm Critique, Room 4B", dayOfMonth: 9 });
    assert.deepEqual(events[1], { title: "Dentist; Checkup", dayOfMonth: 22 });
  });

  it("returns empty array for empty or non-matching calendar", () => {
    assert.deepEqual(parseIcsEvents("BEGIN:VCALENDAR\nEND:VCALENDAR", 2026, 12), []);
  });
});
