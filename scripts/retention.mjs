#!/usr/bin/env node
/**
 * Day-N retention from the local analytics file (.data/analytics.ndjson), used when Supabase
 * is not configured. With Supabase, query the retention_by_cohort_week view instead.
 *
 *   npm run retention            # weekly cohorts
 *   npm run retention -- --days  # daily cohorts
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const file = resolve(process.cwd(), ".data/analytics.ndjson");
if (!existsSync(file)) {
  console.log("No .data/analytics.ndjson yet. Use the app first, or query Supabase.");
  process.exit(0);
}

const byDay = process.argv.includes("--days");
const devices = new Map(); // anon_id -> { firstSeen, activated, activeDays:Set<number>, limit, reminder }

for (const line of readFileSync(file, "utf8").split("\n")) {
  if (!line.trim()) continue;
  let e;
  try {
    e = JSON.parse(line);
  } catch {
    continue;
  }
  const p = e.properties ?? {};
  if (!p.anon_id || !p.first_seen) continue; // events from before retention tracking
  const d = devices.get(p.anon_id) ?? {
    firstSeen: p.first_seen,
    activated: false,
    activeDays: new Set(),
    limit: null,
    reminder: false,
  };
  if (p.first_seen < d.firstSeen) d.firstSeen = p.first_seen;
  if (e.event === "activation_reached") d.activated = true;
  if (e.event === "active_day") d.activeDays.add(Number(p.day_n));
  if (e.event === "priority_limit_set" && p.source === "setup" && d.limit === null) d.limit = p.limit;
  if (e.event === "reminder_enabled") d.reminder = true;
  devices.set(p.anon_id, d);
}

const monday = (key) => {
  const [y, m, day] = key.split("-").map(Number);
  const dt = new Date(y, m - 1, day);
  dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
};
const pct = (n, total) => (total ? `${((100 * n) / total).toFixed(0)}%` : "–");

const cohorts = new Map();
for (const d of devices.values()) {
  const key = byDay ? d.firstSeen : monday(d.firstSeen);
  const c = cohorts.get(key) ?? [];
  c.push(d);
  cohorts.set(key, c);
}

const rows = [...cohorts.entries()]
  .sort(([a], [b]) => (a < b ? 1 : -1))
  .map(([key, list]) => {
    const n = list.length;
    const on = (day) => list.filter((d) => d.activeDays.has(day)).length;
    return {
      [byDay ? "cohort_day" : "cohort_week"]: key,
      devices: n,
      activated: `${list.filter((d) => d.activated).length} (${pct(list.filter((d) => d.activated).length, n)})`,
      D1: pct(on(1), n),
      D7: pct(on(7), n),
      D14: pct(on(14), n),
      D30: pct(on(30), n),
    };
  });

if (rows.length === 0) {
  console.log("No events with retention data yet (they start with this version of the app).");
} else {
  console.table(rows);
  const seg = new Map();
  for (const d of devices.values()) {
    const k = `limit ${d.limit ?? "skipped"} · reminder ${d.reminder ? "on" : "off"}`;
    const s = seg.get(k) ?? { devices: 0, d7: 0 };
    s.devices += 1;
    if (d.activeDays.has(7)) s.d7 += 1;
    seg.set(k, s);
  }
  console.table([...seg.entries()].map(([k, s]) => ({ segment: k, devices: s.devices, D7: pct(s.d7, s.devices) })));
}
