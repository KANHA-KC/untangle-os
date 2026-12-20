import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

function generateBuddyCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "UNT-";
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function POST(req: NextRequest) {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Cloud sync not configured." }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const displayName =
    String(body.displayName ?? "").trim().slice(0, 60) ||
    (user.user_metadata?.name as string) ||
    user.email?.split("@")[0] ||
    "Friend";

  const clampInt = (val: unknown, min: number, max: number) =>
    Math.min(max, Math.max(min, Math.round(Number(val) || 0)));

  const nowIso = new Date().toISOString();
  const todayDate = nowIso.slice(0, 10);

  const stats = {
    display_name: displayName,
    tasks_done_today: clampInt(body.tasksDoneToday, 0, 200),
    priorities_done_today: clampInt(body.prioritiesDoneToday, 0, 50),
    priorities_total_today: clampInt(body.prioritiesTotalToday, 0, 50),
    active_days_week: clampInt(body.activeDaysWeek, 0, 7),
    energy_level: clampInt(body.energyLevel, 0, 100),
    day_closed_today: Boolean(body.dayClosedToday),
    updated_at: nowIso,
  };

  const sharedData =
    body.sharedData && typeof body.sharedData === "object" && !Array.isArray(body.sharedData)
      ? body.sharedData
      : null;

  // Try updating with full presence + shared_data columns, falling back if schema hasn't been re-run yet
  const fullUpdate = sharedData
    ? { ...stats, last_seen_at: nowIso, shared_data: sharedData }
    : { ...stats, last_seen_at: nowIso };

  let updateRes = await supabase
    .from("buddy_profiles")
    .update(fullUpdate)
    .eq("user_id", user.id)
    .select("user_id")
    .maybeSingle();

  if (updateRes.error && updateRes.error.message?.toLowerCase().includes("column")) {
    updateRes = await supabase
      .from("buddy_profiles")
      .update({ ...stats, last_seen_at: nowIso })
      .eq("user_id", user.id)
      .select("user_id")
      .maybeSingle();
  }

  if (updateRes.error && updateRes.error.message?.toLowerCase().includes("column")) {
    updateRes = await supabase
      .from("buddy_profiles")
      .update(stats)
      .eq("user_id", user.id)
      .select("user_id")
      .maybeSingle();
  }

  if (updateRes.error) {
    return NextResponse.json({ error: updateRes.error.message }, { status: 500 });
  }

  if (!updateRes.data) {
    const insertPayload = sharedData
      ? {
          user_id: user.id,
          email: (user.email ?? "").toLowerCase(),
          buddy_code: generateBuddyCode(),
          ...stats,
          last_seen_at: nowIso,
          shared_data: sharedData,
        }
      : {
          user_id: user.id,
          email: (user.email ?? "").toLowerCase(),
          buddy_code: generateBuddyCode(),
          ...stats,
          last_seen_at: nowIso,
        };
    let insertRes = await supabase.from("buddy_profiles").insert(insertPayload);
    if (insertRes.error && insertRes.error.message?.toLowerCase().includes("column")) {
      insertRes = await supabase.from("buddy_profiles").insert({
        user_id: user.id,
        email: (user.email ?? "").toLowerCase(),
        buddy_code: generateBuddyCode(),
        ...stats,
      });
    }
    if (insertRes.error) {
      return NextResponse.json({ error: insertRes.error.message }, { status: 500 });
    }
  }

  // Upsert today's daily history snapshot (silently skipped if table hasn't been migrated yet)
  await supabase.from("buddy_daily_history").upsert(
    {
      user_id: user.id,
      day_date: todayDate,
      tasks_done: stats.tasks_done_today,
      priorities_done: stats.priorities_done_today,
      priorities_total: stats.priorities_total_today,
      energy_level: stats.energy_level,
      day_closed: stats.day_closed_today,
      updated_at: nowIso,
    },
    { onConflict: "user_id,day_date" }
  );

  return NextResponse.json({ ok: true });
}
