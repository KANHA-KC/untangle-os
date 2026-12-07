"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  Sun,
  Moon,
  Sparkles,
  RotateCcw,
  User,
  LogIn,
  UserPlus,
  LogOut,
  Cloud,
} from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { NavTab } from "@/types/untangle";
import { LiquidGlass } from "@/components/LiquidGlass";
import { UntangleLogo } from "@/components/UntangleLogo";

export function TopNav() {
  const {
    state,
    user,
    logout,
    activeTab,
    setActiveTab,
    toggleTheme,
    setIsFreshStartOpen,
    toggleFeatureUnlock,
    reopenOnboarding,
    triggerThreadTransition,
  } = useUntangle();

  const [profileOpen, setProfileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const logoClicksRef = useRef(0);
  const logoClickResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleLogoClick = () => {
    setActiveTab("today");
    logoClicksRef.current += 1;
    if (logoClickResetRef.current) {
      clearTimeout(logoClickResetRef.current);
    }
    if (logoClicksRef.current >= 4) {
      logoClicksRef.current = 0;
      triggerThreadTransition("Untangling your workspace...", 4500);
      return;
    }
    logoClickResetRef.current = setTimeout(() => {
      logoClicksRef.current = 0;
    }, 1800);
  };

  const initials = user?.name
    ? user.name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("")
    : null;

  const navItems: { id: NavTab; label: string; visible: boolean }[] = [
    { id: "today", label: "Today", visible: true },
    { id: "rhythm", label: "Rhythm", visible: true },
    { id: "path", label: "Path", visible: true },
    { id: "dump", label: "Dump", visible: true },
    { id: "calendar", label: "Calendar", visible: state.settings.unlockedCalendar },
    { id: "packs", label: "Packs", visible: state.settings.unlockedPacks },
  ];

  return (
    <header ref={navRef} className="sticky top-0 z-30 pt-3 pb-1 px-4 sm:px-6">
      <div className="relative mx-auto max-w-6xl">
        {/* Unified Apple Liquid Glass Nav Bar */}
        <LiquidGlass
          variant="pill"
          options={{
            scale: -75,
            chroma: 4,
            border: 0.08,
            blur: 12,
            saturate: 1.6,
            fallbackBlur: 24,
          }}
          className="px-4 py-2.5"
        >
          <div className="flex items-center justify-between gap-4">
            {/* Left: Brand Mark */}
            <div className="flex min-w-0 items-center">
              <button
                type="button"
                onClick={handleLogoClick}
                className="btn-tactile flex shrink-0 items-center rounded-full px-2 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
                aria-label="Untangle OS — Go to Today"
              >
                <UntangleLogo size="sm" showWordmark={false} className="sm:hidden" />
                <UntangleLogo size="sm" wordmark="Untangle" className="hidden sm:inline-flex" />
              </button>
            </div>

            {/* Right: Navigation Tabs + Theme + Settings */}
            <div className="flex shrink-0 items-center gap-2">
              <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
                {navItems
                  .filter((item) => item.visible)
                  .map((item) => {
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`btn-tactile rounded-full px-3.5 py-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)] ${
                          active
                            ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/70 hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
              </nav>

              <div className="hidden h-5 w-px bg-[var(--border-hairline)] md:block" />

              <button
                type="button"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = e.clientX || rect.left + rect.width / 2;
                  const y = e.clientY || rect.top + rect.height / 2;
                  toggleTheme({ x, y });
                }}
                className="btn-tactile flex size-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/75 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                aria-label={
                  state.settings.theme === "light" ? "Switch to dark mode" : "Switch to light mode"
                }
              >
                {state.settings.theme === "light" ? (
                  <Moon className="size-4" />
                ) : (
                  <Sun className="size-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className={`btn-tactile flex size-9 items-center justify-center rounded-full border text-xs font-semibold ${
                  user
                    ? "border-[var(--accent-terracotta)]/40 bg-[var(--accent-terracotta)]/12 text-[var(--accent-terracotta)] hover:bg-[var(--accent-terracotta)]/20"
                    : "border-[var(--border-hairline)] bg-[var(--bg-surface)]/75 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
                aria-label={user ? `Profile menu (${user.name})` : "Account and workspace menu"}
                aria-expanded={profileOpen}
              >
                {initials ? (
                  <span aria-hidden="true">{initials}</span>
                ) : (
                  <User className="size-4" />
                )}
              </button>
            </div>
          </div>
        </LiquidGlass>

        {/* Profile & Workspace Modules Dropdown rendered outside overflow-hidden LiquidGlass pill */}
        {profileOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setProfileOpen(false)}
              aria-hidden="true"
            />
            <LiquidGlass
              variant="menu"
              className="animate-panel-in absolute right-0 z-50 mt-2 w-64 origin-top-right p-1.5"
            >
              <div className="px-3 py-2">
                <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                  {user ? user.name : state.settings.name || "Guest"}
                </p>
                <p className="truncate text-xs text-[var(--text-secondary)]">
                  {user ? user.email : "Local guest workspace"}
                </p>
              </div>
              <div className="my-1.5 border-t border-[var(--border-hairline)]" />
              <div className="px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]">
                Workspace Modules
              </div>
              <button
                type="button"
                onClick={() => toggleFeatureUnlock("calendar")}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-[var(--bg-subtle)]/70"
              >
                <span>Show Calendar tab</span>
                <span className="text-xs text-[var(--text-secondary)]">
                  {state.settings.unlockedCalendar ? "On" : "Off"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => toggleFeatureUnlock("packs")}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-[var(--bg-subtle)]/70"
              >
                <span>Show Life Packs tab</span>
                <span className="text-xs text-[var(--text-secondary)]">
                  {state.settings.unlockedPacks ? "On" : "Off"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  reopenOnboarding();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--bg-subtle)]/70"
              >
                <Sparkles className="size-4 text-[var(--accent-ochre)]" />
                <span>Run 3-min Untangle flow</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setIsFreshStartOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-[var(--accent-terracotta)] hover:bg-[var(--bg-subtle)]/70"
              >
                <RotateCcw className="size-4" />
                <span>Fresh Start (archive stale)</span>
              </button>
              <Link
                href="/#waitlist"
                onClick={() => setProfileOpen(false)}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-[var(--bg-subtle)]/70"
              >
                <span className="flex items-center gap-2">
                  <Cloud className="size-4 text-[var(--accent-slate)]" />
                  <span>Cloud Sync &amp; Mobile</span>
                </span>
                <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                  Beta
                </span>
              </Link>
              <div className="my-1.5 border-t border-[var(--border-hairline)]" />
              {user ? (
                <>
                  <Link
                    href="/login"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--bg-subtle)]/70"
                  >
                    <LogIn className="size-4 text-[var(--text-secondary)]" />
                    <span>Switch account</span>
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--bg-subtle)]/70"
                  >
                    <UserPlus className="size-4 text-[var(--text-secondary)]" />
                    <span>Create account</span>
                  </Link>
                  <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setProfileOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-[var(--accent-terracotta)] hover:bg-[var(--bg-subtle)]/70"
                  >
                    <LogOut className="size-4" />
                    <span>Sign out</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--bg-subtle)]/70"
                  >
                    <LogIn className="size-4 text-[var(--text-secondary)]" />
                    <span>Log in</span>
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-[var(--accent-terracotta)] hover:bg-[var(--bg-subtle)]/70"
                  >
                    <UserPlus className="size-4" />
                    <span>Sign up</span>
                  </Link>
                </>
              )}
            </LiquidGlass>
          </>
        )}
      </div>
    </header>
  );
}
