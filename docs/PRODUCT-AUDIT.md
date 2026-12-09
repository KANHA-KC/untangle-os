# Untangle OS — Multi-Skill Product & Engineering Audit

> **Skills Applied (from `wondelai/skills` global install):**  
> `steve-jobs-design-review` · `ux-heuristics` · `improve-app` · `obviously-awesome` · `cro-methodology` · `monetizing-innovation` · `improve-code-quality` · `release-it`

---

## Executive Scorecard (Re-Audit After P0–P1 Hardening)

| Dimension | Framework | Before | After | Notes |
| :--- | :--- | :---: | :---: | :--- |
| **Product Focus & Simplicity** | `steve-jobs-design-review` | **6 / 10** | **7 / 10** | `TodayView` decluttered: *Money Reality Check* hidden unless `"money"` pack is active; *End-of-Day Closure* gated to evening (`>= 5pm` or already closed). |
| **Usability & First-Run UX** | `ux-heuristics` | **7 / 10** | **8 / 10** | Hover layout shift on `CalmTrendLine` fixed, `h-8` control heights aligned, zero hardcoded demo data. |
| **Positioning & Conversion** | `obviously-awesome` + `cro-methodology` | **7 / 10** | **7 / 10** | Strong product-native landing page + WTP capture; still needs 20–30 real beta users (`0` waitlist signups). |
| **Monetization & PMF Evidence** | `monetizing-innovation` + `create-business` | **5 / 10** | **5 / 10** | Pricing & WTP wired to Supabase; awaiting live user interviews & retention cohort. |
| **Code Quality & Production Readiness** | `improve-code-quality` + `release-it` | **4 / 10** | **7 / 10** | Added 6 unit tests (`npm test` passing), `AbortSignal.timeout(8000)` + private-IP SSRF guard on `/api/calendar/sync`; `UntangleContext.tsx` modularization remains future work. |

---

## 1. Steve Jobs Design Review (`6/10` — Needs Subtraction)
- **What is working:** The core promise (*"dump the noise → pick 2–3 tracks → adapt to your energy"*) and `HeroYarnStage` are genuinely distinctive and emotionally resonant.
- **Where scope is creeping:**
  1. **6 primary navigation tabs (`Today`, `Ritual`, `Path`, `Dump`, `Calendar`, `Packs`)** + **5 built-in Packs** + **Custom Pack Builder + JSON Import/Export**. A brand-new overwhelmed 18–25 user opening `/app` sees 6 tabs and 10+ cards on `Today` alone.
  2. **Recommendation ("The No List"):** Hide `Packs`, `Calendar`, and `Ritual` behind progressive disclosure during Week 1 (or keep `Today`, `Path`, `Dump` as the default 3-tab core) until the user completes their first 3 days of Anchors.

---

## 2. UX Heuristics & Flow Audit (`7/10`)
- **Strengths:**
  - Non-punitive language everywhere (*Grace days protected*, *predictions gently paused* on cycles >38 days in PMOS).
  - Real current dates (`Tue, Dec 8`) and zero hardcoded fake data for new users.
  - Consistent `h-8` control alignment, keyboard shortcuts (`⌘K`, `⌘D`, `E`), and Liquid Glass reserved strictly for floating navigation/overlays.
- **Friction Points to Fix:**
  1. **Today View Density:** `TodayView.tsx` has 8+ distinct cards (Anchors, 7-Day Stones, Weekly Strip, Flexible Schedule, Energy Check-In, Quick Ritual, Money Reality Check, Coming Up, Weekly Habit Dots, Persistent Reminders, Quick Note, End-of-Day Closure). Collapsing secondary cards (e.g., *End-of-Day Closure* only after 5 pm, *Money Reality Check* only when `activePacks.includes("money")`) would cut cognitive load in half.
  2. **Onboarding → First Value:** Ensure users who sign up via `/signup` go straight into the 60-second Brain Dump onboarding rather than landing on an empty `Today` screen if `hasCompletedOnboarding` was bypassed.

---

## 3. SaaS Positioning, CRO & Monetization (`6.5/10`)
- **Strengths:**
  - `LandingPage.tsx` has an unmistakable product-native `HeroYarnStage`, interactive `Today's Desk` preview, asymmetric Life Packs with live microinteractions, and WTP capture wired to Supabase (`waitlist.wtp_tier`).
- **Gaps Blocking Conversion:**
  1. **Zero Proof Assets (`cro-methodology`):** There are no real user quotes, campus/beta tester feedback, or usage stats yet because `waitlist` has `0` rows.
  2. **No In-App PMF / Retention Instrumentation:** We cannot yet see which tab users actually return to on Day 3 or Day 7, or their Sean Ellis *"Very disappointed"* score.

---

## 4. Code Quality & Production Hardening (`4/10`)
Observed directly in the repository:
1. **Zero Automated Tests:** `package.json` has no `test` script and no unit/integration tests for critical pure logic (`pmosAnalytics.ts`, `icsParser.ts`, `sanitizeRemoteState` in `UntangleContext.tsx`).
2. **Monolithic Files (`9,804` total lines across 12 UI/context files):**
   - `src/context/UntangleContext.tsx` (**1,718 lines**) mixes auth, `localStorage`, Supabase sync, legacy sanitization, and all domain actions.
   - `PacksView.tsx` (**1,319 lines**), `CalendarView.tsx` (**1,312 lines**), `TodayView.tsx` (**1,094 lines**).
3. **API Hardening (`/api/calendar/sync/route.ts`):**
   - Outbound `fetch(parsedUrl.toString())` on line 40 has **no `AbortSignal.timeout()`** and **no SSRF block** against `localhost` / private IP ranges (`127.0.0.1`, `169.254.x.x`, `10.x.x.x`, `192.168.x.x`).
4. **Workspace Sync Conflict Handling (`/api/workspace/route.ts`):**
   - `PUT /api/workspace` overwrites `workspaces.state` last-write-wins without `updated_at` optimistic concurrency checks if the user has both desktop and mobile PWA open.

---

## Prioritized Next Actions
1. **[Security / Reliability — P0]** Add `AbortSignal.timeout(8000)` + private-IP SSRF validation to [route.ts](file:///Users/kc/Desktop/Desktop/untangled-os/src/app/api/calendar/sync/route.ts).
2. **[Safety Net — P0]** Add Vitest unit tests for `pmosAnalytics.ts`, `icsParser.ts`, and `sanitizeRemoteState`.
3. **[Simplicity — P1]** Only show `Money Reality Check` on `TodayView` when `"money"` is active in `activePacks`, and collapse *End-of-Day Closure* until evening.
4. **[PMF Validation — P1]** Share `/#waitlist` and `/app` with 20–30 target 18–25 users to collect real WTP data and Day-7 retention signals before building paid Stripe billing.
