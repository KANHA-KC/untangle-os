# Design System

## Design Direction
Calm, warm "paper desk": cream canvas, sans greeting (Plus Jakarta Sans), soft cards, terracotta / sage / ochre / slate accents (each accent also means an event type: Priority / Growth / Focus / Life). Signature moment: "Untangle": when the last top task is done, the progress bar draws in as a wavy thread and straightens into one sage line (Phase 5).

## Typography
One family: Plus Jakarta Sans (next/font, system sans fallback). Decided in Phase 4 (2026-12-11).

| Role | Size / weight | Rule |
|---|---|---|
| Greeting / page title | 30–36px, medium, tight leading | One per screen |
| Card heading | 14px semibold | `h2` in every card |
| Top-task title | 16px medium | The most important text on Today: larger than list rows |
| Body / list rows / inputs | 14px regular | Text fields use 14px (see 4b: iOS zooms inputs under 16px) |
| Labels, hints, meta | 12px, `--text-secondary` | **Floor: nothing under 12px in the app** (landing page excluded) |
| Stats | Large number (24px semibold) + small unit label | e.g. "0/7 days"; `tabular-nums` on all counts |

Score (web-typography): 6/10 → 8/10. Open: 200% zoom not tested; body text in the app is 14px UI text, not 16px reading text (acceptable for a dashboard).

## Tokens
Decision (Phase 4, user): keep the current token set, add usage rules. No new palette scales.

- **Spacing:** Tailwind 4px scale; card padding `p-6`; gap between cards `gap-6`; within a card groups `space-y-5`, items `gap-2`.
- **Radius:** panels/cards 24px (`rounded-3xl`); **every text field 12px (`rounded-xl`)**; chips and buttons pill (`rounded-full`).
- **Color meaning:** terracotta = top task / main action only (★, "Do next", "+ Note"). Sage = done / active. Neutral for delete hover. Time of day (morning → evening) = slate at 40% / 70% / 100%, light to dark.
- **Grays:** `--text-primary` #1F1D1A, `--text-secondary` #6B655D (≈5.8:1 on white, passes AA at 12px).
- **Phone (iOS):** fields 16px under 768px; `.hit-44` gives small controls a 44pt tap area on touch screens; fixed UI uses `env(safe-area-inset-*)`.
- **Shadows:** cards flat with hairline border; only floating UI (nav, menus, toasts, "+ Note") gets a shadow.

## Components
| Component | Decision | Status |
|---|---|---|
| Top-task card | 16px medium title; small uppercase grey label | done |
| Schedule row | Plain row with hairline dividers, hover fill (no box inside a box) | done |
| Add bar | Placeholder "Add a task, reminder or note"; 12px tip line below with the 3 examples | done |
| Text field | 12px radius, 14px text, everywhere in the app (25 fields changed) | done |
| Stat (Active days) | Big number + small unit; links never wrap | done |
| Secondary action ("Move tasks… to the next day") | Tertiary text button with icon | done |
| Empty state (Ritual) | No stats card until there is data; one primary button | done |
| Header logo | Wordmark only, on every screen size | done |

## UX Audit Findings
Phase 2 (ux-heuristics), 2026-12-11. Scope: Today on desktop and phone, plus tab switching. Score before fixes: 4/10 (capped by severity-4 data loss). Score after #1–#10: 7/10 (open: no undo on delete, Phase 3; #11–#12 cosmetic).
Trunk Test — desktop: site and tab clear; no page title on Today; search (⌘K) has no visible control. Phone: page heading hidden under the floating header after a tab switch.

