# Improve App Plan

## Context
- **Started:** 2026-12-11
- **App:** Untangle — a calm, energy-aware daily desk for overwhelmed 18–25 year-olds (students, early-career). Next.js web app + PWA at `/app` (views in `src/components/views/*`).
- **Job (from docs/POSITIONING.md):** turn scattered thoughts into 1–3 clear tasks a day, without guilt on low-energy days.
- **Mode:** Full guided journey, one phase at a time, with sign-off at each phase.
- **Scope:** App only (`/app`). The landing page is out of scope for this pass.
- **Roughest areas (user):** looks amateur · dead interactions · mobile.
- **Evidence:** no recordings, tickets or analytics with real users yet (0 beta users). Findings come from expert audits; every shipped change gets a pre-committed metric in EXPERIMENTS.md.
- **Platform:** web + installable PWA (used on iPhone). No native iOS build.
- **In-app upsell surfaces:** only the "save your progress" sign-up nudge on Today. No paywall in the app.
- **Earlier audits:** docs/PRODUCT-AUDIT.md, docs/CLICK-COUNT-AUDIT.md, docs/WORDING-GUIDE.md (ASD-STE100 copy pass done 2026-12-11).
- **Skills the user asked for:** refactoring-ui, ux-heuristics, design-everyday-things, microinteractions, hooked-ux, ios-hig-design, web-typography, top-design, steve-jobs-design-review, lean-ux.

## Phase Status
| Phase | Skill | Status | Artifact | Date |
|---|---|---|---|---|
| 1 | jobs-to-be-done | done | CUSTOMER.md | 2026-12-11 |
| 2 | ux-heuristics | done | DESIGN.md, EXPERIMENTS.md | 2026-12-11 |
| 3 | design-everyday-things | done | DESIGN.md, EXPERIMENTS.md | 2026-12-11 |
| 4 | refactoring-ui (+ web-typography, top-design) | done | DESIGN.md, EXPERIMENTS.md | 2026-12-11 |
| 4b | ios-hig-design (optional: mobile / PWA on iPhone) | done | DESIGN.md | 2026-12-11 |
| 5 | microinteractions | done | DESIGN.md, EXPERIMENTS.md | 2026-12-11 |
| 6 | made-to-stick | done | POSITIONING.md, EXPERIMENTS.md | 2026-12-11 |
| 7 | influence-psychology | done | POSITIONING.md, EXPERIMENTS.md | 2026-12-11 |
| 8 | high-perf-browser | done | DESIGN.md, EXPERIMENTS.md | 2026-12-11 |
| 9 | steve-jobs-design-review (+ hooked-ux) | done | PRODUCT.md, DESIGN.md, EXPERIMENTS.md | 2026-12-11 |
| opt | lean-ux | deferred: every shipped change already has a metric row; run it when one needs a cheap test before a build | EXPERIMENTS.md | |

Statuses: pending · in-progress · awaiting-evidence · done · deferred: <reason> · skipped: <reason>

## Key Decisions
| Date | Phase | Decision | Rationale |
|---|---|---|---|
| 2026-12-11 | Intake | Full guided journey, app only | User choice |
| 2026-12-11 | Intake | Add web-typography and top-design to Phase 4, ios-hig-design as Phase 4b, hooked-ux to Phase 9, lean-ux for experiment cards | User asked for these skills; user says the app looks amateur and mobile is rough |
| 2026-12-11 | 1 | Job statement accepted as drafted | Matches positioning and the live app |
| 2026-12-11 | 1 | Worst dimension = practical (seeing and doing the next task fast) | User choice; overrides the "feelings" recommendation |
| 2026-12-11 | 1 | Main failure = daily use (Little Hire) | Matches the user's rough spots: looks, interactions, mobile |
| 2026-12-11 | 2 | Fix all severity 4–2 issues (#1–#10) now; #11–#12 to backlog | Ordered by severity × frequency |
| 2026-12-11 | 3 | Fix all P1–P7; undo instead of confirmation for move/remove/pack deletes | Undo beats are-you-sure (Norman) |
| 2026-12-11 | 3 | Sunday "move to next day" saves open tasks to one Dump note | User choice; planner week has no next-week slot |
| 2026-12-11 | 4 | Fix all V1–V12; keep current tokens and add usage rules | Grayscale already read; problem was type and spacing, not palette |
| 2026-12-11 | 4 | Keep 3 columns on desktop Today; move End your day under Energy | User choice over 2-column layout |
| 2026-12-11 | 4b | Keep "+ Note" floating button; fix its safe-area position | User choice over removing it |
| 2026-12-11 | 4b | Fix H1–H4; phone-only changes, desktop look unchanged | Safe areas and input zoom break iPhone use |
| 2026-12-11 | 5 | Signature moment = thread straightens when all top tasks are done | Brand metaphor (tangle → one line) on the job's outcome; calm, no confetti |
| 2026-12-11 | 5 | Fix all M2–M8 | Small motion only; reduced motion respected |
| 2026-12-11 | 6 | Apply W1–W9; examples: water habit, "Finish my CV" | Concrete + forgiving copy within ASD-STE100 |
| 2026-12-11 | 7 | Sign-up nudge: N1–N5, with the existing-account caveat | Every claim must be true; easy to say no |
| 2026-12-11 | 8 | Fix S1, S2, S4; S3 to backlog. Targets: INP < 200 ms, LCP < 2.5 s, CLS < 0.1, ≤ 300 KB gz JS on /app | Biggest effect for the risk; within budget after S2 |
| 2026-12-11 | 9 | Verdict NOT DONE 6/10. Cut mood picker only (Note card and staged waits kept). Ship F1–F4 | Broken tomorrow-note promise and back-of-fence pages were the gap; user kept the rest |
| 2026-12-11 | 2 | Today: group mood, habits, reminders, note under "More for today"; nothing removed | Keeps features, puts the practical job first |

## Next Actions
- [x] Phase 2: audit + fixes #1–#10 shipped and verified (2026-12-11)
- [x] Phase 3: P1–P7 shipped and verified (2026-12-11)
- [x] Phase 4: V1–V12 shipped and verified (2026-12-11)
- [x] Phase 4b: H1–H7 shipped and verified on a phone screen (2026-12-11)
- [ ] Check safe areas on a real iPhone (installed to Home Screen) — tracked in PRODUCT.md roadmap
- [x] Phase 5: signature moment + M2–M8 shipped and verified (2026-12-11)
- [x] Phase 6: W1–W9 shipped (2026-12-11)
- [x] Phase 7: honest sign-up nudge shipped and verified (2026-12-11)
- [x] Phase 8: S1, S2, S4 shipped and verified (2026-12-11)
- [ ] Measure Today on a real mid-range phone (no CPU throttling was available) — tracked in PRODUCT.md roadmap
- [x] Phase 9: review done, F1–F4 and the mood cut shipped (2026-12-11); open rows live in docs/PRODUCT.md `## Outcome Roadmap`

**Journey closed 2026-12-11.** All 9 phases done (4b done, lean-ux deferred). Next: when the experience holds up and the goal is habit and retention, continue with `grow-app`.
