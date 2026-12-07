# Untangle OS — Product & UI Specification
# Untangle OS — Product & UI Specification

**Version:** 1.1  
**Platform Strategy:** Laptop-First (Desktop Web / macOS / Windows) with Mobile Companion (iOS / Android)  
**Target Audience:** Ages 9–30 (Students, College/Early-Career, Young Adults navigating life transitions)

---

## 1. Product Vision & Core Problem

### The Problem
People between ages 9 and 30 who are juggling school, career pivots, side projects, finances, and personal habits rarely fail because they lack a to-do list. They fail because traditional planners:
- **Amplify decision fatigue** with blank canvases, nested folders, and rigid tabs.
- **Trigger guilt and abandonment** through red "overdue" badges, broken streaks, and harsh daily completion percentages.
- **Force one-size-fits-all structures** (e.g., fixed skincare or meal tabs) onto users whose lives are still fluid and evolving.

### The Solution
**Untangle OS** is a calm, warm-minimalist workspace designed to help overwhelmed users **offload mental clutter, pick 2–3 clear life tracks, and build sustainable daily momentum**—without punishment when they have a low-energy day.

### Audience Adaptation (Ages 9–30)
| Segment | Primary Needs | Default Active Packs |
| :--- | :--- | :--- |
| **Ages 9–17 (Students / Teens)** | Homework clarity, exam countdowns, simple after-school rhythm, pocket money | `Study & Deep Work`, `Health & Meals` |
| **Ages 18–23 (College / Early Adult)** | Balancing classes, internships, social life, irregular schedules, stipends | `Study & Deep Work`, `Money Reality Check` |
| **Ages 24–30 (Career / Life Pivot)** | Untangling competing goals, career/side-hustle balance, bills, self-care routines | `Money Reality Check`, `Self-Care & Cycling` |

---

## 2. Platform Strategy: Laptop-First, Mobile-Companion

The product is intentionally **laptop-first** because untangling your life, reviewing your week, and organizing competing priorities require spatial breathing room and focused attention. Mobile exists to protect that clarity on the go.

### Laptop (Primary Workspace)
- **Role:** Deep planning, brain-dump triage, Path management, Weekly Reset, and full Bento-grid daily execution.
- **Layout:** Multi-column Bento grid (3 columns on `Today`, 2–3 columns on `Path` and `Packs`), persistent top navigation bar, and generous card margins.
- **Interaction:** Keyboard-first (`Cmd/Ctrl + K` command palette, `Cmd/Ctrl + D` quick dump, `E` to cycle Energy Modes, drag-and-drop task triage).

### Mobile (Companion App)
- **Role:** Zero-friction capture, quick check-offs, and calm "what's next?" awareness away from the desk.
- **Layout:** Single-column vertical stack with a 4-item bottom tab bar (`Today`, `Dump`, `Path`, `Packs`), `safe-area-inset` respected on all fixed bars, and a floating `+` capture button (`aria-label="Quick brain dump"`).
- **Key Mobile-Only Perks:** Voice-to-text brain dumps, home-screen widget showing only the **Top 3 Anchors**, and one-tap **Low-Energy Mode** toggle.
- **Sync:** Local-first with instant cloud sync (`Synced` status indicator in top-right) so anything captured on mobile is immediately ready to triage on the laptop.

---

## 3. Design System & Visual Identity

Untangle OS should feel like a **warm, well-lit wooden desk**—grounded, tactile, and quiet—never a sterile corporate spreadsheet or a neon gamified tracker.

### Color Tokens & Surface Stepping
All surfaces use warm neutrals with subtle, deliberate contrast steps. **Limit accent usage to one primary accent per view** so the eye knows where to rest.

| Token | Light Mode (Default) | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#FAF8F5` (Warm Cream) | `#161514` (Deep Warm Charcoal) | App background |
| `--bg-surface` | `#FFFFFF` (Crisp White) | `#201F1D` (Elevated Charcoal) | Bento cards, modals |
| `--bg-subtle` | `#F3EFE9` (Soft Linen) | `#2A2825` (Muted Stone) | Hover states, inactive pills, Parking Lot |
| `--border-hairline` | `#EAE6DF` | `#2E2C29` | `1px solid` card and divider borders |
| `--text-primary` | `#1C1B1A` (Deep Charcoal) | `#F4F1EC` (Warm Off-White) | Headings, active labels, primary copy |
| `--text-secondary` | `#6E6A65` (Warm Slate) | `#9E9890` (Soft Ash) | Helper text, timestamps, metadata |
| `--accent-terracotta` | `#D97757` | `#E08567` | Top 3 Anchors, gentle spending alerts |
| `--accent-sage` | `#7A9E7E` | `#89AD8D` | Completed anchors, balanced rhythms |
| `--accent-ochre` | `#E5B869` | `#E5B869` | Mid-energy states, soft reminders |
| `--accent-slate` | `#7B9BBF` | `#8BA9CB` | Deep work, study blocks, calm notes |

