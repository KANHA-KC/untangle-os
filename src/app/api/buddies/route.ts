import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const BASE_PROFILE_COLS =
  "user_id, display_name, buddy_code, tasks_done_today, priorities_done_today, priorities_total_today, active_days_week, energy_level, day_closed_today, updated_at";
const FULL_PROFILE_COLS = `${BASE_PROFILE_COLS}, last_seen_at, watching_user_id, shared_data, sharing_settings`;

function generateBuddyCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "UNT-";
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function isMissingSchemaError(err?: { code?: string; message?: string } | null) {
  return Boolean(
    err &&
      (err.code === "42P01" ||
        err.code === "42883" ||
        err.code === "PGRST202" ||
        err.code === "PGRST205" ||
        err.message?.toLowerCase().includes("schema cache") ||
        err.message?.toLowerCase().includes("does not exist"))
  );
}

interface BuddyProfileRow {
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
  watching_user_id?: string | null;
  shared_data?: Record<string, unknown> | null;
  sharing_settings?: { today?: boolean; paths?: boolean; dump?: boolean; vision?: boolean } | null;
}

interface HistoryRow {
  user_id: string;
  day_date: string;
  tasks_done: number;
  priorities_done: number;
  priorities_total: number;
  energy_level: number;
  day_closed: boolean;
}

