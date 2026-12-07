import { NextRequest, NextResponse } from "next/server";
import { parseIcsEvents } from "@/lib/icsParser";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawUrl = typeof body?.url === "string" ? body.url.trim() : "";
    const year = typeof body?.year === "number" ? body.year : 2026;
    const month = typeof body?.month === "number" ? body.month : 12;

    if (!rawUrl) {
      return NextResponse.json(
        { error: "Please paste a Google or Outlook .ics calendar URL." },
        { status: 400 }
      );
    }

    // Support webcal:// links by normalizing to https://
    const normalizedUrl = rawUrl.startsWith("webcal://")
      ? "https://" + rawUrl.slice("webcal://".length)
      : rawUrl;

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(normalizedUrl);
    } catch {
      return NextResponse.json(
        { error: "That doesn't look like a valid URL." },
        { status: 400 }
      );
    }

    if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
      return NextResponse.json(
        { error: "Only http(s) and webcal URLs are supported." },
        { status: 400 }
      );
    }

    const res = await fetch(parsedUrl.toString(), {
      headers: { Accept: "text/calendar, text/plain, */*" },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        {
          error: `Calendar feed returned HTTP ${res.status}. Make sure you used the Secret/Public iCal (.ics) link.`,
        },
        { status: 502 }
      );
    }

    const icsText = await res.text();
    if (!icsText.includes("BEGIN:VCALENDAR")) {
      return NextResponse.json(
        {
          error:
            "This link did not return an iCalendar (.ics) feed. Check your Google/Outlook iCal URL.",
        },
        { status: 422 }
      );
    }

    const events = parseIcsEvents(icsText, year, month);
    return NextResponse.json({ events, totalFound: events.length });
  } catch {
    return NextResponse.json(
      { error: "Could not reach that calendar feed. Try uploading an .ics file instead." },
      { status: 500 }
    );
  }
}
