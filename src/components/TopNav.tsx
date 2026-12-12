"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  Sun,
  Moon,
  Sparkles,
  LogIn,
  UserPlus,
  LogOut,
  Search,
  Palette,
  Volume2,
  VolumeX,
  Home,
  Flower2,
  Route,
  Inbox,
  CalendarDays,
  LayoutGrid,
  type LucideIcon,
} from "lucide-react";
import { isSoundEnabled, playFeedback, setSoundEnabled } from "@/lib/soundEngine";
import { useUntangle } from "@/context/UntangleContext";
import { NavTab } from "@/types/untangle";
import { LiquidGlass } from "@/components/LiquidGlass";
import { UntangleLogo } from "@/components/UntangleLogo";
import { ProfileAvatarIllustration } from "@/components/Illustrations";
import { UiDesignerModal } from "@/components/UiDesignerModal";

// Skill preset for pill navs, with a little extra blur so labels stay legible over content
const PHONE_PILL_GLASS = { scale: -85, chroma: 4.5, border: 0.09, blur: 8, saturate: 1.6, fallbackBlur: 20 };

export function TopNav() {
  const {
    state,
    user,
    logout,
    activeTab,
    setActiveTab,
    toggleTheme,
    toggleFeatureUnlock,
    reopenOnboarding,
    triggerThreadTransition,
    setIsCommandOpen,
  } = useUntangle();

  const [profileOpen, setProfileOpen] = useState(false);
  const [isDesignerOpen, setIsDesignerOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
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
      triggerThreadTransition("Loading the app...", 4500);
      return;
    }
    logoClickResetRef.current = setTimeout(() => {
      logoClicksRef.current = 0;
    }, 1800);
  };

  const navItems: { id: NavTab; label: string; icon: LucideIcon; visible: boolean }[] = [
    { id: "today", label: "Today", icon: Home, visible: true },
    { id: "rhythm", label: "Ritual", icon: Flower2, visible: true },
    { id: "path", label: "Path", icon: Route, visible: true },
    { id: "dump", label: "Dump", icon: Inbox, visible: true },
    { id: "calendar", label: "Calendar", icon: CalendarDays, visible: state.settings.unlockedCalendar },
    { id: "packs", label: "Packs", icon: LayoutGrid, visible: state.settings.unlockedPacks },
  ];

  const handleThemeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX || rect.left + rect.width / 2;
    const y = e.clientY || rect.top + rect.height / 2;
    toggleTheme({ x, y });
  };

  const visibleItems = navItems.filter((item) => item.visible);

  return (
    <>
    {/* Desktop: black rail with round icon buttons (the active tab is a lime circle) */}
    <aside
      aria-label="Workspace"
      className="rail-panel fixed top-3 bottom-3 left-3 z-30 hidden w-[84px] flex-col items-center justify-between py-5 md:flex"
    >
      <div className="flex flex-col items-center gap-6">
        <button
          type="button"
          onClick={handleLogoClick}
          className="btn-tactile flex size-12 items-center justify-center rounded-2xl bg-[var(--accent-lime)] text-[var(--on-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-lime)]"
          aria-label="Untangle — Go to Today"
          title="Untangle"
        >
          <UntangleLogo size="md" showWordmark={false} />
        </button>
        <nav className="flex flex-col items-center gap-3" aria-label="Primary navigation">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? "page" : undefined}
                aria-label={item.label}
                title={item.label}
                className="rail-btn"
              >
                <Icon className="size-[18px]" strokeWidth={1.9} />
              </button>
            );
          })}
        </nav>
      </div>
      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={() => setIsCommandOpen(true)}
          className="rail-btn"
          aria-label="Search (⌘K)"
          title="Search (⌘K)"
        >
          <Search className="size-[18px]" strokeWidth={1.9} />
        </button>
        <button
          type="button"
          onClick={handleThemeClick}
          className="rail-btn"
          aria-label={state.settings.theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
          title={state.settings.theme === "light" ? "Dark mode" : "Light mode"}
        >
          {state.settings.theme === "light" ? (
            <Moon className="size-[18px]" strokeWidth={1.9} />
          ) : (
            <Sun className="size-[18px]" strokeWidth={1.9} />
          )}
        </button>
        <button
          type="button"
          onClick={() => setProfileOpen((o) => !o)}
          className="btn-tactile mt-2 flex size-12 items-center justify-center overflow-hidden rounded-full ring-2 ring-white/15 hover:ring-[var(--accent-lime)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-lime)]"
          aria-label={user ? `Account menu (${user.name})` : "Account and settings menu"}
          aria-expanded={profileOpen}
        >
          <ProfileAvatarIllustration signedIn={Boolean(user)} className="size-full" />
        </button>
      </div>
    </aside>

    {/* Phones: the floating glass pill (tabs live in the bottom bar) */}
    <header ref={navRef} className="sticky top-0 z-30 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-1 sm:px-6 md:hidden">
      <div className="relative mx-auto max-w-6xl">
        {/* Unified Apple Liquid Glass Nav Bar */}
        <LiquidGlass
          variant="pill"
          options={PHONE_PILL_GLASS}
          className="px-5 py-3.5"
        >
          <div className="flex items-center justify-between gap-4">
            {/* Left: Brand Mark */}
            <div className="flex min-w-0 items-center">
              <button
                type="button"
                onClick={handleLogoClick}
                className="btn-tactile hit-44 flex shrink-0 items-center rounded-full px-2 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
                aria-label="Untangle — Go to Today"
              >
                <UntangleLogo size="sm" wordmark="Untangle" />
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
                onClick={() => setIsCommandOpen(true)}
                className="btn-tactile hit-44 flex size-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/75 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                aria-label="Search (⌘K)"
                title="Search (⌘K)"
              >
                <Search className="size-4" />
              </button>

              <button
                type="button"
                onClick={handleThemeClick}
                className="btn-tactile hit-44 flex size-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/75 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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
                className="btn-tactile hit-44 flex size-9 items-center justify-center overflow-hidden rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--text-secondary)]/45"
                aria-label={user ? `Account menu (${user.name})` : "Account and settings menu"}
                aria-expanded={profileOpen}
              >
                <ProfileAvatarIllustration signedIn={Boolean(user)} className="size-full" />
              </button>
            </div>
          </div>
        </LiquidGlass>

      </div>
    </header>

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
              className="animate-panel-in fixed top-[calc(env(safe-area-inset-top)+4.75rem)] right-4 z-50 w-68 origin-top-right p-1.5 md:top-auto md:right-auto md:bottom-4 md:left-[108px] md:origin-bottom-left"
            >
              <div className="flex items-center gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-2.5">
                <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
                  <ProfileAvatarIllustration signedIn={Boolean(user)} className="size-full" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                    {user ? user.name : state.settings.name || "Guest"}
                  </p>
                  {user ? (
                    <div className="group/email relative">
                      <p
                        tabIndex={0}
                        title={user.email}
                        className="truncate text-xs text-[var(--text-secondary)] outline-none focus-visible:text-[var(--text-primary)]"
                      >
                        {user.email}
                      </p>
                      <div
                        role="tooltip"
                        className="pointer-events-none absolute top-full left-0 z-10 mt-1.5 max-w-[204px] break-all rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] opacity-0 shadow-sm transition-opacity duration-150 ease-out group-hover/email:opacity-100 group-focus-within/email:opacity-100"
                      >
                        {user.email}
                      </div>
                    </div>
                  ) : (
                    <p className="truncate text-xs text-[var(--text-secondary)]">
                      Guest. Your data is saved on this device only.
                    </p>
                  )}
                </div>
              </div>
              <div className="my-1.5 border-t border-[var(--border-hairline)]" />
              <div className="px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]">
                Turn on more tabs
              </div>
              <button
                type="button"
                onClick={() => toggleFeatureUnlock("calendar")}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-[var(--bg-subtle)]/70"
              >
                <span>Show the Calendar tab</span>
                <span className="text-xs text-[var(--text-secondary)]">
                  {state.settings.unlockedCalendar ? "On" : "Off"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => toggleFeatureUnlock("packs")}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-[var(--bg-subtle)]/70"
              >
                <span>Show the Packs tab</span>
                <span className="text-xs text-[var(--text-secondary)]">
                  {state.settings.unlockedPacks ? "On" : "Off"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !soundOn;
                  setSoundEnabled(next);
                  setSoundOn(next);
                  if (next) playFeedback("toggle");
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-[var(--bg-subtle)]/70"
              >
                <span className="flex items-center gap-2">
                  {soundOn ? (
                    <Volume2 className="size-4 text-[var(--accent-sage)]" />
                  ) : (
                    <VolumeX className="size-4 text-[var(--text-secondary)]" />
                  )}
                  <span>Sounds &amp; haptics</span>
                </span>
                <span className="text-xs text-[var(--text-secondary)]">
                  {soundOn ? "On" : "Off"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setIsDesignerOpen(true);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-[var(--bg-subtle)]/70"
              >
                <span className="flex items-center gap-2">
                  <Palette className="size-4 text-[var(--accent-terracotta)]" />
                  <span>Look &amp; colors</span>
                </span>
                <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                  New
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
                <span>Do the setup again (3 min)</span>
              </button>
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
                    <span>Log out</span>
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

      <UiDesignerModal isOpen={isDesignerOpen} onClose={() => setIsDesignerOpen(false)} />
    </>
  );
}