async function ensureBuddyProfile(supabase: SupabaseClient, user: User) {
  let res = await supabase
    .from("buddy_profiles")
    .select(FULL_PROFILE_COLS)
    .eq("user_id", user.id)
    .maybeSingle();

  let hasPresenceCols = true;
  if (res.error && res.error.message?.toLowerCase().includes("column")) {
    hasPresenceCols = false;
    res = await supabase
      .from("buddy_profiles")
      .select(BASE_PROFILE_COLS)
      .eq("user_id", user.id)
      .maybeSingle();
  }

  if (res.error) return { profile: null, error: res.error, hasPresenceCols };
  if (res.data) {
    return {
      profile: res.data as unknown as BuddyProfileRow,
      error: null,
      hasPresenceCols,
    };
  }

  const displayName =
    (user.user_metadata?.name as string) ||
    (user.user_metadata?.full_name as string) ||
    user.email?.split("@")[0] ||
    "Friend";

  const inserted = await supabase
    .from("buddy_profiles")
    .upsert(
      {
        user_id: user.id,
        display_name: displayName,
        email: (user.email ?? "").toLowerCase(),
        buddy_code: generateBuddyCode(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    )
    .select(BASE_PROFILE_COLS)
    .single();

  return {
    profile: inserted.data as unknown as BuddyProfileRow | null,
    error: inserted.error,
    hasPresenceCols,
  };
}

export async function GET(req: NextRequest) {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Cloud sync is not configured.", localOnly: true },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Please log in to use Buddies." }, { status: 401 });
  }

  const { profile, error: profileError, hasPresenceCols } = await ensureBuddyProfile(
    supabase,
    user
  );
  if (profileError || !profile) {
    const missing = isMissingSchemaError(profileError);
    return NextResponse.json(
      {
        error: missing
          ? "Buddies isn't set up in your Supabase database yet. Run supabase/schema.sql in Supabase Dashboard → SQL Editor."
          : profileError?.message || "Could not load buddy profile.",
        needsSchema: missing,
      },
      { status: missing ? 503 : 500 }
    );
  }

  // Update live presence & optional watching_user_id on GET
  const watchingParam = req.nextUrl.searchParams.get("watching");
  if (hasPresenceCols) {
    const presenceUpdate: Record<string, unknown> = {
      last_seen_at: new Date().toISOString(),
    };
    if (watchingParam !== null) {
      presenceUpdate.watching_user_id = watchingParam || null;
    }
    await supabase.from("buddy_profiles").update(presenceUpdate).eq("user_id", user.id);
  }

  const { data: links, error: linksError } = await supabase
    .from("buddies")
    .select("id, requester_id, addressee_id, status, created_at, updated_at")
    .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
    .order("updated_at", { ascending: false });

  if (linksError) {
    return NextResponse.json({ error: linksError.message }, { status: 500 });
  }

  const peerIds = Array.from(
    new Set(
      (links ?? []).map((l) => (l.requester_id === user.id ? l.addressee_id : l.requester_id))
    )
  );

  let peerProfiles: Record<string, BuddyProfileRow> = {};
  if (peerIds.length > 0) {
    const peersRes = await supabase
      .from("buddy_profiles")
      .select(hasPresenceCols ? FULL_PROFILE_COLS : BASE_PROFILE_COLS)
      .in("user_id", peerIds);
    const rows = (peersRes.data ?? []) as unknown as BuddyProfileRow[];
    peerProfiles = Object.fromEntries(rows.map((p) => [p.user_id, p]));
  }

  // Load up to 14 days of history per accepted buddy
  const acceptedPeerIds = (links ?? [])
    .filter((l) => l.status === "accepted")
    .map((l) => (l.requester_id === user.id ? l.addressee_id : l.requester_id));

  const historyByUser: Record<string, HistoryRow[]> = {};
  let hasHistoryTable = true;
  if (acceptedPeerIds.length > 0) {
    const since = new Date();
    since.setDate(since.getDate() - 13);
    const sinceIso = since.toISOString().slice(0, 10);

    const histRes = await supabase
      .from("buddy_daily_history")
      .select("user_id, day_date, tasks_done, priorities_done, priorities_total, energy_level, day_closed")
      .in("user_id", [...acceptedPeerIds, user.id])
      .gte("day_date", sinceIso)
      .order("day_date", { ascending: false });

    if (histRes.error) {
      hasHistoryTable = false;
    } else {
      for (const row of (histRes.data ?? []) as HistoryRow[]) {
        if (!historyByUser[row.user_id]) historyByUser[row.user_id] = [];
        historyByUser[row.user_id].push(row);
      }
    }
  }

  const nowMs = Date.now();
  const ONLINE_WINDOW_MS = 75_000;
  const WATCHING_WINDOW_MS = 45_000;

  const buddies = (links ?? [])
    .filter((l) => l.status === "accepted")
    .map((l) => {
      const peerId = l.requester_id === user.id ? l.addressee_id : l.requester_id;
      const peer = peerProfiles[peerId];
      if (!peer) return null;
      const seenIso = peer.last_seen_at ?? peer.updated_at;
      const seenAge = seenIso ? nowMs - Date.parse(seenIso) : Number.POSITIVE_INFINITY;
      const isOnline = seenAge <= ONLINE_WINDOW_MS;
      const isWatchingMe = peer.watching_user_id === user.id && seenAge <= WATCHING_WINDOW_MS;
      const sharing = {
        today: peer.sharing_settings?.today !== false,
        paths: peer.sharing_settings?.paths !== false,
        dump: peer.sharing_settings?.dump !== false,
        vision: peer.sharing_settings?.vision !== false,
      };
      const rawShared =
        typeof peer.shared_data === "string"
          ? (() => {
              try {
                return JSON.parse(peer.shared_data) as Record<string, unknown>;
              } catch {
                return {};
              }
            })()
          : peer.shared_data ?? {};

      return {
        buddyId: l.id,
        connectedAt: l.updated_at,
        ...peer,
        sharing_settings: sharing,
        // Enforce buddy's sharing preferences on the server before returning
        shared_data: {
          tasks: sharing.today ? rawShared.tasks ?? [] : [],
          habits: sharing.today ? rawShared.habits ?? [] : [],
          tracks: sharing.paths ? rawShared.tracks ?? [] : [],
          dumpNotes: sharing.dump ? rawShared.dumpNotes ?? [] : [],
          visionCards: sharing.vision ? rawShared.visionCards ?? [] : [],
          visionWords: sharing.vision ? rawShared.visionWords ?? {} : {},
        },
        is_online: isOnline,
        is_watching_me: isWatchingMe,
        history: historyByUser[peerId] ?? [],
      };
    })
    .filter(Boolean);

  const incomingRequests = (links ?? [])
    .filter((l) => l.status === "pending" && l.addressee_id === user.id)
    .map((l) => {
      const peer = peerProfiles[l.requester_id];
      return {
        buddyId: l.id,
        createdAt: l.created_at,
        user_id: l.requester_id,
        display_name: peer?.display_name ?? "Untangle user",
        buddy_code: peer?.buddy_code ?? "",
      };
    });

  const outgoingRequests = (links ?? [])
    .filter((l) => l.status === "pending" && l.requester_id === user.id)
    .map((l) => {
      const peer = peerProfiles[l.addressee_id];
      return {
        buddyId: l.id,
        createdAt: l.created_at,
        user_id: l.addressee_id,
        display_name: peer?.display_name ?? "Untangle user",
        buddy_code: peer?.buddy_code ?? "",
      };
    });

  // Two-way cheers/reactions feed (sent and received)
  const { data: nudges } = await supabase
    .from("buddy_nudges")
    .select("id, from_user_id, to_user_id, kind, message, created_at")
    .or(`to_user_id.eq.${user.id},from_user_id.eq.${user.id}`)
    .order("created_at", { ascending: false })
    .limit(40);

  const recentNudges = (nudges ?? []).map((n) => ({
    ...n,
    is_mine: n.from_user_id === user.id,
    from_name:
      n.from_user_id === user.id
        ? "You"
        : peerProfiles[n.from_user_id]?.display_name ?? "Buddy",
    to_name:
      n.to_user_id === user.id
        ? "You"
        : peerProfiles[n.to_user_id]?.display_name ?? "Buddy",
  }));

  return NextResponse.json({
    profile,
    myHistory: historyByUser[user.id] ?? [],
    buddies,
    incomingRequests,
    outgoingRequests,
    recentNudges,
    features: {
      presence: hasPresenceCols,
      history: hasHistoryTable,
    },
  });
}

