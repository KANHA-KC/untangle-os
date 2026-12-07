import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";

export interface WaitlistEntry {
  id: string;
  email: string;
  segment: string;
  wtpTier: string;
  referredBy?: string;
  referralCode: string;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const WAITLIST_FILE = path.join(DATA_DIR, "waitlist.json");

// Fallback in-memory store if filesystem is read-only (e.g., some serverless runtimes)
let memoryStore: WaitlistEntry[] = [];

async function readEntries(): Promise<WaitlistEntry[]> {
  try {
    const raw = await fs.readFile(WAITLIST_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return memoryStore;
  }
}

async function writeEntries(entries: WaitlistEntry[]): Promise<void> {
  memoryStore = entries;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(WAITLIST_FILE, JSON.stringify(entries, null, 2), "utf8");
  } catch {
    // Keep memoryStore as fallback
  }
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function GET() {
  const entries = await readEntries();
  return NextResponse.json({
    totalSignups: entries.length,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const segment = typeof body?.segment === "string" ? body.segment.trim() : "college-early-career";
    const wtpTier = typeof body?.wtpTier === "string" ? body.wtpTier.trim() : "4-mo";
    const referredBy = typeof body?.referredBy === "string" ? body.referredBy.trim() : undefined;

    if (!email || !isValidEmail(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const entries = await readEntries();
    const existing = entries.find((e) => e.email === email);
    if (existing) {
      return NextResponse.json({
        alreadyRegistered: true,
        referralCode: existing.referralCode,
        totalSignups: entries.length,
        message: "You are already on the Founding Beta waitlist.",
      });
    }

    const referralCode = crypto.createHash("sha256").update(email + Date.now()).digest("hex").slice(0, 8);
    const entry: WaitlistEntry = {
      id: crypto.randomUUID(),
      email,
      segment,
      wtpTier,
      referredBy: referredBy || undefined,
      referralCode,
      createdAt: new Date().toISOString(),
    };

    entries.push(entry);
    await writeEntries(entries);

    return NextResponse.json(
      {
        alreadyRegistered: false,
        referralCode: entry.referralCode,
        totalSignups: entries.length,
        message: "Spot reserved. Welcome to the Untangle OS Founding Beta.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to process your request right now." },
      { status: 400 }
    );
  }
}
