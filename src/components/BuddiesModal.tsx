"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  RefreshCw,
  Send,
  Sparkles,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";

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
}

interface BuddyItem extends BuddyProfile {
  buddyId: string;
  connectedAt: string;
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
  from_name: string;
  kind: "kudos" | "check_in" | "celebrate";
  message: string;
  created_at: string;
}

interface BuddiesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BuddiesModal({ isOpen, onClose }: BuddiesModalProps) {
  const { user } = useUntangle();
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<BuddyProfile | null>(null);
  const [buddies, setBuddies] = useState<BuddyItem[]>([]);
  const [incoming, setIncoming] = useState<BuddyRequest[]>([]);
  const [outgoing, setOutgoing] = useState<BuddyRequest[]>([]);
  const [nudges, setNudges] = useState<BuddyNudge[]>([]);
  const [inviteQuery, setInviteQuery] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [needsSchema, setNeedsSchema] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sentBuddyId, setSentBuddyId] = useState<string | null>(null);

  const loadBuddies = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/buddies");
      const data = await res.json();
      if (!res.ok) {
        if (data?.needsSchema) setNeedsSchema(true);
        setErrorMsg(data?.error || "Could not load buddies.");
        return;
      }
      setNeedsSchema(false);
      setProfile(data.profile ?? null);
      setBuddies(data.buddies ?? []);
      setIncoming(data.incomingRequests ?? []);
      setOutgoing(data.outgoingRequests ?? []);
      setNudges(data.recentNudges ?? []);
    } catch {
      setErrorMsg("Could not reach the server. Try again.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!isOpen) return;
    const init = setTimeout(() => {
      void loadBuddies();
    }, 0);
    const timer = setInterval(() => {
      void loadBuddies();
    }, 20000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(init);
      clearInterval(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, loadBuddies, onClose]);

  if (!isOpen) return null;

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
    void loadBuddies();
  };

  const handleRespond = async (buddyId: string, accept: boolean) => {
    setErrorMsg("");
    setStatusMsg("");
    const res = await fetch("/api/buddies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "respond", buddyId, accept }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data?.error || "Action failed.");
      return;
    }
    setStatusMsg(data?.message || (accept ? "Accepted!" : "Declined."));
    void loadBuddies();
  };

  const handleRemove = async (buddyId: string) => {
    setErrorMsg("");
    const res = await fetch("/api/buddies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "remove", buddyId }),
    });
    if (res.ok) void loadBuddies();
  };

  const handleSendCheer = async (buddy: BuddyItem) => {
    const res = await fetch("/api/buddies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "nudge",
        toUserId: buddy.user_id,
        kind: buddy.day_closed_today ? "celebrate" : "kudos",
        message: buddy.day_closed_today
          ? "Awesome job closing your day!"
          : "Cheering you on today!",
      }),
    });
    if (res.ok) {
      setSentBuddyId(buddy.user_id);
      setTimeout(() => setSentBuddyId(null), 2000);
    }
  };

  return (
    <div
      className="animate-overlay-in fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-panel-in max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Accountability Buddies"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-full bg-[var(--accent-lime)] text-[var(--on-accent)]">
              <Users className="size-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold tracking-tight">Buddies</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Share gentle progress with other Untangle users — no private task text shared.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {user && (
              <button
                type="button"
                onClick={() => void loadBuddies()}
                disabled={loading}
                aria-label="Refresh buddies"
                className="btn-tactile flex size-8 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Buddies"
              className="btn-tactile flex size-8 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {!user ? (
          <div className="mt-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6 text-center space-y-3">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Log in to connect with buddies
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Buddies sync live across devices through your Untangle account.
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <Link
                href="/login"
                onClick={onClose}
                className="btn-tactile rounded-full bg-[var(--text-primary)] px-5 py-2 text-xs font-medium text-[var(--bg-canvas)]"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                onClick={onClose}
                className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-2 text-xs font-medium text-[var(--text-primary)]"
              >
                Create account
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {needsSchema && (
              <div className="rounded-2xl border border-[var(--accent-terracotta)]/40 bg-[var(--accent-terracotta)]/10 p-3 text-xs text-[var(--text-primary)]">
                Run the updated <code className="font-mono">supabase/schema.sql</code> in your
                Supabase SQL Editor to enable the live Buddy tables.
              </div>
            )}

            {/* Your Buddy Code */}
            {profile && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3">
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                    Your buddy code
                  </div>
                  <div className="mt-0.5 font-mono text-sm font-semibold tracking-wide text-[var(--text-primary)]">
                    {profile.buddy_code}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  {copied ? (
                    <>
                      <Check className="size-3.5 text-[var(--accent-sage)]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Add Buddy Form */}
            <form onSubmit={handleInvite} className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--text-primary)]">
                Add a buddy
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inviteQuery}
                  onChange={(e) => setInviteQuery(e.target.value)}
                  placeholder="Friend's email or UNT-XXXXXX code"
                  className="h-9 min-w-0 flex-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--text-primary)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!inviteQuery.trim()}
                  className="btn-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 text-xs font-medium text-[var(--bg-canvas)] disabled:opacity-45"
                >
                  <UserPlus className="size-3.5" />
                  <span>Add</span>
                </button>
              </div>
              {statusMsg && (
                <p className="text-xs font-medium text-[var(--accent-sage)]">{statusMsg}</p>
              )}
              {errorMsg && (
                <p className="text-xs font-medium text-[var(--accent-terracotta)]">{errorMsg}</p>
              )}
            </form>

            {/* Incoming Requests */}
            {incoming.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Requests ({incoming.length})
                </h3>
                <div className="space-y-2">
                  {incoming.map((req) => (
                    <div
                      key={req.buddyId}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[var(--text-primary)]">
                          {req.display_name}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                          {req.buddy_code}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleRespond(req.buddyId, true)}
                          className="btn-tactile rounded-full bg-[var(--accent-sage)] px-3 py-1 text-xs font-medium text-[var(--on-sage)]"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRespond(req.buddyId, false)}
                          className="btn-tactile rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-xs text-[var(--text-secondary)]"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Accepted Buddies */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Your Buddies ({buddies.length})
              </h3>
              {buddies.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 p-4 text-center text-xs text-[var(--text-secondary)]">
                  No buddies yet. Share your code or add a friend above.
                </div>
              ) : (
                <div className="space-y-2">
                  {buddies.map((b) => (
                    <div
                      key={b.buddyId}
                      className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                              {b.display_name}
                            </span>
                            {b.day_closed_today && (
                              <span className="rounded-full bg-[var(--accent-sage)]/15 px-2 py-0.5 text-[10px] font-medium text-[var(--accent-sage)]">
                                Day closed
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
                            <span>{b.tasks_done_today} tasks today</span>
                            <span>
                              {b.priorities_done_today}/{b.priorities_total_today} priorities
                            </span>
                            <span>{b.active_days_week}/7 days</span>
                            <span>{b.energy_level}% energy</span>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleSendCheer(b)}
                            className="btn-tactile inline-flex items-center gap-1 rounded-full bg-[var(--text-primary)] px-3 py-1 text-[11px] font-medium text-[var(--bg-canvas)]"
                          >
                            {sentBuddyId === b.user_id ? (
                              <>
                                <Check className="size-3" />
                                <span>Sent</span>
                              </>
                            ) : (
                              <>
                                <Send className="size-3" />
                                <span>Cheer</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRemove(b.buddyId)}
                            aria-label={`Remove ${b.display_name}`}
                            className="btn-tactile rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent-terracotta)]"
                          >
                            <UserMinus className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Outgoing Pending */}
            {outgoing.length > 0 && (
              <div className="space-y-1.5">
                <h3 className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                  Pending sent ({outgoing.length})
                </h3>
                {outgoing.map((req) => (
                  <div
                    key={req.buddyId}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/50 px-3 py-2 text-xs"
                  >
                    <span className="truncate text-[var(--text-secondary)]">
                      {req.display_name} ({req.buddy_code})
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleRemove(req.buddyId)}
                      className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent-terracotta)]"
                    >
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Recent Cheers / Nudges */}
            {nudges.length > 0 && (
              <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <Sparkles className="size-3.5 text-[var(--accent-ochre)]" />
                  <span>Recent Cheers</span>
                </h3>
                <div className="space-y-1.5">
                  {nudges.slice(0, 5).map((n) => (
                    <div
                      key={n.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                    >
                      <span className="min-w-0 truncate">
                        <strong className="font-semibold">{n.from_name}:</strong> {n.message}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