> **Anti-Slop Constraint:** No decorative gradients, no purple/multicolor glows, and no heavy drop shadows. Depth comes from crisp `1px` hairline borders and subtle surface stepping.

### Typography & Rhythm
- **Font Pairing:** Clean geometric sans-serif (*Plus Jakarta Sans* or *Inter*) for UI, controls, and body; optional warm serif (*Newsreader* or *Instrument Serif*) reserved strictly for the daily greeting and Weekly Reset prompts.
- **Optical & Layout Rules:**
  - Headings use `text-wrap: balance`; body and helper copy use `text-wrap: pretty`.
  - All numbers—timers, money amounts, countdowns, and dates—use `font-variant-numeric: tabular-nums` so digits never jitter during updates.
  - Dense list items truncate cleanly (`truncate` / `line-clamp-2`) rather than breaking card geometry.
- **Corner Radius:** `16px`–`20px` for Bento cards, `10px`–`12px` for inner task rows, and `999px` pill geometry for navigation tabs and category tags.

### Accessibility & Non-Punitive Visuals
- **Contrast & Focus:** All text meets WCAG 2.2 AA (`≥ 4.5:1` for body, `≥ 3:1` for UI elements). Keyboard focus uses a clear `2px` offset ring in `--text-primary`. Every icon-only button carries an explicit `aria-label`.
- **7-Day Stacked-Stone Visual:** Replaces harsh daily `%` scores. Each balanced stone represents a day the user engaged with at least one anchor—missing a day never knocks the stack down.
- **Zero Red Overdue Text:** Unfinished items never turn red. They softly prompt *"Bring to today?"* or *"Move to Parking Lot?"*

---

## 4. Motion, Interaction Craft & The Thread Loader

Motion in Untangle OS is **frequency-gated and purposeful**. Every animation must answer *why* it moves; if a user triggers it dozens of times a day, it stays instant.

### Animation Budget & Easing Tokens
```css
:root {
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);       /* Entrances, exits, state feedback */
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);   /* On-screen morphing & thread untangling */
}
```

| Interaction | Frequency | Motion Rule |
| :--- | :--- | :--- |
| `Cmd/Ctrl + K`, `Cmd/Ctrl + D`, `E` toggle | 100+ times/day | **Zero animation.** Instantaneous open/close so keyboard flow never feels sluggish. |
| Button press / Anchor check-off | Tens of times/day | Tactile `:active` press (`transform: scale(0.97)`, `120ms var(--ease-out)`). |
| Popovers, triage bar, dropdowns | Occasional | Scale from `0.96` + `opacity: 0` anchored to `transform-origin` of trigger (`160ms var(--ease-out)`). |
| Modals & Weekly Reset drawer | Occasional | Centered entrance from `scale(0.97)` + `opacity: 0` (`220ms var(--ease-out)`). |
| Onboarding & Fresh Start transitions | Rare / Milestone | **Signature Untangle Thread Loader** (see below). |

- **Compositor-Only:** Animate `transform`, `opacity`, and SVG `stroke-dashoffset` only. Never animate `width`, `height`, `margin`, or large `blur()`.
- **Reduced Motion:** When `prefers-reduced-motion: reduce` is active, all transitions collapse to `0ms`–`100ms` opacity fades, and looping loaders switch to a calm static state.

---

### Signature Component: The Untangle Thread Loader

Instead of a generic spinning circle—which subconsciously signals *waiting* or *anxiety*—Untangle OS uses a **Thread Loader** that visually performs the product's core promise: **untangling a mixed, knotted thread into a single calm line.**

#### When to Use (and When Not To)
- **Use for intentional transitions:**
  1. **Onboarding Sort:** Converting the user's raw Brain Dump into structured Tracks (Step 1 → Step 2).
  2. **Fresh Start Reset:** Archiving stale clutter and preparing a clean `Today` canvas.
  3. **Initial Workspace Cold-Load / Manual Sync:** When hydrating local-first data across devices.
- **Do NOT use for:** Everyday card loading or tab switches—use structural skeleton placeholders (`--bg-subtle` rounded blocks) for instant perceived speed.