| # | Issue | Heuristic | Severity (0-4) | Fix | Status |
|---|---|---|---|---|---|
| 1 | Setup saves top tasks on Monday (`dayIndex: 0`); Today is empty right after setup on any other day | Visibility of system status; core task blocked | 4 | Save setup tasks on today's day index | done (2026-12-11, verified in browser) |
| 2 | Setup promises "other tasks go to the Dump tab", but they become parked projects that are then dropped (lost) | Error prevention; data loss | 4 | Save leftover tasks as one note in the Dump tab | done (2026-12-11, verified in browser) |
| 3 | Pill shows "0 / 1 top task done" when there are no top tasks | Visibility of system status (false status) | 3 | Show "No top tasks yet" when there are none | done (2026-12-11, verified in browser) |
| 4 | Today has ~12 cards; top tasks and add bar compete with mood, reminders, note, habits, events, money | Aesthetic & minimalist; Krug "don't make me think" | 3 | Top tasks + add bar first; group mood, reminders, note, habits under one "More for today" area (nothing removed) | done (2026-12-11, verified in browser) |
| 5 | Phone: active-days card fills the first screen; add bar ~1.5 screens down | Aesthetic & minimalist (mobile) | 3 | Phone order: top tasks → add bar → schedule → active days | done (2026-12-11, verified in browser) |
| 6 | "+ Add top task" inserts placeholder text the user must edit; 3 different add inputs on Today | Consistency; error prevention | 2 | Button opens an inline text field | done (2026-12-11, verified in browser) |
| 7 | Tab switch keeps scroll position; page title hidden under header | Trunk Test (what page am I on) | 2 | Scroll to top on tab change | done (2026-12-11, verified in browser) |
| 8 | Keyboard hints ("Press ⌘D", "Key: E") shown on touch screens | Match between system and real world | 2 | Hide keyboard hints on touch / small screens | done (2026-12-11, verified in browser) |
| 9 | Floating "+" button has no visible label and covers content on phone | Recognition over recall; mystery-meat icon | 2 | Label it; keep content clear of it | done (2026-12-11, verified in browser) |
| 10 | No visible search control (⌘K only) | Trunk Test (where is search); flexibility | 2 | Small search button in the header | done (2026-12-11, verified in browser) |
| 11 | Phone header shows the logo mark twice ("u." + "untangle") | Consistency | 1 | One logo | done in Phase 4 (V9) |
| 12 | Add-bar placeholder is cut off on phone | Aesthetic & minimalist | 1 | Shorter placeholder on small screens | done in Phase 4 (V8) |

Phase 3 (design-everyday-things), 2026-12-11. Score before: 5/10 (failing rows: evaluation — silent no-ops; constraints — no top-task cap; error recovery — partial undo). Score after: 8/10.

| # | Issue | Heuristic | Severity (0-4) | Fix | Status |
|---|---|---|---|---|---|
| P1 | ★ on a schedule row can create a 4th top task; Today shows only 3, so it is hidden | Constraint missing (Gulf of Execution) | 3 | Cap at 3 per day in `toggleTaskAnchor`; ★ disabled with "You have 3 top tasks. Remove 1 first." | done (verified) |
| P2 | "Move to tomorrow" on Sunday sent tasks to Monday of the same (past) week; acted on the selected day, label said "tomorrow" | Mapping (Gulf of Evaluation) | 3 | Label "Move tasks that are not done to the next day"; on Sunday "Save tasks that are not done to Dump" → one Dump note (user choice) | done (verified) |
| P3 | No undo: move to next day, remove yesterday task, delete expense / project step / due date / period start | Error recovery | 3 | Undo toast on all of them | done (move + undo verified) |
| P4 | "End my day" and "Save note" silently do nothing when empty | Feedback (Gulf of Evaluation) | 2 | Buttons disabled until there is text | done |
| P5 | Setup step 2: 4th pick silently ignored; no checkbox signifier | Signifier + constraint feedback | 2 | Checkbox per row, "N of 3 top tasks selected", "Limit reached" + dimmed rows | done (verified) |
| P6 | Undo toasts used old words ("Ritual deleted", "Track moved to Deleted") | Consistent conceptual model | 1 | "Habit deleted", "Project moved to Deleted" | done |
| P7 | ★ and × tap targets ~20px at 45% opacity, side by side (slip risk on phone) | Affordance / action slip | 2 | 32px round targets, 8px gap, tooltips | done |

