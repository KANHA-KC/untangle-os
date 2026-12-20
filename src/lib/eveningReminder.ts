/**
 * Opt-in "End your day" reminder: pure scheduling rules (no browser APIs here, so they are testable).
 *
 * The reminder is calm by design: one per day at most, only if the day is not closed yet, only in
 * a window after the chosen time, and never unless the person turned it on.
 */

export interface EveningReminderSettings {
  enabled: boolean;
  /** Local time "HH:MM" (24 h). */
  time: string;
  /** The person saw the offer (accepted or declined), so the offer card does not come back. */
  offered?: boolean;
}

export const DEFAULT_REMINDER_TIME = "21:00";
/** After this many minutes past the chosen time the reminder is skipped for the day. */
export const REMINDER_WINDOW_MINUTES = 180;
export const REMINDER_LAST_SENT_KEY = "untangle_os_reminder_last_sent_v1";
/** Query value that opens Today on the "End your day" card. */
export const END_DAY_FOCUS = "end-day";

export function isValidTime(v: unknown): v is string {
  return typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}

export function minutesOfDay(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** "21:00" → "9:00 pm" */
export function formatReminderTime(time: string): string {
  if (!isValidTime(time)) return time;
  const [h, m] = time.split(":").map(Number);
  const suffix = h < 12 ? "am" : "pm";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export interface ReminderCheck {
  settings: EveningReminderSettings | undefined;
  permission: NotificationPermission | "unsupported";
  /** Local date key of today (YYYY-MM-DD). */
  todayKey: string;
  /** Minutes since local midnight now. */
  nowMinutes: number;
  /** The day is already closed ("End your day" saved today). */
  dayClosed: boolean;
  /** Local date key of the last reminder sent on this device, if any. */
  lastSentKey: string | null;
}

/** True when the reminder should be sent right now. */
export function shouldSendReminder(c: ReminderCheck): boolean {
  if (!c.settings?.enabled) return false;
  if (c.permission !== "granted") return false;
  if (!isValidTime(c.settings.time)) return false;
  if (c.dayClosed) return false;
  if (c.lastSentKey === c.todayKey) return false;
  const start = minutesOfDay(c.settings.time);
  return c.nowMinutes >= start && c.nowMinutes < start + REMINDER_WINDOW_MINUTES;
}

/** The offer appears once, after the person has closed a day for the first time. */
export function shouldOfferReminder(
  settings: EveningReminderSettings | undefined,
  dayClosed: boolean,
  supported: boolean
): boolean {
  return supported && dayClosed && !settings?.enabled && !settings?.offered;
}

/** Window event: "open the End your day card now" (sent when the reminder is clicked). */
export const END_DAY_FOCUS_EVENT = "untangle:focus-end-day";
const END_DAY_FOCUS_FLAG = "untangle_os_focus_end_day";

/** True when Today should open on "End your day" (from ?focus=end-day or a reminder click). */
export function wantsEndDayFocus(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (new URLSearchParams(window.location.search).get("focus") === END_DAY_FOCUS) return true;
    return window.sessionStorage.getItem(END_DAY_FOCUS_FLAG) === "1";
  } catch {
    return false;
  }
}

/** Ask Today to open on "End your day" (works whether or not Today is on screen yet). */
export function requestEndDayFocus() {
  try {
    window.sessionStorage.setItem(END_DAY_FOCUS_FLAG, "1");
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(END_DAY_FOCUS_EVENT));
}

export function clearEndDayFocus() {
  try {
    window.sessionStorage.removeItem(END_DAY_FOCUS_FLAG);
  } catch {
    // ignore
  }
  if (new URLSearchParams(window.location.search).get("focus") === END_DAY_FOCUS) {
    window.history.replaceState({}, "", "/app");
  }
}