#### Visual Anatomy & Choreography
1. **State 1 — Mixed Thread (`0%–35%`):** Two or three overlapping, loosely knotted Bézier curves (`1.75px` stroke, `stroke-linecap: round`, `--text-primary` with one subtle `--accent-terracotta` strand) gently breathe in the center of the canvas.
2. **State 2 — The Pull (`35%–80%`):** Using `--ease-in-out`, the loops smoothly uncross and pull taut horizontally, converging into a single unified path.
3. **State 3 — Single Line (`80%–100%`):** The path settles into one crisp, calm horizontal line (`120px` wide) that either fades out as the `Today` Bento grid settles in, or acts as a subtle progress anchor.
4. **Paired Microcopy (Rotating, Grounded):**
   - *"Sorting the noise..."*
   - *"Pulling out what matters today..."*
   - *"Clearing your desk..."*

#### Reference Implementation (SVG + CSS)
```html
<div class="untangle-loader" role="status" aria-live="polite" aria-label="Untangling your workspace">
  <svg class="untangle-svg" viewBox="0 0 160 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <!-- Background calm baseline (revealed as thread straightens) -->
    <path
      class="thread-line"
      d="M 16 24 L 144 24"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
    />
    <!-- Mixed tangled thread that unravels via stroke-dashoffset -->
    <path
      class="thread-tangle"
      d="M 16 24 C 36 8, 52 40, 68 20 C 80 6, 72 42, 92 26 C 108 12, 122 36, 144 24"
      stroke="#D97757"
      stroke-width="1.75"
      stroke-linecap="round"
    />
  </svg>
  <p class="untangle-caption">Sorting the noise...</p>
</div>
```

```css
.untangle-loader {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: #1C1B1A;
}

.untangle-svg {
  width: 160px;
  height: 48px;
}

.thread-tangle {
  stroke-dasharray: 180;
  stroke-dashoffset: 0;
  animation: untangle-pull 1.4s cubic-bezier(0.77, 0, 0.175, 1) infinite alternate;
}

.thread-line {
  opacity: 0.18;
  stroke-dasharray: 128;
  stroke-dashoffset: 128;
  animation: untangle-settle 1.4s cubic-bezier(0.77, 0, 0.175, 1) infinite alternate;
}

.untangle-caption {
  font-size: 0.875rem;
  color: #6E6A65;
  margin: 0;
}

@keyframes untangle-pull {
  0%   { stroke-dashoffset: 0; opacity: 1; }
  65%  { stroke-dashoffset: 180; opacity: 0.35; }
  100% { stroke-dashoffset: 180; opacity: 0; }
}

@keyframes untangle-settle {
  0%   { stroke-dashoffset: 128; opacity: 0.12; }
  55%  { stroke-dashoffset: 0; opacity: 0.85; }
  100% { stroke-dashoffset: 0; opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .thread-tangle { display: none; }
  .thread-line {
    animation: none;
    stroke-dashoffset: 0;
    opacity: 0.7;
  }
}
```

---

## 5. UX Writing & Voice Guidelines

Untangle OS speaks like a **calm, observant friend sitting beside you at a desk**—never like a drill sergeant, a corporate HR bot, or a hustle-culture app.

### Voice Principles
1. **Warm, not preachy:** Acknowledge low-energy days without lecturing. Never say *"You can do this!"* or *"Don't break your chain!"*
2. **Action-first, zero guilt:** Frame unfinished work as a neutral choice, not a failure.
3. **Plain language:** Short sentences, concrete verbs (`Park`, `Bring forward`, `Let go`), no productivity jargon (`KPI`, `synergy`, `backlog`).
4. **One clear next action in empty states:** Every empty card tells the user what belongs there and offers a single button to start.

### Microcopy Reference (Before → After)
| Context | Generic / Punitive (Avoid) | Untangle OS Copy (Use) |
| :--- | :--- | :--- |
| **Yesterday's unfinished tasks** | *"3 overdue tasks!"* | *"3 items from yesterday — bring them forward or let them go."* |
| **Zero tasks completed** | *"0% completed today"* | *"Start with one small anchor."* |
| **Empty `Today` Anchors** | *"No tasks found. Click + to create."* | *"Pick up to 3 things that would make today feel enough."* + `[Choose 3 anchors]` |
| **Empty `Dump` Inbox** | *"Your inbox is empty."* | *"Mind feels clear. Drop a stray thought anytime with ⌘D."* |
| **Empty `Parking Lot`** | *"No items in backlog."* | *"Ideas that aren't for this week live here—safe and out of your way."* |
| **Adding a 5th Active Track** | *"Error: Maximum 4 tracks allowed."* | *"You already have 4 active tracks. Pause one to protect your focus?"* |
| **Returning after 2+ weeks away** | *"Welcome back! You have 27 overdue items."* | *"Been a minute. Want a clean desk? We'll tuck old items into Dump."* + `[Fresh Start]` |

