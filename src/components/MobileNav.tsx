"use client";

import React from "react";
import { Calendar, Compass, FileText, Flame, Plus, SunMedium, Telescope } from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { NavTab } from "@/types/untangle";
import { LiquidGlass } from "@/components/LiquidGlass";

export function MobileNav() {
  const { activeTab, setActiveTab, setIsQuickDumpOpen } = useUntangle();

  const tabs: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: "today", label: "Today", icon: <SunMedium className="size-4" /> },
    { id: "rhythm", label: "Ritual", icon: <Flame className="size-4" /> },
    { id: "path", label: "Path", icon: <Compass className="size-4" /> },
    { id: "vision", label: "Vision", icon: <Telescope className="size-4" /> },
    { id: "dump", label: "Dump", icon: <FileText className="size-4" /> },
    { id: "calendar", label: "Cal", icon: <Calendar className="size-4" /> },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setIsQuickDumpOpen(true)}
        aria-label="Write a quick note"
        className="btn-tactile fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-30 flex h-11 items-center justify-center gap-1.5 rounded-full bg-[var(--accent-terracotta)] pr-4 pl-3 text-sm font-medium text-[var(--on-terracotta)] shadow-md md:hidden"
      >
        <Plus className="size-4" />
        <span>Note</span>
      </button>

      <div className="fixed inset-x-3 bottom-3 z-30 pb-[env(safe-area-inset-bottom)] md:hidden">
        <LiquidGlass variant="pill" className="bg-[var(--bg-surface)]/75">
          <nav aria-label="Mobile navigation" className="grid grid-cols-6 px-1 py-1">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-full py-2 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--accent-lime)] text-[var(--on-accent)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </LiquidGlass>
      </div>
    </>
  );
}
