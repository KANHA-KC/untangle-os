# Untangle — Idea Definition & 7-Day Validation Sprint

> Method: Sumit Pathak, "How to validate a startup idea" (sumitpathak.me, 2026-12-12): five-line intake → three gates → evidence ladder → demand signals → money maths → 7-day sprint → Go / Pivot / Kill scorecard.
> Written 2026-12-16. Inputs: docs/PRODUCT.md, CUSTOMER.md, POSITIONING.md, OFFER.md, GTM-AND-VALIDATION.md, EXPERIMENTS.md and the live app.
> **Evidence level today: rung 1 of 5** (expert assumptions and audits). There have been no user interviews, no cold traffic and no payments yet. Every number below marked *(assumption)* is a guess that the sprint must replace with real data.

---

## 1. The idea in five lines

The article's rule: if one line cannot be filled in, the idea is not ready to test. The current docs fill four of the five lines. Line 1 is too broad.

| # | Line | Today (from the docs) | Sharpened for the sprint |
|---|---|---|---|
| 1 | **ICP** (specific, findable) | "Overwhelmed 18–25 year-olds". This is a demographic, not a findable group | **College students who set up a Notion or planner system and stopped using it within a month.** You can find them in r/college, r/GetStudying, r/productivity, r/Notion, r/ADHD and campus Discords. They describe the problem in their own words ("I keep abandoning my planner") |
| 2 | **Pain + frequency** | Every day: "my day is a pile of half-remembered things and I have little energy" | Every day, in the morning: deciding what matters today. Every week: the abandon-and-restart cycle of a new system. Daily frequency is good for a subscription |
| 3 | **Current workaround** | Notes app or paper, Notion templates, Todoist/TickTick, ChatGPT "plan my day", or nothing | Most workarounds are free, which is the article's warning sign. The paid signal to look for: people who buy Notion templates, planner PDFs or Todoist Pro, or who pay for study-planner apps |
| 4 | **Distribution wedge** (first 100 users) | Try-before-signup `/app`, shareable weekly card, SEO ("Notion alternative without setup") | **Helpful Reddit and Discord posts in the communities above that link to the live `/app`, no sign-up needed.** SEO is slow; use it as the second channel |
| 5 | **Pricing hypothesis** | Flow: $7/mo or $59/yr; student/beta $4/mo; Founding Member $39 one time (docs/OFFER.md) | **One price to test: $4/month for cloud sync between phone and laptop**, plus a $39 Founding pre-order with a full refund. Quote in ₹ only if the beachhead is India (see §6) |

### One hypothesis for this sprint
> College students who abandoned a planner system will use Untangle's 3-task, energy-aware Today on 3+ days a week, and at least 2–5% of cold visitors will click a $4/month or $39 Founding offer.

---

## 2. The three gates

The idea must pass all three. Untangle has already passed the hardest build gate. The real risk is pain and discovery.

| Gate | Status | Why |
|---|---|---|
| **Market pain** (strangers pay or change behavior) | ⚠️ Unproven | No interviews, no cold traffic, no payments. The pain is believable, but most workarounds are free |
| **Build feasibility** (v1 in weeks) | ✅ Passed | The product exists: Today, Ritual, Path, Dump, Calendar, Packs, local-first storage and optional Supabase sync |
| **Store / search access** (people can find it) | ❓ Not checked | Nobody has checked search volume for "planner without streaks", "ADHD planner app" or "Notion alternative for students". It is a web PWA, so there is no app-store gatekeeper, but there is also no store search to rely on |

---

## 3. Evidence ladder: where Untangle stands

| Rung (weak → strong) | What it asks of a stranger | Untangle |
|---|---|---|
| 1. AI roast and friends | Nothing | ✅ Audits and framework reviews (docs/PRODUCT-AUDIT.md, CUSTOMER.md) |
| 2. Search and reviews | Nothing (you observe) | ❌ Not done → Days 2–3 |
| 3. Mom Test calls | Time | ❌ Not done (docs/PRODUCT.md: "No user interviews yet") → Day 4 |
| 4. Smoke test page | Email | 🟡 Waitlist exists, but it has no cold traffic and no pre-set threshold → Days 5–6 |
| 5. Pre-order sale | Money | ❌ Not done → Day 5 ($39 Founding pre-order with refund) |

Reminder from the article: stated purchase intent is right only 20–50% of the time, and people claim 2–3× more use than they show. The waitlist "what price feels fair?" question in OFFER.md is a weak signal. A refundable pre-order is a strong one.

---

## 4. Signs of real demand to check (two evenings, before any ads)

