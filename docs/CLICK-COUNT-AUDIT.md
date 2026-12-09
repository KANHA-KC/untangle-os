# Untangle OS — Complete Click-Count & Action Audit

> **Scope:** Every button, form, modal, and feature in **Untangle OS** from a brand-new user's perspective (counting clicks from the current screen, or from `/` when entering `/app`).

---

## 1. Entry, Onboarding & Auth

| Action | Exact Click Path | Clicks | Notes / Shortcuts |
| :--- | :--- | :---: | :--- |
| **Enter workspace from Landing (`/`)** | `Open Desk` (or `Try Live Workspace`) | **1** | Lands directly in `/app` onboarding |
| **Skip onboarding immediately** | `Skip to sample workspace` | **1** | 2 clicks from `/` |
| **Complete 3-step onboarding** | Type dump → `Untangle this` → pick tracks → `Choose 3 anchors` → pick anchors → `Open Today` | **3** *(+ track/anchor taps)* | ~6–9 total taps with selections |
| **Sign up / Log in (Email)** | Profile icon → `Sign up` / `Log in` → fill form → `Create account` / `Log in` | **3** | 2 clicks if already on `/login` or `/signup` |
| **Sign in with Google** | Profile icon → `Log in` → `Continue with Google` | **3** | OAuth redirect back to `/app` |
| **Join Beta Waitlist (`/`)** | `Reserve Founding Beta` → fill email/options → `Reserve Founding Spot` | **2** | +1 click to `Copy` referral link |

---

## 2. Global Navigation, Theme & Modals

| Action | Exact Click Path | Clicks | Notes / Shortcuts |
| :--- | :--- | :---: | :--- |
| **Switch primary tab** (`Today`, `Ritual`, `Path`, `Dump`, `Calendar`, `Packs`) | Click tab in `TopNav` (or `MobileNav` bottom bar) | **1** | Or `⌘K` → click view |
| **Open Command Palette** | Click `Search or jump…` bar | **1** | `⌘K` / `Ctrl+K` (0 clicks) |
| **Switch Energy Mode from anywhere** | `⌘K` → click `Low` / `Mid` / `High` | **1** *(with `⌘K`)* | Or press `E` (0 clicks) |
| **Quick Brain Dump modal** | Mobile `+` FAB (or `⌘D`) → type → `Save to Dump` | **2** | `⌘D` + `Enter` on desktop |
| **Toggle Light / Dark mode** | Click Sun/Moon icon in `TopNav` | **1** | Circular view-transition |
| **Toggle Calendar / Packs tab visibility** | Profile/Settings menu → `Show Calendar tab` / `Show Life Packs tab` | **2** | — |
| **Re-run 3-min Untangle flow** | Profile menu → `Run 3-min Untangle flow` | **2** | — |
| **Fresh Start (archive stale tasks)** | Profile menu → `Fresh Start (archive stale)` → `Archive & clear` | **3** | — |
| **Install PWA (Desktop/Android)** | `Install App` on floating banner | **1** | `Dismiss` = 1 click |

---

## 3. Today View (`TodayView.tsx`)

| Action | Exact Click Path | Clicks | Notes |
| :--- | :--- | :---: | :--- |
| **Add / complete an Anchor** | `+ Add anchor` (or click Anchor 01–03 card) | **1** | — |
| **Switch week day (`Mon`–`Sun`)** | Click day pill in weekly strip | **1** | — |
| **Toggle timestamps** | Click `Show times` / `Hide times` | **1** | — |
| **Add scheduled task** | Type in `Add to schedule...` → (optional `AM`/`PM`/`Eve` = +2) → `+` | **1–3** | `Enter` submits directly |
| **Complete / Star / Delete task** | Click checkbox / Star icon / `×` on task row | **1** | — |
| **Roll remaining tasks to tomorrow** | `Wrap up today · Roll remaining to tomorrow` | **1** | — |
| **Change Energy Mode (`Low / Mid / High`)** | Click `Low` / `Mid` / `High` in Energy Check-In | **1** | Or press `E` |
| **Log daily feeling (`Calm / Steady / Tired`)** | Click pill in `Quick Ritual` | **1** | — |
| **Pin a Persistent Reminder** | Type in `Pin a reminder...` → `Enter` | **0** *(Enter)* | 1 click on checkbox/`×` to toggle/delete |
| **Save Quick Note to Dump** | Type in `Quick Note` → `Save to Dump` | **1** | — |
| **Save End-of-Day Closure** *(>= 5pm)* | Type win → `Close today` | **1** | `Edit` = 1 click |

---

## 4. Ritual View (`RhythmView.tsx`)

