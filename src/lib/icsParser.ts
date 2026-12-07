export interface ParsedIcsEvent {
  title: string;
  dayOfMonth: number;
}

/**
 * Unfold RFC 5545 folded lines (CRLF/LF followed by a single space or tab)
 * and parse VEVENTs for the requested year & 1-based month.
 */
export function parseIcsEvents(
  rawIcs: string,
  targetYear = 2026,
  targetMonth = 12
): ParsedIcsEvent[] {
  const unfolded = rawIcs
    .replace(/\r\n[ \t]/g, "")
    .replace(/\n[ \t]/g, "");

  const lines = unfolded.split(/\r?\n/);
  const events: ParsedIcsEvent[] = [];

  let inEvent = false;
  let summary = "";
  let dtStart = "";

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      inEvent = true;
      summary = "";
      dtStart = "";
      continue;
    }

    if (line === "END:VEVENT") {
      if (inEvent && summary && dtStart) {
        const match = dtStart.match(/^(\d{4})(\d{2})(\d{2})/);
        if (match) {
          const year = Number(match[1]);
          const month = Number(match[2]);
          const day = Number(match[3]);
          if (year === targetYear && month === targetMonth && day >= 1 && day <= 31) {
            events.push({ title: summary, dayOfMonth: day });
          }
        }
      }
      inEvent = false;
      continue;
    }

    if (!inEvent) continue;

    if (line.startsWith("SUMMARY")) {
      const idx = line.indexOf(":");
      if (idx !== -1) {
        summary = line
          .slice(idx + 1)
          .replace(/\\n/g, " ")
          .replace(/\\,/g, ",")
          .replace(/\\;/g, ";")
          .replace(/\\\\/g, "\\")
          .trim();
      }
    } else if (line.startsWith("DTSTART")) {
      const idx = line.indexOf(":");
      if (idx !== -1) {
        dtStart = line.slice(idx + 1).trim();
      }
    }
  }

  return events;
}