---

## 6. Information Architecture & Navigation

### Top Navigation Bar (Laptop)
- **Left:** Minimal circular thread mark (returns to `Today`).
- **Center-Left (4 Core Pillars + Packs):**
  1. `Today` — Daily execution & energy-aware dashboard
  2. `Path` — Life tracks, milestones, and the "Not Now" Parking Lot
  3. `Dump` — Frictionless notes, sketches, and 1-click triage inbox
  4. `Calendar` — Monthly/weekly overview & highlights
  5. `Packs` *(Dropdown or expandable tabs)* — Opt-in modules (`Money`, `Study`, `Routines`, `Groceries`)
- **Right Utilities:** Language (`EN`), Theme (`Light`/`Dark`), Sync status (`Synced`), and Profile/Settings.

### Progressive Disclosure
To prevent Day-1 overwhelm, new users only see **`Today`**, **`Path`**, and **`Dump`**. `Calendar` and `Life Packs` are unlocked via simple toggles whenever the user is ready.

---

## 7. Detailed Screen-by-Screen Specification

### 7.1 Onboarding: The 3-Minute Untangle Flow
Instead of dropping users into an empty dashboard, first launch runs a guided 3-step laptop flow:
1. **Brain Dump:** *"Write down everything currently weighing on your mind—school, work, errands, random ideas."* (Freeform text lines, one per thought).
2. **Pick Your Tracks (Max 3):** *(Transitions through the Untangle Thread Loader)* Group those items into up to 3 active life lanes (e.g., *College*, *Fitness*, *Career Pivot*). Everything else automatically moves into the **Parking Lot**.
3. **Set Today's 3 Anchors:** *"Choose 3 small, realistic actions for today."* The app immediately generates the populated `Today` dashboard.

---

### 7.2 Today (Calm Execution Dashboard)

#### Laptop Layout (Hero + 3-Column Bento Grid)
- **Hero Header:**
  - Personalized greeting (*"Good morning, [Name]"*) + Date & active day context (*"Mon, Dec 7 · Study focus"*).
  - **The Rule of 3 (Center):** Three prominent anchor cards. Checking these off completes the day's core goal.
  - **7-Day Stacked-Stone Graphic (Right):** Shows rolling weekly consistency across `Anchors`, `Rhythm`, and `Energy`.
- **Weekly Strip:** Horizontal `Mon`–`Sun` pill bar with the active day in solid charcoal (`--text-primary`).
- **Column 1 (Left) — Flexible Schedule:**
  - Defaults to **Morning**, **Afternoon**, and **Evening** blocks (users can toggle exact timestamps like `9:00 am` if desired).
  - End-of-day **Roll Over** button at the bottom of the card (*"Wrap up today"*).
- **Column 2 (Middle) — Check-In & Active Rhythm:**
  - **Adaptive Energy Selector (`Low` / `Mid` / `High`):**
    - *High:* Full dashboard visible.
    - *Mid:* Standard view.
    - *Low:* Automatically dims/collapses non-essential habits and secondary tasks, leaving only the 3 Anchors and basic self-care.
  - **Quick Trackers:** Compact water/movement/mood check-in + today's active Pack snippet (e.g., today's study block or skincare night).
- **Column 3 (Right) — Coming Up, Habits & Daily Note:**
  - **Coming Up:** Next 7 days of key deadlines/events.
  - **Persistent Reminders:** Items that stay gently pinned until checked off.
  - **Weekly Habit Dots:** 3–5 max habits displayed as a clean 7-dot weekly row.
  - **Quick Note:** Mini scratchpad that syncs directly to `Dump`.

#### Mobile Adaptation
- Stacked single column: **Energy Toggle** → **Top 3 Anchors** → **Current Time Block** (auto-expands Morning/Afternoon/Evening based on clock) → **Quick Capture Bar**.

---

### 7.3 Path (Direction & Priority Clarity)

#### Laptop Layout
- **Top Section — Active Tracks (Grid of 2–4 Cards):**
  - Each Track card displays: Track Title, Current Milestone, a simple visual progress bar, and the next 2–3 actionable steps.
  - Enforces a soft cap of **4 Active Tracks** with a gentle prompt before adding a 5th.
- **Bottom Split:**
  - **Left — The "Not Now" Parking Lot:** A calm list of future ideas, hobbies, and goals. Users can promote an item to an Active Track anytime.
  - **Right — Weekly Reset Card:** Launches a guided 5-minute Sunday review modal:
    1. *What drained your energy this week?*
    2. *What actually moved the needle?*
    3. *Confirm your 3 Active Tracks & Roll Over or Let Go of stale tasks.*

