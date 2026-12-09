import { NextRequest, NextResponse } from "next/server";
import { parseIcsEvents } from "@/lib/icsParser";

function isBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }
  if (/^(127\.|10\.|192\.168\.|169\.254\.)/.test(host)) return true;
  const match172 = host.match(/^172\.(\d+)\./);
  if (match172 && Number(match172[1]) >= 16 && Number(match172[1]) <= 31) return true;
  if (/^(fc|fd|fe80:)/i.test(host)) return true;
  return false;
}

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

    if (isBlockedHost(parsedUrl.hostname)) {
      return NextResponse.json(
        { error: "Private or local network calendar URLs are not allowed." },
        { status: 400 }
      );
    }

    const res = await fetch(parsedUrl.toString(), {
      headers: { Accept: "text/calendar, text/plain, */*" },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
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