Phase 4 (refactoring-ui + web-typography), 2026-12-11. Score before: 6/10 (failing: blur-test hierarchy, labels vs values, uneven white space). Score after: 9/10 (remaining gap: column 3 on desktop Today is short — user chose to keep 3 columns).

| # | Issue | Heuristic | Severity (0-4) | Fix | Status |
|---|---|---|---|---|---|
| V1 | 10–11px text used ~90 times in the app | Type floor | 2 | All app text ≥ 12px (`text-xs`) | done |
| V2 | Top-task titles 14px, same as list rows | Hierarchy (blur test) | 2 | 16px medium | done (verified in grayscale) |
| V3 | "0 / 7 days" wrapped; "Open Path →" broke before arrow | Labels vs values | 1 | Big number + unit; `whitespace-nowrap` | done |
| V4 | ~300px hole under Energy on desktop Today | White space | 2 | End your day moved under Energy (3 columns kept, user choice) | done — column 3 now short before 5 PM |
| V5 | Schedule rows were boxes inside a card | Depth / noise | 1 | Plain rows + dividers | done |
| V6 | 3 different text-field shapes | Consistency | 1 | 12px radius on every text field | done |
| V7 | Terracotta meant 5 things | Color as meaning | 2 | Terracotta = top task only; time-of-day bar in slate shades | done |
| V8 | Add-bar placeholder cut off (was backlog #12) | Aesthetic | 2 | Short placeholder + tip line | done |
| V9 | Two logos in phone header (was backlog #11) | Consistency | 1 | Wordmark only | done (verified on phone) |
| V10 | "Key: E" chip beside Energy heading | Noise | 1 | Moved to heading tooltip | done |
| V11 | Ritual empty: "0 of 0 habits" card + 2 Add buttons | Empty state | 1 | Hide card; one button | done (verified) |
| V12 | Move-to-next-day was a filled, wrapping button | Button hierarchy | 1 | Tertiary text button | done |

Phase 4b (ios-hig-design), 2026-12-11, on a 375×812 phone screen. Score before: 5/10 (failing: safe areas, 44pt targets). Score after: 8/10 (open: no Dynamic Type beyond browser text zoom, no haptics on iOS web, custom select instead of native picker).

| # | Issue | Heuristic | Severity (0-4) | Fix | Status |
|---|---|---|---|---|---|
| H1 | Header had no top safe-area padding with `viewportFit: cover`; under the Dynamic Island when installed | iOS safe areas | 3 | `pt-[calc(env(safe-area-inset-top)+0.75rem)]` | done (code; needs a real iPhone to see the inset) |
| H2 | "+ Note" (88px) and Undo toast (80px) fixed offsets ignored the home-indicator inset; the tab bar covers them on Face ID iPhones | iOS safe areas | 3 | Both offset by `env(safe-area-inset-bottom)`; toast moved above "+ Note"; page bottom padding = safe area + 144px on all 6 tabs | done (verified: "+ Note" 18px above tab bar, toast above "+ Note") |
| H3 | Text fields 12–14px: iOS Safari zooms the page on focus | iOS input zoom | 3 | Phone-only CSS: fields 16px (desktop keeps 14px) | done (verified 16px on phone, 14px on desktop) |
| H4 | 31 controls under 44pt on Today (header icons 36, ★/× 32, small text buttons 16–28) | 44pt touch target | 2 | ★/× are real 44pt on phone; others get an invisible 44pt tap area (`.hit-44`, touch screens only) | done (verified: 1 left — day pill 42 wide) |
| H5 | "+ Note" floating button is an Android pattern and covers content | Native navigation | 1 | Kept (user choice); position fixed, page padding clears it | done |
| H6 | Undo toast text wrapped ("Task / deleted") | Legibility | 1 | `whitespace-nowrap` | done |
| H7 | Phase 4 tooltip replaced the Energy heading's accessible name ("Keyboard: press E…") | VoiceOver | 2 | Tooltip removed; "Shortcut: E." shown in the description on desktop | done (verified heading name) |
| N1 | Sign-up nudge promised cross-device sync and showed a Google button even with no Supabase; the click did nothing | Honesty / dead click | 3 | Nudge shows only when Supabase is configured | done |

### Performance (Phase 8, high-perf-browser, 2026-12-11)
Measured on a production build (`next build` + `next start`) on a fast Mac with the browser pane visible. No phone CPU throttling was available, so phone numbers are not measured.

Targets (agreed): INP < 200 ms · LCP < 2.5 s · CLS < 0.1 · ≤ 300 KB gz JS on /app.

| Metric | Before | After | Target | Status |
|---|---|---|---|---|
| TTFB /app | 6 ms | — | < 800 ms | pass |
| LCP /app (greeting) | 284 ms | not compared (pane width changed) | < 2.5 s | pass |
| CLS /app (returning user and new visitor) | 0 | 0 | < 0.1 | pass |
| INP (tick top task, add bar, energy) | 40–56 ms, handlers 0–9 ms, no long tasks | — | < 200 ms | pass |
| Initial JS on /app | 342 KB gz | 271 KB gz | ≤ 300 KB gz | pass |
| Compositor layers from `will-change` | 34 | 0 | — | done |

| # | Issue | Heuristic | Severity | Fix | Status |
|---|---|---|---|---|---|
| S1 | Server HTML for /app was the setup screen; returning users saw "Write down your tasks" until all JS ran (a wrong-screen flash on slow phones, typeable) | Performance / system status | 3 | `localReady` flag (set right after device data is read, no network wait); static Today-shaped skeleton until then, fades in only after 200 ms | done (verified: server HTML shows skeleton, returning → Today, new visitor → setup, CLS 0, phone width fits) |
| S2 | Supabase (≈77 KB gz) loaded up front on /app, before first use | Performance / JS budget | 2 | `getSupabaseBrowserClient()` is async and loads `@supabase/ssr` on demand; auth listener moved into the async load | done (verified: library in its own chunk; initial JS 342 → 271 KB gz) |
| S3 | All 6 tabs and modals ship in one bundle with Today (≈30 KB gz could be deferred) | Performance / JS budget | 2 | Load other tabs on demand (`next/dynamic`) | backlog |
| S4 | `will-change: transform` permanent on 31 `.btn-tactile` buttons (34 layers) | Performance / paint | 1 | Removed; the 90 ms press scale does not need it | done (verified 0) |
| S5 | No compression header from `next start` locally | Performance / transfer | 0 | Host (e.g. Vercel) compresses; check on the real host | check on deploy |

### Back of the fence (Phase 9, steve-jobs-design-review, 2026-12-11)
| # | Issue | Heuristic | Severity | Fix | Status |
|---|---|---|---|---|---|
| B1 | Default Next.js 404: black (follows OS dark mode), off-brand, no way back | Back of the fence | 2 | `src/app/not-found.tsx` (Server Component): "This page does not exist." + "Go to Today", keeps 404 status | done (verified) |
| B2 | No error page: a crash showed the default error screen | Back of the fence | 2 | `src/app/error.tsx` with `retry()` (this Next version's API): "Your tasks are safe on this device." | done (not triggered live) |
| B3 | Skeleton waits forever when JS fails to load | Back of the fence / system status | 2 | CSS-only note after 10 s with a plain reload link | done (verified with scripts blocked) |
| B4 | "Write 1 thing for tomorrow" was lost the next day | Broken promise | 3 | "From last night" banner on Today, one-tap add or remove | done (verified both buttons) |
| B5 | Mood picker: no use, stale across days | Focus | 1 | Cut | done |
| B6 | Staged waits (setup 1.8 s, Start over 1.3 s, logo 4.5 s) | Honesty / speed | 2 | Remove | declined by user — kept |
| B7 | Name placeholder "Alex" looked pre-filled | Clarity | 1 | "Your first name" | done |

## Microinteraction Inventory
| Interaction | Trigger/Rules/Feedback/Loops | Fix | Status |
|---|---|---|---|
| Tick top task | Tap card / toggles done / check pop (gsap, 0.35s) + pill count / none | Unchanged; also triggers the signature moment when it is the last one | done |
| **Signature: "Untangle" (all top tasks done)** | Last open top task ticked (card or schedule row) / once per completion / segmented bar becomes one sage thread: wavy line draws in left→right (0.5s, clip reveal) then straightens (0.45s) / plays only on the tick that completes the goal, static line on reload | Removal test passed: it marks the job outcome ("I did enough"). No confetti, never blocks input, reduced motion = static line | done (verified frame-by-frame) |
| M2 Tick schedule task | Tap row / toggle / circle fill, no motion / none | Same check pop as top tasks; title fades 150ms | done |
| M3 Add from add bar | Enter / route by text / chip "Added to …" only / none | New row or card highlights sage ~1s, then fades | done (verified) |
| M4 Add in schedule (+) | Click + / empty did nothing / none | + disabled until text; new row highlights | done (verified) |
| M5 Delete | × / remove + undo 5s / undo toast | None | ok |
| M6 Energy switch | Low/Normal/High / dims non-top tasks / visible mode | None | ok |
| M7 End my day | Submit / closes day / instant swap | "Done today" card fades in (200ms, `animate-panel-in`) | done |
| M8 Add-bar tip | Always shown / — / — / no long loop | Long loop: hidden after 3 add-bar uses (`settings.addBarUses`, saved with the workspace) | done (verified) |

Phase 5 score (microinteractions): 6/10 → 9/10 (open: no sound/haptics, by choice for a calm app).

### Palettes (2026-12-12)
Settings > Look & colors offers 5 palettes: Volt & Iris (default), Butter & Periwinkle, Glacier Mint & Orchid, Matcha & Clay, Apricot & Slate Blue. Tokens live in `src/app/globals.css` under `:root[data-palette="…"]` (light) and `…[data-theme="dark"]`. The ids are in `src/lib/palettes.ts`.

| Role | Token | Rule |
|---|---|---|
| Canvas / card | `--bg-canvas`, `--bg-surface` | brief hex; dark mode uses the dark bento and nested card colors |
| Dark bento / rail | `--rail-bg`, `--rail-tile` | brief hex |
| Primary accent (energy card, active) | `--accent-lime`, ink `--on-accent` | brief hex (pastel, dark ink on top) |
| Secondary accent (weekly card) | `--accent-lilac` | brief hex |
| Success (checks) | `--accent-sage`, `--on-sage` | brief hex if ≥4.5:1, else same hue, lightness moved |
| Priority / star | `--accent-terracotta`, `--on-terracotta` | same rule |
| Focus ring | `--focus-ring` | dark ink in light mode, primary accent in dark mode, ≥3:1 |
| Hover border | `--border-strong` | ≥1.5:1 vs surface |

Contrast check: 140 token pairs pass (WCAG AA). A DOM scan of Today, Ritual, Path and Dump at 375 px and 1280 px found 0 text failures in all 10 palette × mode combinations. Changes made for this: `text-white` on success/priority fills → `--on-sage`/`--on-terracotta` (white was 2.2:1 on dark-mode fills); faded `text-secondary/60–80` → full `text-secondary`; a global `:focus-visible` ring was added. The old free color pickers were removed: they set inline colors that overrode palettes and allowed unreadable text.

**Light canvas update (2026-12-12):** the light-mode canvases moved from flat grey and beige to porcelain tones with a faint tint of each palette's secondary color: Volt `#E6E6EE`, Butter `#E4E7EF`, Glacier `#E7E8EF`, Matcha `#E6E8E3`, Apricot `#E6E7E9`. Matcha cards changed from cream to white. Cards are white with a fine 3-layer shadow, and the page has a soft top light. Contrast was re-checked: 140 token pairs and a DOM scan of 4 tabs × 10 combinations found 0 failures.