#### Mobile Adaptation
- Horizontally swipeable Track cards at the top, followed by a collapsible Parking Lot list.

---

### 7.4 Dump (Frictionless Mental Declutter)

#### Laptop Layout (2-Column Workspace)
- **Left Sidebar:** Inbox (`Unsorted`), pinned notes, and folders/tags.
- **Right Canvas:** Clean white editor with hybrid toolbar (`Type`, `Pen`, `Marker`, `Eraser`, `H1–H3`, checklists, links).
- **One-Click Triage:** Highlighting any line or block reveals a floating action bar:
  - `→ Send to Today`
  - `→ Add to Path Track`
  - `→ Park for Later`
  - `→ Schedule on Calendar`

#### Mobile Adaptation
- Opens directly into a fast capture sheet (Keyboard + Voice-to-Text + Quick Doodle). Triaging is saved for laptop sessions or done via simple swipe gestures.

---

### 7.5 Calendar & Modular Life Packs

#### Calendar
- **Laptop:** Full 7-column monthly grid with clean inline event pills and a bottom **"This Month's Highlights"** card.
- **Mobile:** Compact monthly strip + scrollable daily agenda list.

#### Opt-In Life Packs (Toggleable in Settings)
1. **Study & Deep Work Pack:** Assignment/exam countdowns, built-in Pomodoro timer card (`tabular-nums`), and subject-based focus blocks.
2. **Money Reality Check Pack:**
   - Hero metric: **"Safe to Spend This Week"** (replaces complex accounting).
   - Quick expense logger with category pills (`Food`, `Transit`, `Bills`, `Fun`), recurring subscriptions list, and a simple *"Where it went"* horizontal bar chart.
3. **Health & Meals Pack:** Simple weekly meal board (`Mon`–`Sun` with `Copy last week`), linked grocery checklist, and basic workout/sleep logging.
4. **Self-Care & Cycling Pack:** A generalized 7-day rotation engine (e.g., *Mon: Push / Retinol*, *Tue: Pull / Recovery*) that works for skincare, gym splits, haircare, or rotating study subjects.

---

## 8. Key Anti-Burnout & Keyboard Mechanics

- **Soft Reset ("Fresh Start"):** If a user disappears for 2+ weeks and returns to a cluttered workspace, a single **"Fresh Start"** action triggers a confirmation `AlertDialog`, archives all stale tasks into a dated `Dump` note (showing the Thread Loader briefly), and opens a clean `Today` view.
- **Keyboard-First Speed (Laptop):**
  - `Cmd/Ctrl + K`: Global jump & quick-add (instant, no animation)
  - `Cmd/Ctrl + D`: Instant brain dump modal from any screen (instant, no animation)
  - `E`: Cycle Energy Mode (`Low` / `Mid` / `High`)

---

## 9. High-Level Data Model

```text
User
 ├── settings (theme, language, active_packs[], energy_mode)
 ├── tracks[] (id, title, status: active|parked, milestone, color)
 ├── tasks[] (id, title, is_anchor, time_block: morning|afternoon|evening, track_id?, status, rolled_over_count)
 ├── dump_notes[] (id, content_blocks, sketches, created_at, triaged: bool)
 ├── habits[] (id, title, weekly_log[7], show_in_low_energy: bool)
 ├── weekly_resets[] (week_start, drained_note, win_note, highlights)
 └── pack_data (money_entries[], bills[], meal_plan[], cycle_routines[])
```

---

## 10. Phased MVP Roadmap

### Phase 1: The Core Untangle Loop (Laptop Web + Responsive Mobile)
- 3-Minute Untangle Onboarding + Signature Thread Loader
- `Today` Bento Dashboard (Rule of 3, Flexible Blocks, Energy Mode, Roll Over)
- `Path` (Active Tracks + Parking Lot + Weekly Reset)
- `Dump` (Text notes + 1-click triage)

### Phase 2: Modular Life Packs & Calendar
- `Calendar` monthly view + highlights
- `Money Reality Check` Pack
- `Study & Deep Work` Pack
- `Self-Care & Cycling` & `Health & Meals` Packs

### Phase 3: Native Desktop & Mobile Companion Polish
- Dedicated macOS/Windows desktop wrapper (Electron/Tauri) with offline-first sync
- Native iOS/Android companion app with Voice Dump and Home Screen Anchor Widgets
- Gentle weekly insights (e.g., *"You complete 2x more anchors when you keep Active Tracks under 3"*)
