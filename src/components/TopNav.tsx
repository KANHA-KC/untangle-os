"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  Sun,
  Moon,
  LogIn,
  UserPlus,
  LogOut,
  Search,
  Palette,
  Download,
  Users,
  Share2,
  Bell,
  BellOff,
  Home,
  Flower2,
  Route,
  Telescope,
  Inbox,
  CalendarDays,
  LayoutGrid,
  X,
  type LucideIcon,
} from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { NavTab } from "@/types/untangle";
import { LiquidGlass } from "@/components/LiquidGlass";
import { UntangleLogo } from "@/components/UntangleLogo";
import { ProfileAvatarIllustration } from "@/components/Illustrations";
import { PersonalizeStudio, type PersonalizeSection } from "@/components/PersonalizeStudio";
import { OPEN_PERSONALIZE_EVENT } from "@/components/MascotCompanion";
import { openCardColors } from "@/components/CardColorBridge";
import { MascotArt } from "@/components/Mascots";
import { resolvePersonalization } from "@/lib/personalization";
import { SHARE_CARD_EVENT, ShareCardModal, type ShareCardRequest } from "@/components/ShareCardModal";
import type { ShareTemplate } from "@/lib/shareStats";
import { trackEvent } from "@/lib/analytics";
import { DEFAULT_REMINDER_TIME, formatReminderTime } from "@/lib/eveningReminder";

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
    exportWorkspaceJson,
    updateEveningReminder,
    triggerThreadTransition,
    setIsCommandOpen,
  } = useUntangle();

  const [profileOpen, setProfileOpen] = useState(false);
  const [tabsModalOpen, setTabsModalOpen] = useState(false);
  const [isDesignerOpen, setIsDesignerOpen] = useState(false);
  const [designerSection, setDesignerSection] = useState<PersonalizeSection>("looks");
  const personal = resolvePersonalization(state.settings.uiDesigner);

  // Any screen can open Settings > Personalize (the mascot's "Change buddy", Today's buddy)
  React.useEffect(() => {
    const onOpen = (e: Event) => {
      const section = (e as CustomEvent<{ section?: PersonalizeSection }>).detail?.section;
      setDesignerSection(section ?? "looks");
      setProfileOpen(false);
      setIsDesignerOpen(true);
    };
    window.addEventListener(OPEN_PERSONALIZE_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_PERSONALIZE_EVENT, onOpen);
  }, []);
  const [shareTemplate, setShareTemplate] = useState<ShareTemplate | null>(null);
  const [shareYear, setShareYear] = useState<number | undefined>(undefined);
  const openShare = (template: ShareTemplate, source: string) => {
    setShareTemplate(template);
    trackEvent("share_card_opened", { template, source });
  };
  const closeShare = React.useCallback(() => setShareTemplate(null), []);

  React.useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<ShareCardRequest>).detail;
      const template = (typeof detail === "string" ? detail : detail?.template) ?? "week";
      setShareYear(typeof detail === "object" ? detail?.year : undefined);
      setShareTemplate(template);
      trackEvent("share_card_opened", { template, source: "in_view" });
    };
    window.addEventListener(SHARE_CARD_EVENT, onOpen);
    return () => window.removeEventListener(SHARE_CARD_EVENT, onOpen);
  }, []);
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
    { id: "rhythm", label: "Ritual", icon: Flower2, visible: state.settings.unlockedRhythm !== false },
    { id: "path", label: "Path", icon: Route, visible: state.settings.unlockedPath !== false },
    { id: "vision", label: "Vision", icon: Telescope, visible: state.settings.unlockedVision !== false },
    { id: "dump", label: "Dump", icon: Inbox, visible: state.settings.unlockedDump !== false },
    { id: "calendar", label: "Calendar", icon: CalendarDays, visible: state.settings.unlockedCalendar },
    { id: "packs", label: "Packs", icon: LayoutGrid, visible: state.settings.unlockedPacks },
    { id: "buddies", label: "Buddies", icon: Users, visible: state.settings.unlockedBuddies !== false },
  ];

  const toggleableTabs: {
    key: "rhythm" | "path" | "vision" | "dump" | "calendar" | "packs" | "buddies";
    label: string;
    enabled: boolean;
  }[] = [
    { key: "rhythm", label: "Ritual", enabled: state.settings.unlockedRhythm !== false },
    { key: "path", label: "Path", enabled: state.settings.unlockedPath !== false },
    { key: "vision", label: "Vision", enabled: state.settings.unlockedVision !== false },
    { key: "dump", label: "Dump", enabled: state.settings.unlockedDump !== false },
    { key: "calendar", label: "Calendar", enabled: state.settings.unlockedCalendar },
    { key: "packs", label: "Packs", enabled: state.settings.unlockedPacks },
    { key: "buddies", label: "Buddies", enabled: state.settings.unlockedBuddies !== false },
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
      <div className="flex min-h-0 flex-1 flex-col items-center gap-5">
        <button
          type="button"
          onClick={handleLogoClick}
          className="btn-tactile flex size-12 items-center justify-center rounded-2xl bg-[var(--accent-lime)] text-[var(--on-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-lime)]"
          aria-label="Untangle — Go to Today"
          title="Untangle"
        >
          <UntangleLogo size="md" showWordmark={false} />
        </button>
        <nav className="rail-nav flex min-h-0 flex-col items-center gap-2.5 overflow-y-auto px-1.5 py-0.5" aria-label="Primary navigation">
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
      <div className="flex shrink-0 flex-col items-center gap-2.5 pt-3">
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
          onClick={() => setProfileOpen((o) => !o)}
          className="btn-tactile mt-1 flex size-12 items-center justify-center overflow-hidden rounded-full ring-2 ring-white/15 hover:ring-[var(--accent-lime)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-lime)]"
          aria-label={user ? `Account menu (${user.name})` : "Account and settings menu"}
          title="Account, theme and settings"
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
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {[
                  {
                    label: state.settings.theme === "light" ? "Dark mode" : "Light mode",
                    icon: state.settings.theme === "light" ? Moon : Sun,
                    onClick: (e: React.MouseEvent<HTMLButtonElement>) => handleThemeClick(e),
                  },
                  {
                    label: "Card colors",
                    icon: Palette,
                    onClick: () => {
                      setProfileOpen(false);
                      openCardColors();
                    },
                  },
                  {
                    label: "Share",
                    icon: Share2,
                    onClick: () => {
                      setProfileOpen(false);
                      openShare("week", "menu");
                    },
                  },
                ].map(({ label, icon: Icon, onClick }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={onClick}
                    className="btn-tactile flex flex-col items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-1 py-2 text-[11px] font-medium hover:border-[var(--border-strong)]"
                  >
                    <Icon className="size-4" />
                    {label}
                  </button>
                ))}
              </div>
              <div className="my-1.5 border-t border-[var(--border-hairline)]" />
              <div className="px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]">
                Personalize
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setDesignerSection("looks");
                  setIsDesignerOpen(true);
                }}
                className="group flex w-full items-center gap-3 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-2 text-left hover:border-[var(--border-strong)]"
              >
                <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--accent-lime)]">
                  {personal.mascotId !== "none" ? (
                    <MascotArt
                      id={personal.mascotId}
                      mood="happy"
                      tint={personal.mascotTint}
                      className="size-11 translate-y-1 transition-transform duration-300 group-hover:-translate-y-0.5"
                    />
                  ) : (
                    <Palette className="size-5 text-[var(--on-accent)]" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">Colors, graphics &amp; buddy</span>
                  <span className="mt-1 flex items-center gap-1">
                    {["--accent-lime", "--accent-lilac", "--accent-sky", "--accent-sage", "--accent-terracotta"].map((v) => (
                      <span
                        key={v}
                        className="size-3 rounded-full ring-1 ring-black/10"
                        style={{ background: `var(${v})` }}
                      />
                    ))}
                  </span>
                </span>
                <Palette className="size-4 shrink-0 text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]" />
              </button>
              <div className="my-1.5 border-t border-[var(--border-hairline)]" />
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setTabsModalOpen(true);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-[var(--bg-subtle)]/70"
              >
                <span className="flex items-center gap-2">
                  <LayoutGrid className="size-4 text-[var(--accent-slate)]" />
                  <span>Turn on more tabs</span>
                </span>
                <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                  {toggleableTabs.filter((t) => t.enabled).length}/{toggleableTabs.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setActiveTab("buddies");
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-[var(--bg-subtle)]/70 md:hidden"
              >
                <span className="flex items-center gap-2">
                  <Users className="size-4 text-[var(--accent-sage)]" />
                  <span>Buddies</span>
                </span>
                <span className="rounded-full bg-[var(--accent-lime)]/30 px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]">
                  Live
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  exportWorkspaceJson();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--bg-subtle)]/70"
              >
                <Download className="size-4 text-[var(--accent-slate)]" />
                <span>Export my data (.json)</span>
              </button>
              {typeof window !== "undefined" && "Notification" in window && (
                <button
                  type="button"
                  onClick={async () => {
                    const r = state.settings.eveningReminder;
                    if (r?.enabled) {
                      updateEveningReminder({ enabled: false, offered: true });
                      trackEvent("reminder_disabled", { source: "menu" });
                      return;
                    }
                    const permission =
                      Notification.permission === "granted"
                        ? "granted"
                        : await Notification.requestPermission();
                    if (permission === "granted") {
                      const time = r?.time ?? DEFAULT_REMINDER_TIME;
                      updateEveningReminder({ enabled: true, time, offered: true });
                      trackEvent("reminder_enabled", { time, source: "menu" });
                    } else {
                      trackEvent("reminder_permission_denied", { source: "menu" });
                      window.alert(
                        "Your browser blocked notifications. Allow notifications for this site in your browser settings, then try again."
                      );
                    }
                  }}
                  aria-pressed={Boolean(state.settings.eveningReminder?.enabled)}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--bg-subtle)]/70"
                >
                  {state.settings.eveningReminder?.enabled ? (
                    <BellOff className="size-4 text-[var(--accent-ochre)]" />
                  ) : (
                    <Bell className="size-4 text-[var(--accent-ochre)]" />
                  )}
                  <span>
                    {state.settings.eveningReminder?.enabled
                      ? `Turn off reminder (${formatReminderTime(state.settings.eveningReminder.time)})`
                      : "Remind me to end my day"}
                  </span>
                </button>
              )}
              <div className="my-1.5 border-t border-[var(--border-hairline)]" />
              {user ? (
                <>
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

      {tabsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 p-4"
          onClick={() => setTabsModalOpen(false)}
        >
          <LiquidGlass
            variant="panel"
            className="animate-panel-in w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Turn on more tabs"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-medium tracking-tight text-[var(--text-primary)]">
                  Turn on more tabs
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Choose which workspace modules appear in your navigation rail.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTabsModalOpen(false)}
                aria-label="Close"
                className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-5 space-y-2">
              {toggleableTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    if (tab.enabled && activeTab === tab.key) setActiveTab("today");
                    toggleFeatureUnlock(tab.key);
                  }}
                  className="btn-tactile flex w-full items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-sm hover:bg-[var(--bg-subtle)]/70"
                >
                  <span className="font-medium text-[var(--text-primary)]">{tab.label}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      tab.enabled
                        ? "bg-[var(--accent-sage)]/18 text-[var(--accent-sage)]"
                        : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {tab.enabled ? "On" : "Off"}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setTabsModalOpen(false)}
                className="btn-tactile rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-canvas)]"
              >
                Done
              </button>
            </div>
          </LiquidGlass>
        </div>
      )}

      <PersonalizeStudio
        key={isDesignerOpen ? designerSection : "closed"}
        isOpen={isDesignerOpen}
        initialSection={designerSection}
        onClose={() => setIsDesignerOpen(false)}
      />
      {shareTemplate !== null && (
        <ShareCardModal key={shareTemplate} isOpen initialTemplate={shareTemplate} initialYear={shareYear} onClose={closeShare} />
      )}
    </>
  );
}