| Action | Exact Click Path | Clicks | Notes |
| :--- | :--- | :---: | :--- |
| **Create a new Ritual** | `+ New Ritual` (or `+ Add Ritual`) → type title → pick color → `Create` | **2–3** | — |
| **Log today / any day dot** | Click circle for today or Mon–Sun dot | **1** | — |
| **Delete a Ritual** | Click Trash icon on ritual card | **1** | — |
| **Save Weekly Reflection** | Pick feeling (`Light` / `Steady` / `Stretched`) → type note → `Save note` | **2** | — |

---

## 5. Path View (`PathView.tsx`)

| Action | Exact Click Path | Clicks | Notes |
| :--- | :--- | :---: | :--- |
| **Filter Tracks (`Active / Completed / Deleted`)** | Click filter pill in header | **1** | — |
| **Create a new Track** | `+ New Track` → type title/milestone → `Create` | **2** | — |
| **Add / toggle / delete a Track Step** | Type step → `+` (or click step checkbox / `×`) | **1** | — |
| **Edit / Park / Complete / Delete Track** | Click Pencil / Pause / Check / Trash on Track card | **1** | Promote from Parking Lot = 1 click |
| **Run 5-Minute Weekly Reset** | `Start Weekly Reset` → type notes → `Save Weekly Reset` | **2** | `Share Win` = 1 click |

---

## 6. Dump View (`DumpView.tsx`)

| Action | Exact Click Path | Clicks | Notes |
| :--- | :--- | :---: | :--- |
| **Create / switch folder (`Inbox / Pinned / Archive`)** | `+ New Note` or click folder tab | **1** | — |
| **Pin / Archive / Delete Note** | Click Pin / Archive (`1` click) or Trash → `Delete` (`2` clicks) | **1–2** | — |
| **Triage a line to Today / Track / Parking Lot / Calendar** | Hover/click line action → `Today` / `Track` (pick track = +1) / `Park` / `Cal` (pick day + `Pin` = +2) | **1–3** | — |

---

## 7. Calendar View (`CalendarView.tsx`)

| Action | Exact Click Path | Clicks | Notes |
| :--- | :--- | :---: | :--- |
| **Select day / switch `Day / Week / Month` / filter color** | Click day cell, view mode pill, or color dot | **1** | — |
| **Quick-add milestone on selected day** | Type title in right panel → `+` | **1** | Or `+ Add milestone` modal = 2 clicks |
| **Sync Google or Work Calendar (URL)** | `Sync Calendar` → paste `.ics` URL → `Sync from URL` | **2** | `Where do I find this?` = +1 click |
| **Import `.ics` file / Export `.ics`** | `Sync Calendar` → `Upload .ics file` or `Export Untangle .ics` | **2** | — |

---

## 8. Packs View (`PacksView.tsx` & `PmosPackCard.tsx`)

| Action | Exact Click Path | Clicks | Notes |
| :--- | :--- | :---: | :--- |
| **Toggle any Pack On/Off** | Click Pack card or `On`/`Off` pill | **1** | — |
| **Study Pack: Start/Pause/Reset Pomodoro** | Click `Play` / `Pause` / `Reset` | **1** | Add assignment = 1 click (`+`) |
| **Money Pack: Set cap / Add expense** | `Set cap` → enter amount → `Save` (**2**); Expense: fill → `+ Add` (**1**) | **1–2** | — |
| **Meals Pack: Edit day meal** | Type in day input | **0** | Auto-saves |
| **PMOS Pack: Log Period started today** | `Period started today` | **1** | Past date: `Log past start` → date → `Add Day 1` (**3**) |
| **PMOS Pack: 15-Second Check-In** | Step 1 (flow + energy) → `Next: Signals →` → Step 2 → `Next: Care →` → Step 3 → `Save check-in` | **3** *(step transitions)* + pill taps | — |
| **PMOS Pack: Apply Energy / Pin Window / Start Experiment / Doctor Export** | `Apply [x] energy to Today` / `Pin to Calendar` / `+ [Preset]` / `Doctor Summary` / `CSV` | **1** | — |
| **Create Custom Pack** | `+ New Pack` → title/blocks → `Create Pack` | **2** *(+ block toggles)* | — |
| **Import / Export / Remove Custom Pack** | `Import Pack` (**1**); `Export JSON` (**1**); Trash → `Delete` (**2**) | **1–2** | — |

---

## Summary
- Almost every core daily action in Untangle OS is **1–2 clicks** (and **0–1** with `⌘K`, `⌘D`, `E`, and `Enter`).
- Higher-click flows are intentional: **3-step Onboarding**, **3-step PMOS Check-In**, and **2-click destructive confirmations** (`Fresh Start`, `Delete Note`, `Remove Custom Pack`) to prevent accidental data loss.
