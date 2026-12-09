import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const DATA_DIR = path.join(process.cwd(), ".data");
const EVENTS_FILE = path.join(DATA_DIR, "analytics.ndjson");

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const event = typeof body?.event === "string" ? body.event.slice(0, 64) : "";
    const properties =
      body?.properties && typeof body.properties === "object" ? body.properties : {};
    const eventPath = typeof body?.path === "string" ? body.path.slice(0, 128) : "/";

    if (!event) {
      return NextResponse.json({ error: "Missing event name" }, { status: 400 });
    }

    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { error } = await supabase.from("analytics_events").insert({
        user_id: user?.id ?? null,
        event_name: event,
        properties,
        path: eventPath,
      });
      if (!error) {
        return NextResponse.json({ ok: true });
      }
    }

    // Local NDJSON fallback when Supabase table isn't created yet
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.appendFile(
        EVENTS_FILE,
        JSON.stringify({ event, properties, path: eventPath, ts: new Date().toISOString() }) + "\n",
        "utf8"
      );
    } catch {
      // ignore on read-only FS
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
