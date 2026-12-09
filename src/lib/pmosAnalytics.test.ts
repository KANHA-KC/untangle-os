import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildDoctorSummaryText,
  buildPmosCsv,
  computePmosInsights,
} from "./pmosAnalytics.ts";
import type { PmosDailyLog } from "../types/untangle.ts";

describe("computePmosInsights", () => {
  it("handles empty symptom-first state calmly without predictions", () => {
    const insights = computePmosInsights([], [], "2026-12-09");
    assert.equal(insights.cycleDay, null);
    assert.equal(insights.phase, "untracked");
    assert.equal(insights.predictedWindow, null);
    assert.equal(insights.predictionsPaused, false);
  });

  it("computes adaptive variability window across irregular PMOS cycles", () => {
    const starts = ["2026-09-20", "2026-10-24", "2026-11-29"];
    const insights = computePmosInsights(starts, [], "2026-12-09");
    assert.equal(insights.cycleLengths.length, 2);
    assert.equal(insights.minCycleLength, 34);
    assert.equal(insights.maxCycleLength, 36);
    assert.equal(insights.avgCycleLength, 35);
    assert.ok(insights.predictedWindow !== null);
    assert.equal(insights.predictionsPaused, false);
  });

  it("pauses strict predictions when cycle exceeds 38 days", () => {
    const insights = computePmosInsights(["2026-10-01", "2026-10-30"], [], "2026-12-09");
    assert.equal(insights.cycleDay, 41);
    assert.equal(insights.predictionsPaused, true);
    assert.equal(insights.predictedWindow, null);
    assert.equal(insights.phase, "extended");
  });

  it("exports doctor summary and CSV accurately", () => {
    const logs: PmosDailyLog[] = [
      {
        date: "2026-12-08",
        flow: "light",
        energy: 2,
        cravings: "strong",
        moodTags: ["foggy"],
        symptoms: ["cramps", "fatigue"],
        careChecks: ["protein_breakfast"],
        note: "Slept late",
      },
    ];
    const insights = computePmosInsights(["2026-12-08"], logs, "2026-12-09");
    const summary = buildDoctorSummaryText(insights, logs, {
      title: "10m post-meal walk",
      startDate: "2026-12-08",
      targetWeeks: 10,
    });
    assert.ok(summary.includes("Logged daily check-ins: 1"));
    assert.ok(summary.includes("10m post-meal walk"));

    const csv = buildPmosCsv(logs);
    assert.ok(csv.startsWith("date,flow,energy,cravings,mood_tags,symptoms,care_checks,note"));
    assert.ok(csv.includes("2026-12-08,light,2,strong"));
  });
});
