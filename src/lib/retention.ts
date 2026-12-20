/**
 * Retention context for analytics.
 *
 * Retention is a cohort measure: group people by the day they first opened the app, then
 * count who does the core action (finish a task) again on day N. To do that for guests,
 * every event carries a random device id and the device's first-seen date.
 *
 * Nothing here is personal data: the id is random and lives only in this browser.
 */

export const ANON_ID_KEY = "untangle_os_anon_id_v1";
export const FIRST_SEEN_KEY = "untangle_os_first_seen_v1";
export const ACTIVATED_KEY = "untangle_os_activated_v1";
export const LAST_ACTIVE_DAY_KEY = "untangle_os_last_active_day_v1";

export interface RetentionContext {
  anon_id: string;
  /** Local date (YYYY-MM-DD) this device first opened the app. */
  first_seen: string;
  /** Monday (YYYY-MM-DD) of the first-seen week: the weekly cohort. */
  cohort_week: string;
  /** Whole local days since first_seen (0 = the first day). */
  day_n: number;
}

/** Local calendar date as YYYY-MM-DD (not UTC, so late-evening use counts for the right day). */
export function localDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Whole calendar days from `fromKey` to `toKey` (DST-safe; never negative). */
export function daysBetween(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  const ms = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
    Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  return Math.max(0, Math.round(ms / 86_400_000));
}

/** Monday of the week that contains `key`, as YYYY-MM-DD. */
export function cohortWeekOf(key: string): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return localDateKey(d);
}

function isDateKey(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

function randomId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // fall through
  }
  return `anon-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;

function safeGet(storage: Storage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(storage: Storage, key: string, value: string) {
  try {
    storage.setItem(key, value);
  } catch {
    // private mode / quota: analytics must never break the app
  }
}

/** Reads (and on first use creates) this device's retention context. */
export function getRetentionContext(
  storage: Storage,
  now: Date = new Date()
): RetentionContext {
  let anonId = safeGet(storage, ANON_ID_KEY);
  if (!anonId) {
    anonId = randomId();
    safeSet(storage, ANON_ID_KEY, anonId);
  }
  const today = localDateKey(now);
  let firstSeen = safeGet(storage, FIRST_SEEN_KEY);
  if (!isDateKey(firstSeen) || firstSeen > today) {
    firstSeen = today;
    safeSet(storage, FIRST_SEEN_KEY, firstSeen);
  }
  return {
    anon_id: anonId,
    first_seen: firstSeen,
    cohort_week: cohortWeekOf(firstSeen),
    day_n: daysBetween(firstSeen, today),
  };
}

export type DerivedRetentionEvent = "activation_reached" | "active_day";

/**
 * Called when the core action happens (a task is finished). Returns the extra events to log:
 * - `activation_reached` once per device (first finished task: first value delivered)
 * - `active_day` once per local day (the event retention is measured on)
 */
export function noteCoreAction(
  storage: Storage,
  now: Date = new Date()
): DerivedRetentionEvent[] {
  const out: DerivedRetentionEvent[] = [];
  if (safeGet(storage, ACTIVATED_KEY) !== "1") {
    safeSet(storage, ACTIVATED_KEY, "1");
    out.push("activation_reached");
  }
  const today = localDateKey(now);
  if (safeGet(storage, LAST_ACTIVE_DAY_KEY) !== today) {
    safeSet(storage, LAST_ACTIVE_DAY_KEY, today);
    out.push("active_day");
  }
  return out;
}