| Sign | Where to look for Untangle | What counts as a pass |
|---|---|---|
| **Searching** | Google autocomplete and "People also ask" for "planner app for college students", "planner without streaks", "ADHD daily planner", "Notion too complicated"; Google Trends (5 years) for "burnout planner" and "ADHD planner"; Ahrefs free tool or Keyword Planner | Steady or rising volume, plus long-tail queries a small site can rank for |
| **Complaining** | Reddit: "is there an app" + planner, "frustrated with Notion", "switched from Todoist", "streak anxiety". 2–3★ reviews of Todoist, TickTick, Structured, Tiimo and Notion from the last 18 months. Set F5Bot alerts for these phrases | **30+ quotes in their own words** that match the job statement (guilt, setup fatigue, low-energy days) |
| **Paying** | Etsy/Gumroad Notion student planner templates (sales counts), paid study-planner apps, Todoist Pro and Tiimo pricing, and whether competitors buy ads for these keywords | Proof that this group already spends money on the problem |

---

## 5. Money maths

### Set the goal first
Decide on Day 1: **extra income, a salary, or a venture-scale company.** The numbers decide which channels can work.

### Bottom-up size *(all assumptions)*
| Step | Value |
|---|---|
| Price | $4/month (cloud sync tier) |
| Paid conversion of active users | 2% (the article says to plan for 1–5%; more needs proof) |
| Payers needed for $1,000/month (extra income) | 250 → **12,500 active users** |
| Payers needed for $5,000/month (one salary) | 1,250 → **62,500 active users** |

At $4/month, a salary needs tens of thousands of active users. This is a volume business, so free distribution matters more than features.

### Unit economics *(assumptions; replace with real data)*
- **LTV** = $4 × ~0.9 margin (web payments, no app-store cut) × **4 months retained** (a low guess for consumer productivity) ≈ **$14**
- **To reach LTV:CAC ≥ 3:1, CAC must be ≤ ~$5.** Paid ads to students usually cost more than that per paying user (CPC ÷ conversion), so **paid acquisition will probably fail at this price.** Plan for organic channels only (Reddit, Discord, SEO, the shareable weekly card) unless the yearly plan or Founding price raises LTV.
- The $59/year plan raises LTV to ~$53 when it is paid up front. This is the strongest lever to test.

### Competitors, why you, why now
- **Price anchors (top 3 alternatives):** Todoist Pro, Tiimo or Structured (energy- and ADHD-focused planners), and a Notion template (one-time purchase). Check current prices on their pricing pages on Day 3. Test one price above the anchor.
- **Why you (one line):** the only daily planner that changes how much it asks of you based on your energy, with no red overdue badges, no streak resets and nothing to set up.
- **Why now (one line, weak — needs work):** burnout and anti-hustle culture, plus more students who identify with ADHD. This is a trend, not a recent change. Find a sharper "now" or accept this as a known weakness.
- **Warning sign check:** "no competitors" does not apply. Tiimo and Structured are direct competitors. That is good: it means people pay in this space.

---

## 6. Build, platform and legal risk

| Risk | Untangle | Action |
|---|---|---|
| Feasibility spike | Passed: the core loop works | None. The remaining hard part is cross-device sync reliability, which is also the paid feature. Test it with 5 real users before taking money for it |
| AI wrapper risk | Low: the core has no AI | Keep it that way. Do not make "AI plans your day" the main pitch; ChatGPT does that for free |
| Platform risk | Supabase (sync) and Vercel-style hosting | Low. Local-first means the app keeps working if sync fails |
| Platform choice | Web PWA | Good for fast tests: no gatekeeper, no 15–30% cut. If an iOS App Store version is planned later, a thin web wrapper risks rejection under guideline 4.2, and the app needs guest access and in-app account deletion (5.1.1(v)) |
| Legal | Accounts store tasks and notes; one pack tracks the menstrual cycle | **The Self-Care & Cycling pack stores health data**, which is sensitive under GDPR (Europe) and India's DPDP Act. Keep it local-only, or add explicit consent before it syncs. Add a privacy policy before taking payments |
| Market choice | Not decided: $ in docs, no country named | Pick one beachhead country for the sprint. India: quote ₹ (for example ₹99–₹299/month, UPI pre-order via Razorpay). US/EU: $ via Stripe Payment Links |

---

## 7. How the app is structured around the one job

The article says to build only what first users keep using. The app is organised in three layers so the sprint tests the core, not the extras.

