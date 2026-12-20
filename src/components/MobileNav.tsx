"use client";

import React, { useState } from "react";
import {
  Calendar,
  Compass,
  FileText,
  Flame,
  LayoutGrid,
  Moon,
  Plus,
  Search,
  Sun,
  SunMedium,
  Telescope,
  Users,
} from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { NavTab } from "@/types/untangle";
import { LiquidGlass } from "@/components/LiquidGlass";
import { ProfileAvatarIllustration } from "@/components/Illustrations";
import { OPEN_PROFILE_MENU_EVENT } from "@/components/TopNav";

export function MobileNav() {
  const {
    state,
    user,
    activeTab,
    setActiveTab,
    setIsQuickDumpOpen,
    setIsCommandOpen,
    toggleTheme,
  } = useUntangle();
  const [moreOpen, setMoreOpen] = useState(false);

  const primaryTabs: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: "today", label: "Today", icon: <SunMedium className="size-4" /> },
    { id: "rhythm", label: "Ritual", icon: <Flame className="size-4" /> },
    { id: "path", label: "Path", icon: <Compass className="size-4" /> },
  ];

  const secondaryTabs: { id: NavTab; label: string; icon: React.ReactNode; visible: boolean }[] = [
    { id: "dump", label: "Dump", icon: <FileText className="size-4" />, visible: state.settings.unlockedDump !== false },
    { id: "vision", label: "Vision", icon: <Telescope className="size-4" />, visible: state.settings.unlockedVision !== false },
    { id: "calendar", label: "Calendar", icon: <Calendar className="size-4" />, visible: state.settings.unlockedCalendar },
    { id: "packs", label: "Packs", icon: <LayoutGrid className="size-4" />, visible: state.settings.unlockedPacks },
    { id: "buddies", label: "Buddies", icon: <Users className="size-4" />, visible: state.settings.unlockedBuddies !== false },
  ];

  const isSecondaryActive = secondaryTabs.some((t) => t.visible && t.id === activeTab);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsQuickDumpOpen(true)}
        aria-label="Write a quick note"
        className={`btn-tactile fixed z-30 flex h-11 items-center justify-center gap-1.5 rounded-full bg-[var(--accent-terracotta)] pr-4 pl-3 text-sm font-medium text-[var(--on-terracotta)] shadow-md md:hidden ${
          activeTab === "vision"
            ? "right-5 bottom-[calc(env(safe-area-inset-bottom)+6rem)]"
            : "right-3 bottom-[calc(env(safe-area-inset-bottom)+5.25rem)]"
        }`}
      >
        <Plus className="size-4" />
        <span>Note</span>
      </button>

      {/* Upward More Drawer (secondary views + Search, Theme, Account) */}
      {moreOpen && (
        <div className="md:hidden">
          <div
            className="fixed inset-0 z-40"
            onClick={() => setMoreOpen(false)}
            aria-hidden="true"
          />
          <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] z-50">
            <LiquidGlass variant="panel" className="animate-panel-in space-y-3 p-3.5">
              {/* Secondary destination tabs */}
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                {secondaryTabs
                  .filter((t) => t.visible)
                  .map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id);
                          setMoreOpen(false);
                        }}
                        className={`btn-tactile flex flex-col items-center justify-center gap-1 rounded-2xl border py-2.5 text-xs font-medium ${
                          active
                            ? "border-[var(--accent-lime)] bg-[var(--accent-lime)] text-[var(--on-accent)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-canvas)]/80 text-[var(--text-primary)]"
                        }`}
                      >
                        {tab.icon}
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
              </div>

              {/* Merged top-bar utilities: Search, Theme, Account */}
              <div className="grid grid-cols-3 gap-2 border-t border-[var(--border-hairline)] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    setIsCommandOpen(true);
                  }}
                  className="btn-tactile flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/80 py-2.5 text-xs font-medium text-[var(--text-primary)]"
                >
                  <Search className="size-3.5 text-[var(--text-secondary)]" />
                  <span>Search</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    toggleTheme({
                      x: e.clientX || rect.left + rect.width / 2,
                      y: e.clientY || rect.top + rect.height / 2,
                    });
                  }}
                  className="btn-tactile flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/80 py-2.5 text-xs font-medium text-[var(--text-primary)]"
                >
                  {state.settings.theme === "light" ? (
                    <>
                      <Moon className="size-3.5 text-[var(--text-secondary)]" />
                      <span>Dark</span>
                    </>
                  ) : (
                    <>
                      <Sun className="size-3.5 text-[var(--text-secondary)]" />
                      <span>Light</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    window.dispatchEvent(new CustomEvent(OPEN_PROFILE_MENU_EVENT));
                  }}
                  className="btn-tactile flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/80 py-2.5 text-xs font-medium text-[var(--text-primary)]"
                >
                  <span className="size-4 overflow-hidden rounded-full">
                    <ProfileAvatarIllustration signedIn={Boolean(user)} className="size-full" />
                  </span>
                  <span className="truncate">{user?.name || "Account"}</span>
                </button>
              </div>
            </LiquidGlass>
          </div>
        </div>
      )}

      {/* Single unified bottom dock */}
      <div className="fixed inset-x-3 bottom-3 z-30 pb-[env(safe-area-inset-bottom)] md:hidden">
        <LiquidGlass variant="pill" className="nav-pill-contrast">
          <nav aria-label="Mobile navigation" className="grid grid-cols-4 px-1 py-1">
            {primaryTabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    setActiveTab(tab.id);
                  }}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-full py-2 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--accent-lime)] text-[var(--on-accent)]"
                      : "text-[var(--text-primary)]/80 hover:text-[var(--text-primary)]"
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setMoreOpen((o) => !o)}
              aria-expanded={moreOpen}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-full py-2 text-xs font-medium transition-colors ${
                moreOpen || isSecondaryActive
                  ? "bg-[var(--accent-lime)] text-[var(--on-accent)]"
                  : "text-[var(--text-primary)]/80 hover:text-[var(--text-primary)]"
              }`}
            >
              <LayoutGrid className="size-4" />
              <span>More</span>
            </button>
          </nav>
        </LiquidGlass>
      </div>
    </>
  );
}