export async function POST(req: NextRequest) {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Cloud sync is not configured.", localOnly: true },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Please log in to use Buddies." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const action = String(body.action ?? "");

  if (action === "presence") {
    const watchingUserId =
      typeof body.watchingUserId === "string" && body.watchingUserId.trim()
        ? body.watchingUserId.trim()
        : null;
    await supabase
      .from("buddy_profiles")
      .update({
        last_seen_at: new Date().toISOString(),
        watching_user_id: watchingUserId,
      })
      .eq("user_id", user.id);
    return NextResponse.json({ ok: true });
  }

  if (action === "sharing") {
    const next =
      body.sharing && typeof body.sharing === "object"
        ? (body.sharing as Record<string, unknown>)
        : {};
    const sharing_settings = {
      today: next.today !== false,
      paths: next.paths !== false,
      dump: next.dump !== false,
      vision: next.vision !== false,
    };
    const { error } = await supabase
      .from("buddy_profiles")
      .update({ sharing_settings, updated_at: new Date().toISOString() })
      .eq("user_id", user.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, sharing_settings });
  }

  await ensureBuddyProfile(supabase, user);

  if (action === "invite") {
    const query = String(body.query ?? "").trim();
    if (!query) {
      return NextResponse.json(
        { error: "Enter a friend's email or buddy code (UNT-XXXXXX)." },
        { status: 400 }
      );
    }

    const { data: matches, error: findError } = await supabase.rpc("find_buddy_target", {
      p_query: query,
    });

    if (findError) {
      const missing = isMissingSchemaError(findError);
      return NextResponse.json(
        {
          error: missing
            ? "Buddies isn't set up in your Supabase database yet. Run supabase/schema.sql in Supabase Dashboard → SQL Editor."
            : findError.message,
          needsSchema: missing,
        },
        { status: missing ? 503 : 500 }
      );
    }

    const target = Array.isArray(matches) ? matches[0] : matches;
    if (!target?.user_id) {
      return NextResponse.json(
        { error: "No Untangle user found with that email or buddy code yet." },
        { status: 404 }
      );
    }

    if (target.user_id === user.id) {
      return NextResponse.json({ error: "You cannot add yourself as a buddy." }, { status: 400 });
    }

    const { data: existing } = await supabase
      .from("buddies")
      .select("id, status, requester_id")
      .or(
        `and(requester_id.eq.${user.id},addressee_id.eq.${target.user_id}),and(requester_id.eq.${target.user_id},addressee_id.eq.${user.id})`
      )
      .maybeSingle();

    if (existing) {
      if (existing.status === "accepted") {
        return NextResponse.json(
          { error: `You and ${target.display_name} are already buddies.` },
          { status: 409 }
        );
      }
      if (existing.requester_id === target.user_id) {
        const { error: acceptErr } = await supabase
          .from("buddies")
          .update({ status: "accepted", updated_at: new Date().toISOString() })
          .eq("id", existing.id);
        if (acceptErr) {
          return NextResponse.json({ error: acceptErr.message }, { status: 500 });
        }
        return NextResponse.json({
          ok: true,
          message: `You and ${target.display_name} are now buddies!`,
        });
      }
      return NextResponse.json(
        { error: `Buddy request to ${target.display_name} is already pending.` },
        { status: 409 }
      );
    }

    const { error: insertError } = await supabase.from("buddies").insert({
      requester_id: user.id,
      addressee_id: target.user_id,
      status: "pending",
    });

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      message: `Sent a buddy request to ${target.display_name}.`,
    });
  }

  if (action === "respond") {
    const buddyId = String(body.buddyId ?? "");
    const accept = Boolean(body.accept);
    if (!buddyId) {
      return NextResponse.json({ error: "Missing buddyId." }, { status: 400 });
    }

    if (accept) {
      const { error } = await supabase
        .from("buddies")
        .update({ status: "accepted", updated_at: new Date().toISOString() })
        .eq("id", buddyId)
        .eq("addressee_id", user.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, message: "Buddy request accepted!" });
    }

    const { error } = await supabase
      .from("buddies")
      .delete()
      .eq("id", buddyId)
      .or(`addressee_id.eq.${user.id},requester_id.eq.${user.id}`);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, message: "Request declined." });
  }

  if (action === "remove") {
    const buddyId = String(body.buddyId ?? "");
    if (!buddyId) {
      return NextResponse.json({ error: "Missing buddyId." }, { status: 400 });
    }

    const { error } = await supabase
      .from("buddies")
      .delete()
      .eq("id", buddyId)
      .or(`addressee_id.eq.${user.id},requester_id.eq.${user.id}`);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, message: "Buddy removed." });
  }

  if (action === "nudge") {
    const toUserId = String(body.toUserId ?? "");
    const kind =
      body.kind === "check_in" || body.kind === "celebrate" ? body.kind : "kudos";
    const message = String(body.message ?? "Cheering you on today!").trim().slice(0, 180);
    if (!toUserId) {
      return NextResponse.json({ error: "Missing buddy recipient." }, { status: 400 });
    }

    const { error } = await supabase.from("buddy_nudges").insert({
      from_user_id: user.id,
      to_user_id: toUserId,
      kind,
      message: message || "Cheering you on today!",
    });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, message: "Sent!" });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
