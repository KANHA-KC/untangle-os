# Experiments

## Experiment Cards
### EXP-001 — First-run tasks land on Today
- Hypothesis: We believe more new users mark a top task done on day 1 if the tasks they pick in setup appear on Today, because today they land on an empty screen.
- Type: before/after (no real users yet; measure from the first beta cohort)
- Primary metric & threshold (pre-committed): ≥ 60% of new users mark ≥ 1 top task done in the first session
- Guardrail metric: setup completion rate does not drop
- Decision rule: below 40% → re-audit setup (Phase 3); 40–60% → iterate on Today hero; ≥ 60% → persevere
- Result & verdict: pending

### EXP-002 — Simpler Today (top tasks + add bar first)
- Hypothesis: We believe daily users reach their next task faster if Today puts top tasks and the add bar first and groups secondary cards, because the practical job is "see and do the next 1–3 tasks fast".
- Type: before/after
- Primary metric & threshold (pre-committed): % of users who mark ≥ 1 top task done on ≥ 3 of 7 days (Little Hire) ≥ 35%
- Guardrail metric: use of reminders / notes / habits does not fall by more than 25%
- Decision rule: guardrail broken → move the affected card back up; primary below 20% → run Phase 9 cut review early
- Result & verdict: pending

## Experiment Backlog
| Idea | ICE (impact/confidence/ease) | Status |
|---|---|---|
| #1 Save setup tasks on today | 10/10/10 | shipped 2026-12-11 (EXP-001) |
| #2 Save setup leftovers to the Dump tab | 8/10/9 | shipped 2026-12-11 (EXP-001) |
| #3 True status pill when no top tasks | 6/9/10 | shipped 2026-12-11 |
| #4 Group secondary cards under "More for today" | 8/7/6 | shipped 2026-12-11 (EXP-002) |
| #5 Phone order: top tasks → add bar → schedule | 8/7/7 | shipped 2026-12-11 (EXP-002) |
| #6 "+ Add top task" opens a text field | 6/8/8 | shipped 2026-12-11 |
| #7 Scroll to top on tab change | 5/9/10 | shipped 2026-12-11 |
| #8 Hide keyboard hints on touch screens | 4/9/9 | shipped 2026-12-11 |
| #9 Label the floating + button | 4/8/9 | shipped 2026-12-11 |
| #10 Visible search button in header | 5/7/8 | shipped 2026-12-11 |
| #11 One logo in the phone header | 2/9/9 | shipped 2026-12-11 as V9 |
| #12 Short add-bar placeholder on phone | 2/9/9 | shipped 2026-12-11 as V8 |
| P1 Cap top tasks at 3 (★ disabled when full) | 6/9/9 | shipped 2026-12-11 |
| P2 Next-day move; Sunday → Dump note | 6/8/8 | shipped 2026-12-11 |
| P3 Undo on move, remove, and pack deletes | 7/9/8 | shipped 2026-12-11 — metric: `undo_used` events / destructive actions |
| P4 Disable empty submit buttons | 3/9/10 | shipped 2026-12-11 |
| P5 Setup checkboxes + 3-limit counter | 5/8/8 | shipped 2026-12-11 (EXP-001 guardrail: setup completion) |
| P6 Undo toast wording | 2/9/10 | shipped 2026-12-11 |
| P7 32px ★ / × tap targets | 4/8/9 | shipped 2026-12-11 |
| V1–V3 Type floor 12px, 16px top tasks, stat layout | 6/8/9 | shipped 2026-12-11 — metric: top-task completion rate (EXP-001) |
| V4 End your day under Energy | 4/7/9 | shipped 2026-12-11 — metric: `daily_closure_saved` per evening session |
| V5–V7, V10, V12 Visual clean-up (rows, fields, color meaning) | 4/7/8 | shipped 2026-12-11 — qualitative: 5-user "looks finished?" check |
| V8 Short add-bar placeholder + tip | 5/8/10 | shipped 2026-12-11 — metric: add-bar submits per active day |
| V9 Single header logo | 2/9/10 | shipped 2026-12-11 |
| V11 Ritual empty state | 4/8/9 | shipped 2026-12-11 — metric: first habit added within first session |
| H1–H2 Safe areas for header, "+ Note", Undo toast | 6/9/9 | shipped 2026-12-11 — check on a real iPhone (installed PWA) |
| H3 16px fields on phone (no iOS zoom) | 6/9/10 | shipped 2026-12-11 — metric: phone add-bar submits per active day |
| H4 44pt tap targets on phone | 5/8/9 | shipped 2026-12-11 — metric: phone delete-then-undo rate (mis-tap proxy, `undo_used`) |
| Signature "Untangle" thread on finishing all top tasks | 7/7/8 | shipped 2026-12-11 — metric: share of active days where all top tasks are done (EXP-001); guardrail: no drop in next-day return |
| M2–M4 Tick pop + new-row highlight + disabled empty + | 5/8/9 | shipped 2026-12-11 — metric: duplicate adds within 10s (should fall) |
| M7 End-my-day fade-in | 3/7/10 | shipped 2026-12-11 |
| M8 Hide add-bar tip after 3 uses | 3/8/9 | shipped 2026-12-11 — metric: add-bar uses per active day, users with > 3 uses |
| W1–W2 Setup + Today empty-state copy (1 task that makes today good) | 6/7/10 | shipped 2026-12-11 — metric: share of new users with ≥ 1 top task on day 1 |
| W3–W7 Forgiving, concrete screen copy | 4/7/10 | shipped 2026-12-11 — metric: first habit / first project added in week 1 |
| W8–W9 Action-first error messages | 4/8/10 | shipped 2026-12-11 — metric: repeat login failures per user (should fall) |
| N1–N5 Honest sign-up nudge (true claims, caveat, Not now, tracking) | 6/8/9 | shipped 2026-12-11 — metric: `signup_nudge_clicked` / `signup_nudge_shown`; guardrail: `signup_nudge_dismissed` rate and next-day return of guests |
| S1 Workspace skeleton instead of setup flash | 7/8/9 | shipped 2026-12-11 — metric: returning-user sessions with an onboarding_step_viewed event (should be ~0); RUM LCP p75 on /app |
| S2 Lazy-load Supabase client | 5/8/8 | shipped 2026-12-11 — metric: RUM LCP / INP p75 on phones; guard: login success rate unchanged |
| S3 Load non-Today tabs on demand | 3/7/7 | backlog — metric: initial JS on /app (≈ −30 KB gz), first-open time of other tabs |
| S4 Remove permanent will-change on buttons | 2/9/10 | shipped 2026-12-11 — metric: compositor layers on Today (34 → 0) |
| F1 Carry "for tomorrow" note to the next morning | 7/8/9 | shipped 2026-12-11 — metric: `capture_created` with `source: carried_note` ÷ closures with a tomorrow note; next-day return of users who wrote one |
| F2–F3 Branded 404/error pages + slow-load note | 3/8/9 | shipped 2026-12-11 — metric: exits from 404 via "Go to Today"; reloads after the slow-load note |
| C1 Cut mood picker | 3/7/10 | shipped 2026-12-11 — guard: no support requests asking for mood |
| P1 Five contrast-safe color palettes in Settings | 6/8/8 | shipped 2026-12-12 — metric: share of active users who change palette; guard: no contrast regressions (DOM scan = 0 failures) |
| P2 Open priority list with subtasks (no 3-task cap) | 6/6/7 | shipped 2026-12-17 — metric: share of days where P1 is done; guard: median priorities per day (watch for lists > 7 that end with nothing done) |
