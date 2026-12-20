"use client";

import { getRetentionContext, noteCoreAction } from "@/lib/retention";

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
  | "signup_nudge_dismissed"
  | "core_action_completed"
  | "daily_closure_saved"
  | "grace_day_used"
  | "workspace_exported"
  // Retention (derived from core_action_completed; see supabase/schema.sql retention views)
  | "activation_reached"
  | "active_day"
  // Setup personalization and energy-aware Today
  | "priority_limit_set"
  | "low_energy_focus_shown"
  // Opt-in "End your day" reminder
  | "reminder_offer_shown"
  | "reminder_enabled"
  | "reminder_declined"
  | "reminder_disabled"
  | "reminder_permission_denied"
  | "reminder_sent"
  | "reminder_opened"
  // Year vision board
  | "vision_card_added"
  // Shareable progress cards
  | "share_card_opened"
  | "share_card_exported";

export function trackEvent(
  event: AnalyticsEventName,
  properties: Record<string, string | number | boolean> = {}
) {
  if (typeof window === "undefined") return;
  sendEvent(event, properties);
  // The core action drives activation and day-N retention
  if (event === "core_action_completed") {
    try {
      for (const derived of noteCoreAction(window.localStorage)) {
        sendEvent(derived, { type: String(properties.type ?? "task") });
      }
    } catch {
      // never block UX on telemetry
    }
  }
}

function sendEvent(
  event: AnalyticsEventName,
  baseProperties: Record<string, string | number | boolean>
) {
  // Every event carries the device's cohort so retention works for guests too
  let properties: Record<string, string | number | boolean> = baseProperties;
  try {
    properties = { ...getRetentionContext(window.localStorage), ...baseProperties };
  } catch {
    // keep the event without cohort data
  }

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