| Layer | Features | Role in the sprint |
|---|---|---|
| **Core (what is being validated)** | Today: 1–3 top tasks, add bar, energy Low/Normal/High, end of day + "for tomorrow" note that returns the next morning | The hypothesis. Track Little Hire: mark ≥1 top task done on ≥3 of 7 days |
| **Support (feeds the core)** | Dump (write now, sort later), Ritual (small habits, no streak resets), overview tiles | Keep, but do not promote them on the smoke page |
| **Extras (hidden by default)** | Path (projects), Calendar, Packs (Money, Study, Self-Care) | Turned on from the account menu. Leave them out of the sprint messaging; check usage after launch |
| **Paid layer (the offer being tested)** | Cloud sync between phone and laptop; Founding Member pre-order | The only thing the price test asks people to pay for |

**Smoke-page structure (Day 5):** a headline in customers' own words (from Day 3 quotes) → a live `/app` demo with no sign-up → one call to action ("Pre-order Founding — $39, full refund" or "Join the waitlist") → after the click, an honest "We are still building sync" message → analytics.

---

## 8. The 7-day sprint for Untangle

| Day | Work | Output |
|---|---|---|
| **1** | Agree on the five lines (§1) and the goal (§5). Run one AI roast (RoastIdea or DontBuildThis). Do the bottom-up maths. Pick the beachhead country. Check data-law needs for the cycle pack | Signed-off five lines + **the scorecard thresholds written down before any data** |
| **2** | Google Trends (5 years) and keyword volume for §4 queries. Confirm a small site can rank. Second half: test sync with 2 devices | Search-demand note: go / weak |
| **3** | Collect 30+ quotes from Reddit and 2–3★ reviews (Todoist, TickTick, Notion, Tiimo, Structured). Set F5Bot alerts. Record competitor prices and traffic (Similarweb) | Quote bank → landing copy |
| **4** | 5–10 Mom Test calls, 10 minutes each, with people from the Day 3 threads. Ask about the last time they abandoned a planner, what they use now, and what they paid. Pitch only in the last 2 minutes | Interview notes: how many already pay or hack their own fix weekly |
| **5** | Update the landing page with customer words. One call to action. $39 refundable pre-order (Stripe Payment Link or Razorpay). Analytics (PostHog or Plausible; the app already sends `trackEvent`) | Live smoke test |
| **6** | 200–400 cold visitors from helpful posts in the subreddits and Discords above (and Indie Hackers / BetaList). No friends, family or followers. Optional: a small paid test of 2 headlines to learn CPC | Visitor, sign-up and pre-order counts by source |
| **7** | Score against Day 1 numbers (§9). Decide: Go, Pivot (angle or audience), or Kill | Decision + next step |

**After a Go:** run a concierge pilot with the first 5–10 paying users (weekly check-in, set up their first week with them). Build only the parts they keep using.

---

## 9. Go / Pivot / Kill scorecard (write these down on Day 1)

| Signal | Kill | Pivot | Go |
|---|---|---|---|
| Cold visitors in sample | < 100 | 100–200 | 200–400+ |
| Waitlist conversion (cold) | < 2% | 2–5% | > 8–10% |
| Pre-order / pricing clicks | 0–0.5% | 0.5–2% | > 2–5%, or **3–5 paid pre-orders** |
| Mom Test (10 people) | Polite praise, no current workaround | Real pain, but free tools solve it | **6+ already pay for a fix or hack their own weekly** |
| LTV:CAC | < 1:1 | 1:1–3:1 | ≥ 3:1 |
| `/app` behavior (Untangle-specific) | < 20% of visitors who open `/app` add a top task | 20–40% | > 40% add one, and some return on day 2 |

The last row is specific to Untangle: the live demo is a stronger signal than the waitlist. Track it with the existing `onboarding_step_viewed` / `capture_created` events.

Small-sample warning: at 200 visitors, 8% is 16 sign-ups, and 3 people move the rate by 1.5 points. Always read results by traffic source.

### Changes needed in the existing docs
- **GTM-AND-VALIDATION.md** sets a `≥ 12%` waitlist target and a "50% pick $4 or $7" WTP signal. Replace them with the thresholds above. Stated price choice is weak evidence; pre-orders are strong.
- **OFFER.md** promises a `.edu` discount, a 500-member cap and a 30-day refund. These are fine as a plan, but **do not show them on the smoke page** until each one is really in place.
- **CUSTOMER.md** has a broad ICP. Use the sharpened line 1 from §1.

---

## 10. After launch: real proof

- **Retention by weekly sign-up cohort.** A curve that levels off means a core group stays; one that keeps falling to zero is a leaky bucket. The Little Hire metric (≥1 top task on ≥3 of 7 days) is the leading indicator.
- **40% PMF test.** Ask active users: "How would you feel if you could no longer use Untangle?" If 40% or more say "very disappointed", you are close to product-market fit.
- Waitlists and pre-orders are promises. Retention is the proof.
