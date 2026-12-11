"use client";

export type AnalyticsEventName =
  | "landing_cta_click"
  | "onboarding_step_viewed"
  | "onboarding_completed"
  | "onboarding_skipped"
  | "first_anchor_completed"
  | "capture_created"
  | "energy_mode_changed"
  | "pmos_checkin_saved"
  | "undo_used"
  | "tab_viewed"
  | "signup_nudge_shown"
  | "signup_nudge_clicked"
  | "signup_nudge_dismissed";

export function trackEvent(
  event: AnalyticsEventName,
  properties: Record<string, string | number | boolean> = {}
) {
  if (typeof window === "undefined") return;

  // Forward to PostHog if loaded globally
  const win = window as unknown as {
    posthog?: { capture: (name: string, props?: Record<string, unknown>) => void };
  };
  try {
    win.posthog?.capture(event, properties);
  } catch {
    // ignore
  }

  const payload = JSON.stringify({
    event,
    properties,
    path: window.location.pathname,
    ts: new Date().toISOString(),
  });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/analytics", blob);
    } else {
      void fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      });
    }
  } catch {
    // Never block UX on telemetry
  }
}
