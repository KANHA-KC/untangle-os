"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Eye,
  Heart,
  Inbox,
  LayoutGrid,
  RefreshCw,
  Route,
  Send,
  Settings2,
  Sparkles,
  Star,
  SunMedium,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { CalmContributionHeatmap, CalmProgressRing } from "@/components/CalmCharts";
import type { TrackColor } from "@/types/untangle";

type BuddyScreenTab = "today" | "paths" | "dump" | "vision" | "cheers";

interface SharedTask {
  id: string;
  title: string;
  isAnchor: boolean;
  timeBlock: "morning" | "afternoon" | "evening";
  status: "todo" | "done" | "yesterday";
  dayIndex: number;
  timestamp?: string;
}

interface SharedHabit {
  id: string;
  title: string;
  color: TrackColor;
  weeklyLog: boolean[];
}

interface SharedTrack {
  id: string;
  title: string;
  status: "active" | "parked" | "completed";
  milestone: string;
  progress: number;
  color: TrackColor;
  steps: { id: string; title: string; done: boolean }[];
}

interface SharedDumpNote {
  id: string;
  title: string;
  content: string;
  folder: "unsorted" | "pinned" | "archive";
  createdAt: string;
}

interface SharedVisionCard {
  id: string;
  year: number;
  title: string;
  note?: string;
  color: TrackColor;
  kind?: string;
  image?: string;
}

interface SharingSettings {
  today: boolean;
  paths: boolean;
  dump: boolean;
  vision: boolean;
}

interface HistoryEntry {
  user_id: string;
  day_date: string;
  tasks_done: number;
  priorities_done: number;
  priorities_total: number;
  energy_level: number;
  day_closed: boolean;
}

interface BuddyProfile {
  user_id: string;
  display_name: string;
  buddy_code: string;
  tasks_done_today: number;
  priorities_done_today: number;
  priorities_total_today: number;
  active_days_week: number;
  energy_level: number;
  day_closed_today: boolean;
  updated_at: string;
  last_seen_at?: string | null;
  sharing_settings?: SharingSettings;
}

interface BuddyItem extends BuddyProfile {
  buddyId: string;
  connectedAt: string;
  is_online: boolean;
  is_watching_me: boolean;
  history: HistoryEntry[];
  sharing_settings: SharingSettings;
  shared_data: {
    tasks: SharedTask[];
    habits: SharedHabit[];
    tracks: SharedTrack[];
    dumpNotes: SharedDumpNote[];
    visionCards: SharedVisionCard[];
    visionWords: Record<string, string>;
  };
}

interface BuddyRequest {
  buddyId: string;
  createdAt: string;
  user_id: string;
  display_name: string;
  buddy_code: string;
}

interface BuddyNudge {
  id: string;
  from_user_id: string;
  to_user_id: string;
  is_mine: boolean;
  from_name: string;
  to_name: string;
  kind: "kudos" | "check_in" | "celebrate";
  message: string;
  created_at: string;
}

const COLOR_DOT: Record<TrackColor, string> = {
  terracotta: "bg-[var(--accent-terracotta)]",
  sage: "bg-[var(--accent-sage)]",
  ochre: "bg-[var(--accent-ochre)]",
  slate: "bg-[var(--accent-slate)]",
  lavender: "bg-[var(--accent-lavender)]",
  rose: "bg-[var(--accent-rose)]",
  teal: "bg-[var(--accent-teal)]",
};

const EMOJI_REACTIONS = ["👏", "🔥", "💪", "🌿", "✨", "🎉"] as const;

const PREFILLED_CHEERS = [
  "Cheering you on today!",
  "Proud of you for showing up",
  "One small step counts",
  "Rest is productive too 🌿",
  "Great job closing your day!",
  "You got this!",
] as const;

const WEEK_DAYS = ["M", "T", "W", "T", "F", "S", "S"];

function formatRelativeTime(iso?: string | null): string {
  if (!iso) return "recently";
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 30) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

