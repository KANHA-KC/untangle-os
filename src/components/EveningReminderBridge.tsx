"use client";

import { useEffect, useRef } from "react";
import { useUntangle } from "@/context/UntangleContext";
import { trackEvent } from "@/lib/analytics";
import {
  END_DAY_FOCUS,
  REMINDER_LAST_SENT_KEY,
  requestEndDayFocus,
  shouldSendReminder,
} from "@/lib/eveningReminder";
import { getRetentionContext, localDateKey } from "@/lib/retention";

const CHECK_EVERY_MS = 30_000;
const END_DAY_URL = `/app?focus=${END_DAY_FOCUS}`;

/**
 * Sends the opt-in "End your day" reminder while Untangle is open (in a tab or as an installed
 * app). It never runs unless the person turned it on and the browser allowed notifications.
 * Background delivery with the app fully closed needs Web Push from a server; this does not do that.
 */
export function EveningReminderBridge() {
  const { state, setActiveTab } = useUntangle();
  const reminder = state.settings.eveningReminder;
  const closureDate = state.dailyClosure?.date;
  const latest = useRef({ reminder, closureDate });

  useEffect(() => {
    latest.current = { reminder, closureDate };
  }, [reminder, closureDate]);

  // Start the retention clock on the first open, not on the first tracked event
  useEffect(() => {
    try {
      getRetentionContext(window.localStorage);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!reminder?.enabled) return;
    if (typeof window === "undefined" || !("Notification" in window)) return;

    const check = async () => {
      const { reminder: current, closureDate: closed } = latest.current;
      const now = new Date();
      // The app saves "End your day" with a UTC date key (see saveDailyClosure)
      const closedToday = closed === now.toISOString().slice(0, 10);
      let lastSent: string | null = null;
      try {
        lastSent = localStorage.getItem(REMINDER_LAST_SENT_KEY);
      } catch {
        // ignore
      }
      const todayKey = localDateKey(now);
      const send = shouldSendReminder({
        settings: current,
        permission: Notification.permission,
        todayKey,
        nowMinutes: now.getHours() * 60 + now.getMinutes(),
        dayClosed: closedToday,
        lastSentKey: lastSent,
      });
      if (!send) return;
      try {
        localStorage.setItem(REMINDER_LAST_SENT_KEY, todayKey);
      } catch {
        // ignore
      }

      const title = "End your day";
      const options: NotificationOptions = {
        body: "Write 1 thing you did today. It takes 20 seconds.",
        tag: "untangle-end-your-day",
        icon: "/icon.svg",
        data: { url: END_DAY_URL },
      };
      try {
        const reg = await navigator.serviceWorker?.getRegistration?.();
        if (reg) {
          await reg.showNotification(title, options);
        } else {
          const n = new Notification(title, options);
          n.onclick = () => {
            window.focus();
            setActiveTab("today");
            requestEndDayFocus();
            n.close();
          };
        }
        trackEvent("reminder_sent", { time: current?.time ?? "" });
      } catch {
        // Notifications can fail (focus assist, OS settings); never break the app
      }
    };

    void check();
    const id = window.setInterval(() => void check(), CHECK_EVERY_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [reminder?.enabled, setActiveTab]);

  return null;
}
