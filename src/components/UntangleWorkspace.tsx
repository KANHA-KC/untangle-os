"use client";

import React from "react";
import { UntangleProvider, useUntangle } from "@/context/UntangleContext";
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
  const { state, activeTab, isThreadLoading, threadLoaderMessage } = useUntangle();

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
