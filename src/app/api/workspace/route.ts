import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured.", localOnly: true },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("workspaces")
    .select("state, updated_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    state: data?.state ?? null,
    updatedAt: data?.updated_at ?? null,
  });
}

export async function PUT(req: NextRequest) {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured.", localOnly: true },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { state?: unknown; baseUpdatedAt?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const state = body?.state;
  if (!state || typeof state !== "object" || Array.isArray(state)) {
    return NextResponse.json({ error: "Invalid workspace state." }, { status: 400 });
  }
  // The cloud version this device last saw. null = it has never seen a cloud copy.
  const baseUpdatedAt = typeof body.baseUpdatedAt === "string" ? body.baseUpdatedAt : null;
  const updatedAt = new Date().toISOString();

  // Write only if the cloud copy is still the one this device based its edits on.
  // Otherwise answer 409 with the newer copy, so the device merges instead of overwriting.
  if (baseUpdatedAt) {
    const { data: updated, error } = await supabase
      .from("workspaces")
      .update({ state, updated_at: updatedAt })
      .eq("user_id", user.id)
      .eq("updated_at", baseUpdatedAt)
      .select("updated_at");
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (updated && updated.length > 0) {
      return NextResponse.json({ ok: true, updatedAt: updated[0].updated_at });
    }
  } else {
    const { data: inserted, error } = await supabase
      .from("workspaces")
      .insert({ user_id: user.id, state, updated_at: updatedAt })
      .select("updated_at")
      .maybeSingle();
    if (!error && inserted) {
      return NextResponse.json({ ok: true, updatedAt: inserted.updated_at });
    }
    // 23505 = a cloud copy already exists: fall through to the conflict answer
    if (error && error.code !== "23505") {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  const { data: current, error: readError } = await supabase
    .from("workspaces")
    .select("state, updated_at")
    .eq("user_id", user.id)
    .maybeSingle();
  if (readError) {
    return NextResponse.json({ error: readError.message }, { status: 500 });
  }
  if (!current) {
    // The row was deleted since this device last synced: write a fresh copy
    const { data: inserted, error } = await supabase
      .from("workspaces")
      .insert({ user_id: user.id, state, updated_at: updatedAt })
      .select("updated_at")
      .single();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, updatedAt: inserted.updated_at });
  }
  return NextResponse.json(
    { conflict: true, state: current.state, updatedAt: current.updated_at },
    { status: 409 }
  );
}
