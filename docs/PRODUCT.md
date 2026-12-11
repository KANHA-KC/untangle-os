# Product

## Vision
Untangle is a calm daily desk for overwhelmed people aged 18–25. When the day feels like a pile of half-remembered things and energy is low, it shows the 1–3 things that matter today and helps finish them, so the day ends with "I did enough", not "I am behind". (Job statement: docs/CUSTOMER.md.)

## MVP Definition
- **Type:** web app / PWA, local-first (works as a guest in one browser; optional account syncs through Supabase).
- **Scope:** Today (top tasks, add bar, schedule, energy, end of day), Ritual (habits), Path (projects), Dump (notes), optional Calendar and Packs.
- **Deliberately excludes:** notifications and streak pressure, social features, fake urgency, any claim we cannot prove (see docs/POSITIONING.md, Phase 7).

## Outcome Roadmap
Phase 9 review (steve-jobs-design-review + hooked-ux), 2026-12-11. Verdict: **NOT DONE, 6/10** → after the shipped fixes the open rows are below.

**The One Thing:** show the 1–3 things that matter today and help you finish them.
**Steps to value (new user):** 3 — write a task → Next → Go to Today (+1 tap for the first win).

| Outcome / problem | Job served | Priority | Status |
|---|---|---|---|
| "Write 1 thing for tomorrow" never came back tomorrow (saved, then hidden when the date changed) | Practical + feelings: start tomorrow without re-thinking | P0 | done 2026-12-11 — next day Today shows "From last night: …" with "Make it a top task" (or "Add to today" when 3 top tasks exist) and "Remove"; verified both paths |
| Default black 404 with no way back; no error page | Feelings: calm, never lost | P1 | done 2026-12-11 — branded `not-found.tsx` (404 status, "Go to Today") and `error.tsx` ("Your tasks are safe on this device", Try again / Go to Today); 404 verified, error page not triggered live |
| Skeleton waits forever if the app's JavaScript fails to load | Practical: always know what to do | P1 | done 2026-12-11 — CSS-only note after 10 s: "Still loading. Check your internet connection, then reload." (works with no JS; verified) |
| Setup name placeholder "Alex" read as a pre-filled name | Practical | P3 | done 2026-12-11 — "Your first name" |
| Cut: mood picker on Today (unused single value, never reset, showed yesterday's mood as today's) | Focus | P2 | done 2026-12-11 — card removed; stored data left in place, harmless |
| Cut proposed, declined by user: Note card on Today (third way to write a note) | Focus | — | kept (user decision 2026-12-11) |
| Cut proposed, declined by user: staged waits (setup 1.8 s "Sorting your tasks…", Start over 1.3 s, 4-click logo lock 4.5 s) | Speed / honesty | — | kept (user decision 2026-12-11) |
| Landing page calls the app "Workspace" and "Desk" | Clarity across touchpoints | P3 | backlog (landing page was out of scope for improve-app; route to improve-website) |
| Load non-Today tabs on demand (~30 KB gz) | Speed | P3 | backlog (Phase 8 S3) |
| Measure on a real mid-range phone and real iPhone safe areas | Practical on phone | P1 | open — needs a device |

## Opportunity Solution Tree Notes
- Daily-use (Little Hire) is the leak (Phase 1). The carried-over tomorrow note is the first feature that connects one day to the next without a notification.

## Hook Model
Trigger → Action → Variable reward → Investment, scored 2026-12-11 (hooked-ux). Manipulation Matrix: **Facilitator** (helps the user; the maker would use it).

| Phase | Today | Score (0–2) |
|---|---|---|
| Trigger | Internal: the "pile of half-remembered things" feeling. No external triggers on purpose (no push, no streak guilt) | 1 |
| Action | Tick a top task or type in the add bar: 1 tap / 1 line | 2 |
| Reward | Thread straightens when top tasks are done; active days; mostly predictable, which fits a calm app | 1 |
| Investment | Tasks, notes, end-of-day note. Before: the tomorrow note was lost. Now it loads the next morning | 0 → 2 |

Score 4/8 → **6/8 (8/10)** after the fix. Weakest phase now: trigger. Do not add pressure-based triggers; if an external trigger is ever added, make it opt-in and calm (for example, an evening "End your day" reminder the user turns on).

## Activation & Retention Plan
| Friction / moment | Fix | Owner | Status |
|---|---|---|---|
| Next morning: nothing from last night carries over | Show "From last night" note with one-tap add | — | done |
| Measure: share of users who write a tomorrow note and then add it the next day | `capture_created` with `source: carried_note` | — | tracking live |

## Discovery Cadence
Not set. No user interviews yet (evidence so far is the audits). Suggested: 3 short calls a week with 18–25 users who used Today on 3+ days.
