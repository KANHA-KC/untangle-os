# Untangle OS — Positioning & Messaging Strategy

> **Beachhead Segment:** College Students & Early-Career Young Adults (Ages 18–25)  
> **Frameworks Applied:** *Obviously Awesome* (April Dunford) & *StoryBrand SB7* (Donald Miller)

---

## 1. Obviously Awesome Positioning Canvas

| Component | Decision |
| :--- | :--- |
| **Competitive Alternatives** | 1. Blank-canvas tools (Notion, Obsidian) that require hours of setup.<br>2. Punitive to-do/habit apps (Todoist, TickTick, Streaks) with red overdue badges.<br>3. Doing nothing / scattered Notes app + mental overload. |
| **Unique Attributes** | 1. **Energy-Aware Execution (`Low / Mid / High`)**: Automatically adjusts daily expectations instead of punishing low-energy days.<br>2. **Max 3 Active Life Tracks + Parking Lot**: Prevents overcommitting while keeping paused goals safe.<br>3. **7-Day Stacked-Stone Visual + Zero Red Overdue Text**: Non-punitive momentum tracking.<br>4. **60-Second Brain Dump → Track Triage**: Converts mental clutter into structured action without blank-page paralysis.<br>5. **Modular Life Packs**: Plug-in modules (`Study & Deep Work`, `Money Reality Check`, `Health & Meals`, `Self-Care & Cycling`) instead of rigid tabs. |
| **Value Themes** | 1. **Clarity in 60 seconds** (offload chaos without building a system).<br>2. **Guilt-free momentum** (make progress even on 20% energy days).<br>3. **One calm desk** (classes, internships, money, and life in 2–3 tracks). |
| **Best-Fit Customers** | Overwhelmed 18–25 year-olds juggling classes, internships, side projects, and irregular schedules—especially those who have abandoned Notion templates or streak-based planners out of burnout. |
| **Market Category** | **Calm, Energy-Aware Daily Workspace** (reframes away from crowded "To-Do List" or "Complex Second Brain" categories). |
| **Relevant Trends** | Rising burnout & anti-hustle productivity; ADHD-friendly / neurodivergent-friendly software; local-first privacy + calm tech. |
| **Positioning Statement** | For college students and early-career adults (18–25) burned out by rigid planners and blank-canvas templates, **Untangle OS** is the calm, energy-aware daily workspace that turns scattered thoughts into 2–3 clear life tracks—without red overdue badges or broken streaks. |

---

## 2. StoryBrand SB7 BrandScript

1. **A Character (The Hero):** A 18–25 year-old student or early-career builder who wants to stay on top of classes, internships, money, and personal goals—and feel in control of their week without burning out.
2. **Has a Problem:**
   - **External:** Tasks, deadlines, expenses, and ideas are scattered across Notes, calendars, and half-finished Notion setups.
   - **Internal:** Constant low-grade anxiety, decision fatigue, and guilt every time a red "overdue" badge appears or a streak breaks.
   - **Philosophical:** Your life isn't a corporate sprint—you shouldn't be punished by your planner for having a low-energy day.
   - **The Villain:** *Punitive, one-size-fits-all productivity software.*
3. **And Meets a Guide (Untangle OS):**
   - **Empathy:** Built for fluid, irregular schedules—where some days are 100% focus and some days are 20% survival.
   - **Authority:** Grounded in non-punitive psychology, energy-paced execution, and local-first speed (`Cmd+K`, 60-second onboarding).
4. **Who Gives Them a Plan (3 Steps):**
   1. **Dump the noise** — Offload everything in your head in 60 seconds.
   2. **Pick 2–3 Tracks** — Focus on what matters this season; park the rest guilt-free.
   3. **Match your energy** — Toggle Low, Mid, or High energy each morning and protect your Top 3 Anchors.
5. **And Calls Them to Action:**
   - **Direct CTA:** *Join the Founding Beta Waitlist* (or *Try the Live Workspace* immediately—zero signup friction).
   - **Transitional CTA:** *Explore the interactive demo* / *See Founding Member perks*.
6. **That Helps Them Avoid Failure:**
   - Stop abandoning planners every three weeks, stop staring at 47 overdue tasks, and stop letting irregular schedules derail your semester or job search.
7. **And Ends in Success:**
   - A quiet, warm-lit digital desk where you know your Top 3 Anchors, your money and study rhythms are visible, and every day you show up adds another balanced stone to your week.

### Cocktail-Party One-Liner
> *"Most planners punish you with red overdue badges the moment you have an off day. Untangle OS is a calm, energy-aware workspace for students and young adults that turns your brain dump into 2–3 clear life tracks—and adapts to your energy."*

## Key Messages
In-app copy, Phase 6 (made-to-stick), 2026-12-11. All copy follows ASD-STE100 (docs/WORDING-GUIDE.md). SUCCESs score of in-app copy: 5/10 → 7/10 (Simple 8, Unexpected 3, Concrete 7, Credible 7, Emotional 6, Stories 1 — stories do not fit microcopy, by design).

| Surface | Commander's Intent | Message | Status |
|---|---|---|---|
| Setup step 1 | Get it all out of your head | "Write everything you must do. Write 1 task on each line. You do not need to sort them now." | done |
| Today, no top tasks | Pick the 1 thing that matters | "What is the 1 task that makes today a good day? Add it here. You can add 2 more." | done |
| Today, tasks left from yesterday | No guilt | "2 tasks from yesterday are not done. Move them to today or remove them." | done |
| Ritual intro | Small and forgiving | "Mark a habit when you do it. A missed day does not reset your count." (true: count is total days) | done (verified) |
| Ritual, no habits | Start tiny | "No habits yet. Start with 1 small habit, for example: drink a glass of water after you wake up." | done (verified) |
| Path, no projects | One real goal | "No active projects. Add 1 thing you want to finish this month, for example: Finish my CV." | done (verified) |
| Dump intro | Write now, sort later | "Write it here now. Sort it later. Press ⌘D to write a note from any tab." | done (verified) |
| Login / sign-up / reset errors (14 strings) | Say what to do next; never show raw service text | e.g. "The password is not correct. Try again, or reset your password." · "Something went wrong. Your tasks are safe on this device. Try again." | done (code only; not triggered live) |
| Pack import errors | Say how to fix it | "This file is not a pack. A pack file must have a title and blocks." · "We cannot read this file. Use a .json pack file." | done |

### Upsell surface: guest sign-up nudge (Phase 7, influence-psychology, 2026-12-11)
Only in-app persuasion surface. Shows on Today for a guest after a task is done, until "Not now".

| Surface | Lead principle | Message | Claim check | Status |
|---|---|---|---|---|
| Guest sign-up nudge | Commitment (right after the first done task) + honest loss risk | "You did your first top task. Keep it safe." / "Now your tasks are only in this browser. Log in to keep them and see them on your phone and laptop." / "If your account already has tasks, those tasks show instead." | Only in this browser: true (guest data is localStorage). Phone and laptop: true only with Supabase, so the nudge now shows only when Supabase is configured. Keep them: true for a new account (guest data uploads); for an existing account the cloud copy wins, stated in the caveat line. No scarcity, no user counts, no "free" claim. | done (verified) |

Reversibility: "Not now" (44pt tap area on touch) hides it for good on this device; log in stays in the account menu. Score: 5/10 → 9/10 (passes the transparency test: it still works if the user knows the strategy).
