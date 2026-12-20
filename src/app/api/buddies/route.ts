import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getSupabaseServerClient } from "@/lib/supabase/server";

function generateBuddyCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "UNT-";
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

async function ensureBuddyProfile(supabase: SupabaseClient, user: User) {
  const { data: existing, error: selectError } = await supabase
    .from("buddy_profiles")
    .select(
      "user_id, display_name, buddy_code, tasks_done_today, priorities_done_today, priorities_total_today, active_days_week, energy_level, day_closed_today, updated_at"
    )
    .eq("user_id", user.id)
    .maybeSingle();

  if (selectError) {
    return { profile: null, error: selectError };
  }
  if (existing) {
    return { profile: existing, error: null };
  }

  const displayName =
    (user.user_metadata?.name as string) ||
    (user.user_metadata?.full_name as string) ||
    user.email?.split("@")[0] ||
    "Friend";

  const { data: inserted, error: insertError } = await supabase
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
    .select(
      "user_id, display_name, buddy_code, tasks_done_today, priorities_done_today, priorities_total_today, active_days_week, energy_level, day_closed_today, updated_at"
    )
    .single();

  return { profile: inserted, error: insertError };
}

export async function GET() {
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

  const isMissingSchemaError = (err?: { code?: string; message?: string } | null) =>
    Boolean(
      err &&
        (err.code === "42P01" ||
          err.code === "42883" ||
          err.code === "PGRST202" ||
          err.code === "PGRST205" ||
          err.message?.toLowerCase().includes("schema cache") ||
          err.message?.toLowerCase().includes("does not exist"))
    );

  const { profile, error: profileError } = await ensureBuddyProfile(supabase, user);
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

  let peerProfiles: Record<
    string,
    {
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
  > = {};

  if (peerIds.length > 0) {
    const { data: peers } = await supabase
      .from("buddy_profiles")
      .select(
        "user_id, display_name, buddy_code, tasks_done_today, priorities_done_today, priorities_total_today, active_days_week, energy_level, day_closed_today, updated_at"
      )
      .in("user_id", peerIds);

    peerProfiles = Object.fromEntries((peers ?? []).map((p) => [p.user_id, p]));
  }

  const buddies = (links ?? [])
    .filter((l) => l.status === "accepted")
    .map((l) => {
      const peerId = l.requester_id === user.id ? l.addressee_id : l.requester_id;
      const peer = peerProfiles[peerId];
      if (!peer) return null;
      return {
        buddyId: l.id,
        connectedAt: l.updated_at,
        ...peer,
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

  const { data: nudges } = await supabase
    .from("buddy_nudges")
    .select("id, from_user_id, to_user_id, kind, message, created_at")
    .eq("to_user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(10);

  const recentNudges = (nudges ?? []).map((n) => ({
    ...n,
    from_name: peerProfiles[n.from_user_id]?.display_name ?? "Buddy",
  }));

  return NextResponse.json({
    profile,
    buddies,
    incomingRequests,
    outgoingRequests,
    recentNudges,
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

  await ensureBuddyProfile(supabase, user);
  const action = String(body.action ?? "");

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
      const missing =
        findError.code === "42883" ||
        findError.code === "PGRST202" ||
        findError.message?.toLowerCase().includes("schema cache");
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

    // Check existing relationship in either direction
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
        // Mutual request: auto-accept!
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
    const message = String(body.message ?? "Cheering you on today!").trim().slice(0, 140);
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
