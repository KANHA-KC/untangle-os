"use client";

import React from "react";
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
import { DumpView } from "@/components/views/DumpView";
import { CalendarView } from "@/components/views/CalendarView";
import { PacksView } from "@/components/views/PacksView";
import { GlobalModalsAndShortcuts } from "@/components/Modals";

function UntangleShell() {
  const {
    state,
    activeTab,
    isThreadLoading,
    threadLoaderMessage,
    undoToast,
    triggerUndo,
    dismissUndoToast,
  } = useUntangle();

  if (!state.settings.hasCompletedOnboarding) {
    return (
      <>
        <OnboardingFlow />
        {isThreadLoading && <ThreadLoader fullScreen message={threadLoaderMessage} />}
      </>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <TopNav />
      <main className="flex-1">
        {activeTab === "today" && <TodayView />}
        {activeTab === "rhythm" && <RhythmView />}
        {activeTab === "path" && <PathView />}
        {activeTab === "dump" && <DumpView />}
        {activeTab === "calendar" && <CalendarView />}
        {activeTab === "packs" && <PacksView />}
      </main>
      <MobileNav />
      <GlobalModalsAndShortcuts />
      {undoToast && (
        <div
          key={undoToast.id}
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 md:bottom-6"
        >
          <LiquidGlass
            variant="pill"
            className="animate-panel-in flex items-center gap-3 px-4 py-2 text-xs"
          >
            <span className="font-medium text-[var(--text-primary)]">
              {undoToast.message}
            </span>
            <button
              type="button"
              onClick={triggerUndo}
              className="btn-tactile inline-flex items-center gap-1 rounded-full bg-[var(--text-primary)] px-2.5 py-1 text-[11px] font-semibold text-[var(--bg-canvas)]"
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
