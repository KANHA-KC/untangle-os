"use client";

import React, { useEffect } from "react";
import { RotateCcw, X } from "lucide-react";
import { UntangleProvider, useUntangle } from "@/context/UntangleContext";
import { LiquidGlass } from "@/components/LiquidGlass";
import { TopNav } from "@/components/TopNav";
import { MobileNav } from "@/components/MobileNav";
import { ThreadLoader } from "@/components/ThreadLoader";
import { OnboardingFlow } from "@/components/views/OnboardingFlow";
import { TodayView } from "@/components/views/TodayView";
import { RhythmView } from "@/components/views/RhythmView";
import { PathView } from "@/components/views/PathView";
import { VisionView } from "@/components/views/VisionView";
import { DumpView } from "@/components/views/DumpView";
import { CalendarView } from "@/components/views/CalendarView";
import { PacksView } from "@/components/views/PacksView";
import { BuddiesView } from "@/components/views/BuddiesView";
import { GlobalModalsAndShortcuts } from "@/components/Modals";
import { EveningReminderBridge } from "@/components/EveningReminderBridge";
import { WorkspaceBackdrop } from "@/components/Backdrop";
import { MascotCompanion } from "@/components/MascotCompanion";
import { CardColorBridge } from "@/components/CardColorBridge";
import { resolvePersonalization } from "@/lib/personalization";

/**
 * Shown until this device's saved workspace is read. The server cannot know whether the
 * visitor already finished setup, so it must not render setup or Today; this keeps the
 * shape of Today (no layout jump) and fades in only if loading takes over 200 ms.
 */
function WorkspaceSkeleton() {
  const block = "rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]";
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading your day"
      className="skeleton-delayed flex min-h-dvh flex-col bg-[var(--bg-canvas)]"
    >
      <div className="h-[calc(env(safe-area-inset-top)+4rem)] border-b border-[var(--border-hairline)]" />
      <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        <div className="grid gap-4 lg:grid-cols-12">
          <div className={`${block} min-h-72 p-6 sm:p-7 lg:col-span-8`}>
            <div className="h-8 w-56 rounded-full bg-[var(--bg-subtle)]" />
            <div className="mt-3 h-4 w-40 rounded-full bg-[var(--bg-subtle)]" />
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              <div className="h-20 rounded-2xl bg-[var(--bg-subtle)]" />
              <div className="h-20 rounded-2xl bg-[var(--bg-subtle)]" />
              <div className="h-20 rounded-2xl bg-[var(--bg-subtle)]" />
            </div>
          </div>
          <div className={`${block} hidden h-72 lg:col-span-4 lg:block`} />
        </div>
        {/* Shown by CSS only after 10 s, so it also works when the app's JavaScript failed to load */}
        <p className="skeleton-slow-note text-center text-sm text-[var(--text-secondary)]">
          Still loading. Check your internet connection, then{" "}
          <a href="/app" className="font-medium text-[var(--text-primary)] underline underline-offset-2">
            reload
          </a>
          .
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          <div className={`${block} h-48`} />
          <div className={`${block} h-48`} />
          <div className={`${block} h-48`} />
        </div>
      </div>
    </div>
  );
}

function UntangleShell() {
  const {
    state,
    localReady,
    activeTab,
    isThreadLoading,
    threadLoaderMessage,
    undoToast,
    triggerUndo,
    dismissUndoToast,
    reopenOnboarding,
  } = useUntangle();

  // Entry from "Start Free" / "Try without sign-up" opens the guest intro flow
  useEffect(() => {
    if (!localReady) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("guest") === "1") {
      if (state.settings.hasCompletedOnboarding) {
        reopenOnboarding();
      }
      window.history.replaceState({}, "", "/app");
    }
  }, [localReady, state.settings.hasCompletedOnboarding, reopenOnboarding]);

  // New tab = new page: start at the top so the page title is not hidden under the header
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  const personal = resolvePersonalization(state.settings.uiDesigner);

  if (!localReady) {
    return <WorkspaceSkeleton />;
  }

  if (!state.settings.hasCompletedOnboarding) {
    return (
      <>
        <OnboardingFlow />
        {isThreadLoading && <ThreadLoader fullScreen message={threadLoaderMessage} />}
      </>
    );
  }

  return (
    <div className="isolate flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <WorkspaceBackdrop
        id={personal.backdropId}
        intensity={personal.backdropIntensity}
      />
      <TopNav />
      <EveningReminderBridge />
      {/* Desktop leaves room for the fixed black rail (84px + 12px inset + gap) */}
      <main className="flex-1 md:pl-[108px]">
        {activeTab === "today" && <TodayView />}
        {activeTab === "rhythm" && <RhythmView />}
        {activeTab === "path" && <PathView />}
        {activeTab === "vision" && <VisionView />}
        {activeTab === "dump" && <DumpView />}
        {activeTab === "calendar" && <CalendarView />}
        {activeTab === "packs" && <PacksView />}
        {activeTab === "buddies" && <BuddiesView />}
      </main>
      <MobileNav />
      <MascotCompanion />
      <CardColorBridge />
      <GlobalModalsAndShortcuts />
      {undoToast && (
        <div
          key={undoToast.id}
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 z-50 -translate-x-1/2 md:right-6 md:bottom-6 md:left-auto md:translate-x-0 ${
            activeTab === "vision"
              ? "bottom-[calc(env(safe-area-inset-bottom)+11rem)]"
              : "bottom-[calc(env(safe-area-inset-bottom)+9rem)]"
          }`}
        >
          <LiquidGlass
            variant="pill"
            className="animate-panel-in flex items-center gap-3 whitespace-nowrap px-4 py-2 text-xs"
          >
            <span className="font-medium text-[var(--text-primary)]">
              {undoToast.message}
            </span>
            <button
              type="button"
              onClick={triggerUndo}
              className="btn-tactile inline-flex items-center gap-1 rounded-full bg-[var(--text-primary)] px-2.5 py-1 text-xs font-semibold text-[var(--bg-canvas)]"
            >
              <RotateCcw className="size-3" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={dismissUndoToast}
              aria-label="Dismiss notification"
              className="rounded-full p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="size-3.5" />
            </button>
          </LiquidGlass>
        </div>
      )}
      {isThreadLoading && <ThreadLoader fullScreen message={threadLoaderMessage} />}
    </div>
  );
}

export function UntangleWorkspace() {
  return (
    <UntangleProvider>
      <UntangleShell />
    </UntangleProvider>
  );
}