function formatDayLabel(dayDate: string): string {
  const today = new Date().toISOString().slice(0, 10);
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = y.toISOString().slice(0, 10);
  if (dayDate === today) return "Today";
  if (dayDate === yesterday) return "Yesterday";
  const d = new Date(`${dayDate}T00:00:00`);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export function BuddiesView() {
  const { user } = useUntangle();
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<BuddyProfile | null>(null);
  const [mySharing, setMySharing] = useState<SharingSettings>({
    today: true,
    paths: true,
    dump: true,
    vision: true,
  });
  const [buddies, setBuddies] = useState<BuddyItem[]>([]);
  const [incoming, setIncoming] = useState<BuddyRequest[]>([]);
  const [outgoing, setOutgoing] = useState<BuddyRequest[]>([]);
  const [nudges, setNudges] = useState<BuddyNudge[]>([]);
  const [selectedBuddyId, setSelectedBuddyId] = useState<string | null>(null);
  const [screenTab, setScreenTab] = useState<BuddyScreenTab>("today");

  const [showAddForm, setShowAddForm] = useState(false);
  const [showSharingPanel, setShowSharingPanel] = useState(false);
  const [inviteQuery, setInviteQuery] = useState("");
  const [commentDraft, setCommentDraft] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [needsSchema, setNeedsSchema] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sentToast, setSentToast] = useState("");

  const activeBuddy = useMemo(() => {
    if (!buddies.length) return null;
    return buddies.find((b) => b.user_id === selectedBuddyId) ?? buddies[0];
  }, [buddies, selectedBuddyId]);

  const watchingMeBuddies = useMemo(
    () => buddies.filter((b) => b.is_watching_me),
    [buddies]
  );

  const loadBuddies = useCallback(
    async (watchingId?: string | null) => {
      if (!user) return;
      setLoading(true);
      try {
        const qs =
          watchingId !== undefined ? `?watching=${encodeURIComponent(watchingId ?? "")}` : "";
        const res = await fetch(`/api/buddies${qs}`);
        const data = await res.json();
        if (!res.ok) {
          if (data?.needsSchema) setNeedsSchema(true);
          setErrorMsg(data?.error || "Could not load buddies.");
          return;
        }
        setNeedsSchema(false);
        setErrorMsg("");
        setProfile(data.profile ?? null);
        if (data.profile?.sharing_settings) {
          setMySharing({
            today: data.profile.sharing_settings.today !== false,
            paths: data.profile.sharing_settings.paths !== false,
            dump: data.profile.sharing_settings.dump !== false,
            vision: data.profile.sharing_settings.vision !== false,
          });
        }
        const list: BuddyItem[] = data.buddies ?? [];
        setBuddies(list);
        setIncoming(data.incomingRequests ?? []);
        setOutgoing(data.outgoingRequests ?? []);
        setNudges(data.recentNudges ?? []);
        if (list.length > 0 && !selectedBuddyId) {
          setSelectedBuddyId(list[0].user_id);
        }
      } catch {
        setErrorMsg("Could not reach the server. Try again.");
      } finally {
        setLoading(false);
      }
    },
    [user, selectedBuddyId]
  );

  useEffect(() => {
    if (!user) return;
    const init = setTimeout(() => {
      void loadBuddies(activeBuddy?.user_id ?? null);
    }, 0);
    const timer = setInterval(() => {
      void loadBuddies(activeBuddy?.user_id ?? null);
    }, 10000);
    return () => {
      clearTimeout(init);
      clearInterval(timer);
      void fetch("/api/buddies", {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "presence", watchingUserId: null }),
      }).catch(() => undefined);
    };
  }, [user, activeBuddy?.user_id, loadBuddies]);

  const handleToggleMySharing = async (key: keyof SharingSettings) => {
    const next = { ...mySharing, [key]: !mySharing[key] };
    setMySharing(next);
    await fetch("/api/buddies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "sharing", sharing: next }),
    }).catch(() => undefined);
  };

  const handleCopyCode = async () => {
    if (!profile?.buddy_code) return;
    try {
      await navigator.clipboard.writeText(profile.buddy_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inviteQuery.trim();
    if (!clean) return;
    setErrorMsg("");
    setStatusMsg("");
    const res = await fetch("/api/buddies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "invite", query: clean }),
    });
    const data = await res.json();
    if (!res.ok) {
      if (data?.needsSchema) setNeedsSchema(true);
      setErrorMsg(data?.error || "Could not send request.");
      return;
    }
    setInviteQuery("");
    setStatusMsg(data?.message || "Buddy request sent!");
    void loadBuddies(activeBuddy?.user_id ?? null);
  };

  const handleRespond = async (buddyId: string, accept: boolean) => {
    const res = await fetch("/api/buddies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "respond", buddyId, accept }),
    });
    if (res.ok) void loadBuddies(activeBuddy?.user_id ?? null);
  };

  const handleRemove = async (buddyId: string) => {
    const res = await fetch("/api/buddies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "remove", buddyId }),
    });
    if (res.ok) void loadBuddies(null);
  };

  const sendReaction = async (
    toUserId: string,
    message: string,
    kind: "kudos" | "check_in" | "celebrate" = "kudos"
  ) => {
    const clean = message.trim();
    if (!clean) return;
    const res = await fetch("/api/buddies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "nudge", toUserId, kind, message: clean }),
    });
    if (res.ok) {
      setCommentDraft("");
      setSentToast(`Sent "${clean}"`);
      setTimeout(() => setSentToast(""), 2000);
      void loadBuddies(activeBuddy?.user_id ?? null);
    }
  };

  const todayDayIdx = (new Date().getDay() + 6) % 7;

  const buddyTodayTasks = useMemo(
    () => (activeBuddy?.shared_data?.tasks ?? []).filter((t) => t.dayIndex === todayDayIdx),
    [activeBuddy, todayDayIdx]
  );

  const buddyPriorities = useMemo(
    () => buddyTodayTasks.filter((t) => t.isAnchor),
    [buddyTodayTasks]
  );

  const buddyThread = useMemo(() => {
    if (!activeBuddy) return nudges;
    return nudges.filter(
      (n) => n.from_user_id === activeBuddy.user_id || n.to_user_id === activeBuddy.user_id
    );
  }, [nudges, activeBuddy]);

  const sevenDayPoints = useMemo(() => {
    const map = new Map<string, HistoryEntry>();
    if (activeBuddy) {
      for (const h of activeBuddy.history ?? []) map.set(h.day_date, h);
    }
    const pts = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const short = d.toLocaleDateString("en-US", { weekday: "narrow" });
      const label = formatDayLabel(iso);
      const entry = map.get(iso);
      const value =
        i === 0 && activeBuddy ? activeBuddy.tasks_done_today : entry?.tasks_done ?? 0;
      pts.push({ label, shortLabel: short, value });
    }
    return pts;
  }, [activeBuddy]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-[var(--accent-lime)] text-[var(--on-accent)]">
          <Users className="size-6" />
        </span>
        <h1 className="font-display text-3xl font-medium tracking-tight">Buddies</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Log in to view your buddies&apos; shared dashboards, paths, notes, and send cheers live.
        </p>
        <div className="flex items-center justify-center gap-2 pt-2">
          <Link
            href="/login"
            className="btn-tactile rounded-full bg-[var(--text-primary)] px-6 py-2.5 text-sm font-medium text-[var(--bg-canvas)]"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-2.5 text-sm font-medium text-[var(--text-primary)]"
          >
            Create account
          </Link>
        </div>
      </div>
    );
  }

  const tabs: { id: BuddyScreenTab; label: string; icon: React.ReactNode; show: boolean }[] = [
    { id: "today", label: "Today", icon: <SunMedium className="size-3.5" />, show: true },
    { id: "paths", label: "Paths", icon: <Route className="size-3.5" />, show: true },
    { id: "dump", label: "Dump", icon: <Inbox className="size-3.5" />, show: true },
    { id: "vision", label: "Moodboard", icon: <LayoutGrid className="size-3.5" />, show: true },
    { id: "cheers", label: "Cheers", icon: <Heart className="size-3.5" />, show: true },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 pb-[calc(env(safe-area-inset-bottom)+9rem)] sm:px-6 md:max-w-none md:pt-3 md:pr-3 md:pb-14 md:pl-0">
      {/* Header + Buddy Selector + Live Watching Pill + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl font-medium tracking-tight sm:text-3xl">
            Buddies
          </h1>

          {/* Buddy Switcher Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {buddies.map((b) => {
              const selected = activeBuddy?.user_id === b.user_id;
              return (
                <button
                  key={b.buddyId}
                  type="button"
                  onClick={() => setSelectedBuddyId(b.user_id)}
                  className={`btn-tactile inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
                    selected
                      ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <span
                    className={`size-2 rounded-full ${
                      b.is_online ? "bg-[var(--accent-sage)]" : "bg-[var(--text-secondary)]/40"
                    }`}
                  />
                  <span>{b.display_name}</span>
                  {b.is_watching_me && <Eye className="size-3" />}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowAddForm((o) => !o)}
              className="btn-tactile inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <UserPlus className="size-3.5" />
              <span>Add buddy</span>
            </button>
          </div>
        </div>

        {/* Live "Watching You Right Now" Inline Pill */}
        {watchingMeBuddies.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5 rounded-full border border-[var(--accent-sage)]/40 bg-[var(--accent-sage)]/14 py-1 pr-1.5 pl-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="relative flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent-sage)] opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-[var(--accent-sage)]" />
              </span>
              <Eye className="size-3.5 shrink-0 text-[var(--accent-sage)]" />
              <span className="font-medium text-[var(--text-primary)]">
                {watchingMeBuddies.map((b) => b.display_name).join(", ")}{" "}
                {watchingMeBuddies.length === 1 ? "is" : "are"} watching your dashboard right now
              </span>
            </div>
            <button
              type="button"
              onClick={() => void sendReaction(watchingMeBuddies[0].user_id, "Hey! I see you 👀")}
              className="btn-tactile shrink-0 rounded-full bg-[var(--text-primary)] px-3 py-1 text-[11px] font-medium text-[var(--bg-canvas)]"
            >
              Wave back 👋
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {profile && (
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
            >
              <span className="font-mono font-semibold">{profile.buddy_code}</span>
              {copied ? (
                <Check className="size-3.5 text-[var(--accent-sage)]" />
              ) : (
                <Copy className="size-3.5 text-[var(--text-secondary)]" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowSharingPanel((o) => !o)}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
          >
            <Settings2 className="size-3.5" />
            <span>Sharing</span>
          </button>
          <button
            type="button"
            onClick={() => void loadBuddies(activeBuddy?.user_id ?? null)}
            disabled={loading}
            aria-label="Refresh"
            className="btn-tactile flex size-8 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Collapsible Sharing Controls */}
      {showSharingPanel && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-xs">
          <span className="font-medium text-[var(--text-secondary)]">
            Choose which screens your buddies can see live:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: "today", label: "Today & Tasks" },
                { key: "paths", label: "Paths" },
                { key: "dump", label: "Dump Notes" },
                { key: "vision", label: "Moodboard" },
              ] as const
            ).map((item) => {
              const on = mySharing[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => void handleToggleMySharing(item.key)}
                  className={`btn-tactile rounded-full border px-3 py-1 font-medium ${
                    on
                      ? "border-[var(--accent-sage)] bg-[var(--accent-sage)]/15 text-[var(--accent-sage)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                  }`}
                >
                  {item.label}: {on ? "Shared" : "Hidden"}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Collapsible Add Buddy Bar (auto-open if no buddies yet) */}
      {(showAddForm || buddies.length === 0) && (
        <form
          onSubmit={handleInvite}
          className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5"
        >
          <input
            type="text"
            value={inviteQuery}
            onChange={(e) => setInviteQuery(e.target.value)}
            placeholder="Enter a friend's email or UNT-XXXXXX buddy code"
            className="h-9 min-w-[220px] flex-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--text-primary)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!inviteQuery.trim()}
            className="btn-tactile inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 text-xs font-medium text-[var(--bg-canvas)] disabled:opacity-45"
          >
            <UserPlus className="size-3.5" />
            <span>Send request</span>
          </button>
          {statusMsg && <span className="text-xs font-medium text-[var(--accent-sage)]">{statusMsg}</span>}
          {errorMsg && <span className="text-xs font-medium text-[var(--accent-terracotta)]">{errorMsg}</span>}
        </form>
      )}

      {/* Incoming Requests Banner */}
      {incoming.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Incoming Buddy Requests ({incoming.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {incoming.map((req) => (
              <div
                key={req.buddyId}
                className="flex items-center gap-2.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1 pr-1 pl-3.5 text-xs"
              >
                <span className="font-semibold">{req.display_name}</span>
                <button
                  type="button"
                  onClick={() => void handleRespond(req.buddyId, true)}
                  className="btn-tactile rounded-full bg-[var(--accent-sage)] px-3 py-1 text-[11px] font-medium text-[var(--on-sage)]"
                >
                  Accept
                </button>
                <button
                  type="button"
                  onClick={() => void handleRespond(req.buddyId, false)}
                  className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]"
                >
                  Decline
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {needsSchema && (
        <div className="rounded-2xl border border-[var(--accent-terracotta)]/40 bg-[var(--accent-terracotta)]/10 p-3.5 text-xs text-[var(--text-primary)]">
          Run the updated <code className="font-mono">supabase/schema.sql</code> in your Supabase
          SQL Editor to enable live shared screens, daily history, and watching presence.
        </div>
      )}

      {/* Top Screen Tabs (matching the user's sketch!) */}
      {activeBuddy && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Buddy shared screens"
            className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1"
          >
            {tabs.map((tab) => {
              const active = screenTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setScreenTab(tab.id)}
                  className={`btn-tactile inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            {activeBuddy.is_watching_me ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-sage)]/15 px-3 py-1 font-medium text-[var(--accent-sage)]">
                <Eye className="size-3.5" />
                Watching you now
              </span>
            ) : activeBuddy.is_online ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-sage)]/15 px-3 py-1 font-medium text-[var(--accent-sage)]">
                Online now
              </span>
            ) : (
              <span>Active {formatRelativeTime(activeBuddy.last_seen_at ?? activeBuddy.updated_at)}</span>
            )}
            <button
              type="button"
              onClick={() => void handleRemove(activeBuddy.buddyId)}
              title={`Remove ${activeBuddy.display_name}`}
              className="btn-tactile inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 hover:text-[var(--accent-terracotta)]"
            >
              <UserMinus className="size-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Full-Width Buddy Screen Content */}
      {!activeBuddy ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
          <Users className="size-8 text-[var(--text-secondary)]/60" />
          <h2 className="mt-3 text-base font-semibold">No buddies connected yet</h2>
          <p className="mt-1 max-w-sm text-xs text-[var(--text-secondary)]">
            Share your code <span className="font-mono font-semibold">{profile?.buddy_code}</span> or add a friend above to see their live screens.
          </p>
          {outgoing.length > 0 && (
            <div className="mt-4 space-y-1 text-xs text-[var(--text-secondary)]">
              <div className="font-medium">Pending sent requests:</div>
              {outgoing.map((req) => (
                <div key={req.buddyId} className="flex items-center justify-center gap-2">
                  <span>{req.display_name} ({req.buddy_code})</span>
                  <button
                    type="button"
                    onClick={() => void handleRemove(req.buddyId)}
                    className="underline hover:text-[var(--accent-terracotta)]"
                  >
                    Cancel
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* TAB 1: TODAY (Live Tasks, Priorities, Energy, Active Days, History — NO days remaining!) */}
          {screenTab === "today" && (
            !activeBuddy.sharing_settings.today ? (
              <div className="rounded-3xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
                {activeBuddy.display_name} isn&apos;t sharing their Today screen right now.
              </div>
            ) : (
              <div className="space-y-6">
                {/* Summary Row (no days/hours remaining!) */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                  <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 md:col-span-8 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-xl font-medium tracking-tight">
                          {activeBuddy.display_name}&apos;s Today
                        </h2>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {activeBuddy.day_closed_today
                            ? "Day closed — resting"
                            : "Live shared priorities & schedule"}
                        </p>
                      </div>
                      <CalmProgressRing
                        value={activeBuddy.priorities_done_today}
                        max={Math.max(1, activeBuddy.priorities_total_today)}
                        size={44}
                        strokeWidth={4}
                        color="var(--accent-sage)"
                        label={`${activeBuddy.priorities_done_today}/${activeBuddy.priorities_total_today}`}
                      />
                    </div>

                    {/* Top Priorities */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {buddyPriorities.length === 0 ? (
                        <div className="col-span-full rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 p-4 text-xs text-[var(--text-secondary)]">
                          No starred priorities yet today.
                        </div>
                      ) : (
                        buddyPriorities.map((task) => {
                          const done = task.status === "done";
                          return (
                            <div
                              key={task.id}
                              className={`flex flex-col justify-between rounded-2xl border p-3.5 ${
                                done
                                  ? "border-[var(--accent-sage)]/50 bg-[var(--accent-sage)]/12"
                                  : "border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <Star className="size-3.5 fill-[var(--accent-terracotta)] text-[var(--accent-terracotta)]" />
                                <span
                                  className={`flex size-4 items-center justify-center rounded-full border ${
                                    done
                                      ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-[var(--on-sage)]"
                                      : "border-[var(--border-hairline)]"
                                  }`}
                                >
                                  {done && <Check className="size-2.5" />}
                                </span>
                              </div>
                              <p
                                className={`mt-2 text-sm font-medium ${
                                  done ? "line-through text-[var(--text-secondary)]" : ""
                                }`}
                              >
                                {task.title}
                              </p>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Energy + Active Days */}
                  <div className="flex flex-col gap-4 md:col-span-4">
                    <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
                      <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span>Energy level</span>
                        <span className="text-lg font-semibold text-[var(--text-primary)] tabular-nums">
                          {activeBuddy.energy_level}%
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent-terracotta)] transition-all"
                          style={{ width: `${activeBuddy.energy_level}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex-1 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[var(--text-secondary)]">
                          Active days this week
                        </span>
                        <span className="text-lg font-semibold tabular-nums">
                          {activeBuddy.active_days_week}/7
                        </span>
                      </div>
                      <div className="mt-3">
                        <CalmContributionHeatmap
                          todayIndex={6}
                          unit="tasks"
                          data={sevenDayPoints}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* All Tasks (Morning / Afternoon / Evening) + Habits */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 lg:col-span-7 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold">All Tasks Today</h3>
                      <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                        {buddyTodayTasks.filter((t) => t.status === "done").length}/{buddyTodayTasks.length} done
                      </span>
                    </div>

                    {(["morning", "afternoon", "evening"] as const).map((block) => {
                      const blockTasks = buddyTodayTasks.filter((t) => t.timeBlock === block);
                      return (
                        <div key={block} className="space-y-1.5">
                          <div className="text-xs font-medium capitalize text-[var(--text-secondary)]">
                            {block}
                          </div>
                          {blockTasks.length === 0 ? (
                            <p className="text-xs text-[var(--text-secondary)]/60">No tasks</p>
                          ) : (
                            <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
                              {blockTasks.map((task) => {
                                const done = task.status === "done";
                                return (
                                  <div
                                    key={task.id}
                                    className="flex items-center justify-between gap-2 py-2 text-sm"
                                  >
                                    <div className="flex min-w-0 items-center gap-2.5">
                                      <span
                                        className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${
                                          done
                                            ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-[var(--on-sage)]"
                                            : "border-[var(--border-hairline)]"
                                        }`}
                                      >
                                        {done && <Check className="size-2.5" />}
                                      </span>
                                      <span
                                        className={`truncate ${
                                          done ? "line-through text-[var(--text-secondary)]" : ""
                                        }`}
                                      >
                                        {task.title}
                                      </span>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                      {task.timestamp && (
                                        <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                                          {task.timestamp}
                                        </span>
                                      )}
                                      {task.isAnchor && (
                                        <Star className="size-3.5 fill-[var(--accent-terracotta)] text-[var(--accent-terracotta)]" />
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Habits & Previous Days */}
                  <div className="space-y-6 lg:col-span-5">
                    <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-3">
                      <h3 className="text-sm font-semibold">Habits this week</h3>
                      {(activeBuddy.shared_data.habits ?? []).length === 0 ? (
                        <p className="text-xs text-[var(--text-secondary)]">No habits shared yet.</p>
                      ) : (
                        activeBuddy.shared_data.habits.map((h) => (
                          <div key={h.id} className="flex items-center justify-between gap-2 text-xs">
                            <span className="truncate font-medium">{h.title}</span>
                            <div className="flex shrink-0 items-center gap-1">
                              {h.weeklyLog.map((done, i) => (
                                <span
                                  key={i}
                                  title={WEEK_DAYS[i]}
                                  className={`size-3.5 rounded-full border ${
                                    done
                                      ? "border-[var(--accent-sage)] bg-[var(--accent-sage)]"
                                      : "border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {activeBuddy.history.length > 0 && (
                      <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-2">
                        <h3 className="text-sm font-semibold">Previous Days</h3>
                        <div className="divide-y divide-[var(--border-hairline)]">
                          {activeBuddy.history.slice(0, 7).map((h) => (
                            <div
                              key={h.day_date}
                              className="flex items-center justify-between gap-2 py-2 text-xs"
                            >
                              <span className="font-medium">{formatDayLabel(h.day_date)}</span>
                              <span className="text-[var(--text-secondary)] tabular-nums">
                                {h.tasks_done} tasks · {h.energy_level}%
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          )}

          {/* TAB 2: PATHS */}
          {screenTab === "paths" && (
            !activeBuddy.sharing_settings.paths ? (
              <div className="rounded-3xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
                {activeBuddy.display_name} isn&apos;t sharing their Project Paths right now.
              </div>
            ) : (activeBuddy.shared_data.tracks ?? []).length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
                No active paths shared yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 lg:grid-cols-3">
                {activeBuddy.shared_data.tracks.map((tr) => (
                  <div
                    key={tr.id}
                    className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2">
                        <span className={`mt-[5px] size-2.5 shrink-0 rounded-full ${COLOR_DOT[tr.color]}`} />
                        <h3 className="text-sm font-semibold leading-snug break-words">{tr.title}</h3>
                      </div>
                      <span className="shrink-0 rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium capitalize text-[var(--text-secondary)]">
                        {tr.status === "parked" ? "Later" : tr.status}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">Milestone: {tr.milestone}</p>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <div
                          className={`h-full rounded-full ${COLOR_DOT[tr.color]}`}
                          style={{ width: `${tr.progress}%` }}
                        />
                      </div>
                      <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                        {tr.progress}%
                      </span>
                    </div>
                    {tr.steps.length > 0 && (
                      <div className="space-y-1.5 border-t border-[var(--border-hairline)] pt-2.5">
                        {tr.steps.map((s) => (
                          <div key={s.id} className="flex items-center gap-2 text-xs">
                            <span
                              className={`flex size-3.5 shrink-0 items-center justify-center rounded border ${
                                s.done
                                  ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-[var(--on-sage)]"
                                  : "border-[var(--border-hairline)]"
                              }`}
                            >
                              {s.done && <Check className="size-2.5" />}
                            </span>
                            <span className={s.done ? "line-through text-[var(--text-secondary)]" : ""}>
                              {s.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          )}

          {/* TAB 3: DUMP NOTES */}
          {screenTab === "dump" && (
            !activeBuddy.sharing_settings.dump ? (
              <div className="rounded-3xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
                {activeBuddy.display_name} isn&apos;t sharing their Dump notes right now.
              </div>
            ) : (activeBuddy.shared_data.dumpNotes ?? []).length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
                No notes shared yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
                {activeBuddy.shared_data.dumpNotes.map((note) => (
                  <div
                    key={note.id}
                    className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-semibold">{note.title}</h3>
                      <span className="shrink-0 rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium capitalize text-[var(--text-secondary)]">
                        {note.folder === "pinned" ? "Pinned" : "Note"}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-xs leading-relaxed text-[var(--text-secondary)]">
                      {note.content}
                    </p>
                  </div>
                ))}
              </div>
            )
          )}

          {/* TAB 4: MOODBOARD / VISION */}
          {screenTab === "vision" && (
            !activeBuddy.sharing_settings.vision ? (
              <div className="rounded-3xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
                {activeBuddy.display_name} isn&apos;t sharing their Moodboard right now.
              </div>
            ) : (activeBuddy.shared_data.visionCards ?? []).length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
                No moodboard cards shared yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {activeBuddy.shared_data.visionCards.map((card) => (
                  <div
                    key={card.id}
                    className="overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                  >
                    {card.image && (
                      <div className="h-36 w-full overflow-hidden bg-[var(--bg-canvas)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={card.image}
                          alt={card.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="p-4 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`size-2 rounded-full ${COLOR_DOT[card.color]}`} />
                        <h3 className="text-sm font-semibold">{card.title}</h3>
                      </div>
                      {card.note && (
                        <p className="text-xs text-[var(--text-secondary)]">{card.note}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {/* TAB 5: CHEERS & REACTIONS */}
          {screenTab === "cheers" && (
            <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Heart className="size-4 text-[var(--accent-terracotta)]" />
                  <h2 className="text-base font-semibold">
                    Cheers &amp; Reactions with {activeBuddy.display_name}
                  </h2>
                </div>
                {sentToast && (
                  <span className="text-xs font-medium text-[var(--accent-sage)]">{sentToast}</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {EMOJI_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => void sendReaction(activeBuddy.user_id, emoji, "celebrate")}
                    className="btn-tactile flex size-10 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-lg hover:bg-[var(--bg-subtle)]"
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {PREFILLED_CHEERS.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => void sendReaction(activeBuddy.user_id, phrase, "kudos")}
                    className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
                  >
                    {phrase}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendReaction(activeBuddy.user_id, commentDraft, "check_in");
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  placeholder={`Write a quick note to ${activeBuddy.display_name}...`}
                  className="h-10 min-w-0 flex-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-xs focus:border-[var(--text-primary)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!commentDraft.trim()}
                  className="btn-tactile inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-5 text-xs font-medium text-[var(--bg-canvas)] disabled:opacity-45"
                >
                  <Send className="size-3.5" />
                  <span>Send</span>
                </button>
              </form>

              <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  <Sparkles className="size-3.5 text-[var(--accent-ochre)]" />
                  <span>Conversation</span>
                </div>
                {buddyThread.length === 0 ? (
                  <p className="py-4 text-xs text-[var(--text-secondary)]">
                    No cheers yet — tap an emoji or prefilled text above!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {buddyThread.map((n) => (
                      <div
                        key={n.id}
                        className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs ${
                          n.is_mine
                            ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                            : "border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                        }`}
                      >
                        <span className="min-w-0 break-words">
                          <strong className="font-semibold">{n.from_name}:</strong> {n.message}
                        </span>
                        <span className="shrink-0 text-[11px] text-[var(--text-secondary)] tabular-nums">
                          {formatRelativeTime(n.created_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
