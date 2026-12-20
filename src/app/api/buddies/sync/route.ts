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

  const stats = {
    display_name: displayName,
    tasks_done_today: clampInt(body.tasksDoneToday, 0, 200),
    priorities_done_today: clampInt(body.prioritiesDoneToday, 0, 50),
    priorities_total_today: clampInt(body.prioritiesTotalToday, 0, 50),
    active_days_week: clampInt(body.activeDaysWeek, 0, 7),
    energy_level: clampInt(body.energyLevel, 0, 100),
    day_closed_today: Boolean(body.dayClosedToday),
    updated_at: new Date().toISOString(),
  };

  // Update existing profile (preserving buddy_code) or insert a new one
  const { data: updated, error: updateError } = await supabase
    .from("buddy_profiles")
    .update(stats)
    .eq("user_id", user.id)
    .select("user_id")
    .maybeSingle();

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  if (!updated) {
    const { error: insertError } = await supabase.from("buddy_profiles").insert({
      user_id: user.id,
      email: (user.email ?? "").toLowerCase(),
      buddy_code: generateBuddyCode(),
      ...stats,
    });
    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true });
}
