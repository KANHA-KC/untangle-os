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
import { SHARE_CARD_EVENT, ShareCardModal, type ShareCardRequest } from "@/components/ShareCardModal";
import type { ShareTemplate } from "@/lib/shareStats";
import { trackEvent } from "@/lib/analytics";
import { DEFAULT_REMINDER_TIME, formatReminderTime } from "@/lib/eveningReminder";

export const OPEN_PROFILE_MENU_EVENT = "untangle:open-profile-menu";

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

  React.useEffect(() => {
    const onOpenProfile = () => setProfileOpen(true);
    window.addEventListener(OPEN_PROFILE_MENU_EVENT, onOpenProfile);
    return () => window.removeEventListener(OPEN_PROFILE_MENU_EVENT, onOpenProfile);
  }, []);

  React.useEffect(() => {
    if (!profileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [profileOpen]);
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

    {/* Phones: unified into the bottom MobileNav dock (no redundant top bar) */}

        {/* Profile & Workspace Modules Dropdown rendered outside overflow-hidden LiquidGlass pill */}
        {profileOpen && (
          <>
            <div
              className="fixed inset-0 z-40 hidden md:block"
              onClick={() => setProfileOpen(false)}
              aria-hidden="true"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Account and settings"
              className="fixed inset-0 z-50 bg-[var(--bg-canvas)] md:inset-auto md:bottom-4 md:left-[108px] md:bg-transparent"
            >
            <LiquidGlass
              variant="menu"
              className="animate-panel-in flex h-full flex-col overflow-y-auto rounded-none border-0 bg-[var(--bg-canvas)] px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:block md:h-auto md:w-68 md:origin-bottom-left md:overflow-visible md:rounded-[var(--radius-menu)] md:p-1.5"
            >
              {/* Mobile full-screen header */}
              <div className="mb-5 flex items-center justify-between md:hidden">
                <h2 className="font-display text-2xl font-medium tracking-tight text-[var(--text-primary)]">
                  Account
                </h2>
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  aria-label="Close account menu"
                  className="btn-tactile flex size-11 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="size-5" />
                </button>
              </div>
              <div className="flex items-center gap-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 md:gap-3 md:rounded-xl md:bg-[var(--bg-canvas)]/70 md:p-2.5">
                <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] md:size-10">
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
              <div className="mt-3 grid grid-cols-3 gap-2 md:mt-1.5 md:gap-1.5">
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
                    className="btn-tactile flex min-h-14 flex-col items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-3 text-xs font-medium hover:border-[var(--border-strong)] md:min-h-0 md:gap-1 md:rounded-xl md:bg-[var(--bg-canvas)]/70 md:px-1 md:py-2 md:text-[11px]"
                  >
                    <Icon className="size-4" />
                    {label}
                  </button>
                ))}
              </div>
              <div className="my-4 hidden border-t border-[var(--border-hairline)] md:my-1.5 md:block" />
              <div className="mt-4 divide-y divide-[var(--border-hairline)] overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] md:mt-0 md:divide-y-0 md:rounded-none md:border-0 md:bg-transparent">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setDesignerSection("looks");
                  setIsDesignerOpen(true);
                }}
                className="flex min-h-12 w-full items-center gap-3 px-4 py-3 text-sm hover:bg-[var(--bg-subtle)]/70 md:min-h-0 md:gap-2 md:rounded-xl md:px-3 md:py-2"
              >
                <Palette className="size-4 text-[var(--text-secondary)]" />
                <span>Colors, graphics &amp; buddy</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setTabsModalOpen(true);
                }}
                className="flex min-h-12 w-full items-center justify-between px-4 py-3 text-sm hover:bg-[var(--bg-subtle)]/70 md:min-h-0 md:rounded-xl md:px-3 md:py-2"
              >
                <span className="flex items-center gap-3 md:gap-2">
                  <LayoutGrid className="size-4 text-[var(--text-secondary)]" />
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
                className="flex min-h-12 w-full items-center justify-between px-4 py-3 text-sm hover:bg-[var(--bg-subtle)]/70 md:hidden"
              >
                <span className="flex items-center gap-3">
                  <Users className="size-4 text-[var(--text-secondary)]" />
                  <span>Buddies</span>
                </span>
                <span className="rounded-full bg-[var(--accent-lime)]/30 px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-primary)]">
                  Live
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  exportWorkspaceJson();
                }}
                className="flex min-h-12 w-full items-center gap-3 px-4 py-3 text-sm hover:bg-[var(--bg-subtle)]/70 md:min-h-0 md:gap-2 md:rounded-xl md:px-3 md:py-2"
              >
                <Download className="size-4 text-[var(--text-secondary)]" />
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
                  className="flex min-h-12 w-full items-center gap-3 px-4 py-3 text-sm hover:bg-[var(--bg-subtle)]/70 md:min-h-0 md:gap-2 md:rounded-xl md:px-3 md:py-2"
                >
                  {state.settings.eveningReminder?.enabled ? (
                    <BellOff className="size-4 text-[var(--text-secondary)]" />
                  ) : (
                    <Bell className="size-4 text-[var(--text-secondary)]" />
                  )}
                  <span>
                    {state.settings.eveningReminder?.enabled
                      ? `Turn off reminder (${formatReminderTime(state.settings.eveningReminder.time)})`
                      : "Remind me to end my day"}
                  </span>
                </button>
              )}
              </div>
              <div className="my-1.5 hidden border-t border-[var(--border-hairline)] md:block" />
              <div className="mt-auto pt-6 md:mt-0 md:pt-0">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setProfileOpen(false);
                    }}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-medium text-[var(--accent-terracotta)] hover:bg-[var(--bg-subtle)]/70 md:min-h-0 md:justify-start md:rounded-xl md:border-0 md:bg-transparent md:px-3 md:py-2 md:font-normal"
                  >
                    <LogOut className="size-4" />
                    <span>Log out</span>
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 md:block md:space-y-0">
                  <Link
                    href="/login"
                    onClick={() => setProfileOpen(false)}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-medium hover:bg-[var(--bg-subtle)]/70 md:min-h-0 md:justify-start md:rounded-xl md:border-0 md:bg-transparent md:px-3 md:py-2 md:font-normal"
                  >
                    <LogIn className="size-4 text-[var(--text-secondary)]" />
                    <span>Log in</span>
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setProfileOpen(false)}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[var(--text-primary)] px-4 py-3 text-sm font-medium text-[var(--bg-canvas)] hover:opacity-90 md:min-h-0 md:justify-start md:rounded-xl md:bg-transparent md:px-3 md:py-2 md:font-normal md:text-[var(--accent-terracotta)] md:hover:bg-[var(--bg-subtle)]/70"
                  >
                    <UserPlus className="size-4" />
                    <span>Sign up</span>
                  </Link>
                </div>
              )}
              </div>
            </LiquidGlass>
            </div>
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
