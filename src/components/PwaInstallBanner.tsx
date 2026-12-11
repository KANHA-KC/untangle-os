"use client";

import React, { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { LiquidGlass } from "@/components/LiquidGlass";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "untangle_pwa_banner_dismissed_v1";

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(true);
  const [isIosHint, setIsIosHint] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV === "production") {
        navigator.serviceWorker.register("/sw.js").catch(() => {
          // Service worker registration failed (e.g., unsupported context)
        });
      } else {
        // In development the worker's cache serves stale code, which fights hot reload
        // (endless reloads, old CSS). Remove any worker and cache left from earlier runs.
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .catch(() => undefined);
        if ("caches" in window) {
          caches
            .keys()
            .then((keys) =>
              Promise.all(keys.filter((k) => k.startsWith("untangle-os")).map((k) => caches.delete(k)))
            )
            .catch(() => undefined);
        }
      }
    }

    const wasDismissed = localStorage.getItem(DISMISS_KEY) === "1";
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      // @ts-expect-error Safari iOS standalone flag
      Boolean(window.navigator.standalone);

    if (wasDismissed || isStandalone) return;

    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua) && !/crios|fxios/.test(ua);
    if (isIos) {
      const timer = setTimeout(() => {
        setIsIosHint(true);
        setDismissed(false);
      }, 1500);
      return () => clearTimeout(timer);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setDismissed(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  if (dismissed || (!deferredPrompt && !isIosHint)) return null;

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setDismissed(true);
  };

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };

  return (
    <div className="fixed bottom-20 right-4 z-40 max-w-xs md:bottom-5">
      <LiquidGlass variant="panel" className="p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Add Untangle to your device
            </p>
            <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
              {isIosHint
                ? "In Safari, tap Share. Then tap “Add to Home Screen”. You can then use the app offline."
                : "Open Untangle with 1 tap. You can use the app offline."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close this message"
            className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="size-3.5" />
          </button>
        </div>

        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            className="btn-tactile mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[var(--text-primary)] px-3 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
          >
            <Download className="size-3.5" />
            <span>Install app</span>
          </button>
        )}
      </LiquidGlass>
    </div>
  );
}
