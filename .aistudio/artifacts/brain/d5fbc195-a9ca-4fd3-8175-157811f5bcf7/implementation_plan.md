# Toggleable Prayer Logging, "Don't Remember" Clarification & Interactive Daily Widgets Tab

This plan adds two major upgrades to the Salaat Tracker experience: (1) friction-free correction when logging prayers by tapping an already-selected status to clear it, paired with unambiguous "I don't remember" (`—`) semantics across logging and analytics; and (2) a new interactive Arabic Widgets tab (**بطاقات الأداء اليومي**) featuring a selectable 7/14/30-day prayer-by-prayer matrix, Quran quarters read widget, and Nawafil & Adhkar widgets where every day cell can be edited directly.

---

## User Review & Critical Decisions

> [!IMPORTANT] The following product and interaction choices were confirmed during Phase 1 clarification and govern this implementation:

- **Tab Label**: The new sidebar tab will be titled **بطاقات الأداء اليومي** in Arabic.
- **Timeframe Control**: All widgets in the new tab will share a selectable **7, 14, or 30 days** (`آخر ٧ أيام` / `آخر ١٤ يوم` / `آخر ٣٠ يوم`) range toggle.
- **Direct Cell Editing**: Day cells across the prayer-by-prayer matrix, Quran quarters widget, and Nawafil widgets are directly clickable to log, edit, or clear entries for any historical day in the range.
- **Uncertain (`—`) Representation**: The "I don't remember" (`—`) status will appear as a distinct gray/amber uncertain visual state across both the prayer-by-prayer widget matrix and the Statistics breakdown rather than being merged into missed prayers.

---

## 1. Overview & Core Concept

- **What It Does**:
  - Allows users to undo an accidental prayer status selection by clicking the active button a second time to revert that prayer to **غير مسجلة** (Not Logged).
  - Clarifies the **`—`** option everywhere as **"لا أتذكر"** (meaning *"I don't remember if I prayed it on time, in congregation, or missed it"*), separating it visually and statistically from confirmed missed prayers (`×`).
  - Introduces a dedicated **بطاقات الأداء اليومي** tab displaying modular, interactive widgets for **every loggable entity** in the app: the 5 daily prayers (arranged *prayer-by-prayer × day* so weak spots like Fajr delays or missed Asr jump out visually), **quarters of Quran read** (`أرباع القرآن المقروءة`), and **Nawafil & daily habits** (`السنن الرواتب والوتر والأذكار`).
- **Target Audience / Persona**: Daily prayer and Quran observers using the RTL Arabic web app in either Light Mode or Night Mode who want rapid pattern diagnosis across individual prayers and quick inline corrections without navigating day-by-day through the main log card.
- **Key Value**: Transforms raw daily logs into an actionable, editable multi-week diagnostic board—solving both accidental taps and blind spots caused by day-aggregated heatmaps.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Toggle-to-Remove & Uncertain Status Flow (Daily Log Card)**:
   - User opens **صلاتي** and taps a status (`جماعة`, `في وقتها`, `متأخر`, `×`, or `—`).
   - If the user taps the *already active* status button again, the prayer immediately reverts to `غير مسجلة` (unlogged), restoring neutral row styling.
   - The `—` button displays both the **`—`** glyph and a concise Arabic label (`لا أتذكر`) with a clear descriptive tooltip/legend explaining that it marks uncertainty about performance, timeliness, or congregation.

2. **Prayer-by-Prayer & Habit Diagnostics Flow (New Widgets Tab)**:
   - User selects **بطاقات الأداء اليومي** from the collapsible right-hand navigation sidebar.
   - A compact top toolbar lets the user switch between **آخر ٧ أيام**, **آخر ١٤ يوم**, and **آخر ٣٠ يوم**, alongside a shared compact symbol/color legend.
   - **Prayer-by-Prayer × Day Matrix Widget**: Displays 5 horizontal rows (`الفجر`, `الظهر`, `العصر`, `المغرب`, `العشاء`) against daily date columns (ordered cleanly in RTL with sticky prayer labels and day-of-month headers). Each cell uses distinct shape + color + symbol encoding so state is never conveyed by color alone:
     - **جماعة**: Forest green fill with congregation icon.
     - **في وقتها**: Emerald fill with check icon.
     - **متأخر / قضاء**: Warm gold fill with clock icon.
     - **غير مؤداة (`×`)**: Rose crimson fill with `×` mark.
     - **لا أتذكر (`—`)**: Distinct muted amber/gray bordered neutral cell displaying `—`.
     - **غير مسجلة**: Hairline empty cell.
   - **Direct Cell Editing Popover**: Clicking any `(prayer, day)` cell opens an anchored compact status selector popover right next to the cell with all 5 statuses (`جماعة`, `في وقتها`, `متأخر`, `غير مؤداة`, `لا أتذكر`) plus a clear/remove action (or clicking the currently active status inside the popover removes it back to `غير مسجلة`).
   - **Quran Quarters Widget**: Displays total quarters read in the selected window, current Khatmah bookmark (`الحزب X · الربع Y`), and interactive daily cells showing the count of quarters (`tabular-nums`) for each day; clicking a day cell opens a tiny `+1 / -1 / reset` stepper popover to adjust that day's logged Quran quarters directly.
   - **Nawafil & Extra Habits Widget**: Displays a row per loggable extra item (`نافلة الفجر`, `نوافل الظهر`, `نافلة المغرب`, `الشفع`, `الوتر`, plus `صلاة الضحى`, `قيام الليل`, `أذكار الصباح`, `أذكار المساء`) with adherence percentage (`tabular-nums`) and clickable daily toggle squares for one-tap logging/unlogging per day.

### Visual Identity & Theme

- **Aesthetic Direction**: Structured Islamic Editorial & Analytics Workspace—crisp `1px` hairline structural borders (`rounded-none`), single-elevation flat cards without nested card-inside-card clutter, generous whitespace, and zero decorative pill badges or telemetry noise.
- **Color Palette & Dual-Theme Parity**:
  - *Light Theme*: Warm parchment canvas (`#FDFBF7`), crisp white card surfaces (`#FFFFFF`), structural borders (`#E5E2D9`), primary forest green (`#2D4F1E`), warm gold (`#D4AF37`), and charcoal text (`#1A1A1A`).
  - *Night Mode (`الوضع الليلي`)*: Deep midnight-forest canvas (`#0D120E`), elevated dark surfaces (`#141B16` / `#19221C`), subtle pine borders (`#243327`), soft cream text (`#ECE8DF`), luminous green (`#4DA638`), and warm gold (`#DFBE5B`).
  - *Uncertain (`—`) State Tokens*: Light mode uses soft amber-stone (`bg-amber-100/70 border-amber-400 text-amber-900`); Night mode uses subdued amber-slate (`dark:bg-amber-950/40 dark:border-amber-700/60 dark:text-amber-300`), visually distinct from both `غير مسجلة` (empty) and `غير مؤداة` (crimson).
- **Typography & Tabular Discipline**:
  - Display & prayer/section headings in `Amiri` (`--font-serif`), UI controls and descriptions in `Tajawal` (`--font-sans`), and all day headers, counters, percentages, and Quran quarter tallies in `JetBrains Mono` (`--font-mono` with `tabular-nums`) for rigid column alignment across 7/14/30-day grids.
- **Interactive Feedback & Motion**:
  - Instant optimistic state updates (`<= 150ms` settle) when toggling prayers, Quran quarters, or Nawafil cells; keyboard-accessible close (`Escape`) and outside-click dismissal on inline cell popovers; horizontal scroll container with sticky prayer label column on mobile viewports so 30-day matrices never overflow or clip.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Toggle-Off by Re-Clicking Active Status vs. Dedicated "Clear" Button**
  - *Chosen Approach*: Clicking an already-selected status button toggles it back to `NOT_LOGGED` (both on the main Daily Log card and inside the Widgets cell editor popover), while also keeping an explicit "مسح التسجيل" (Clear) option inside the popover for discoverability.
  - *Why*: Matches the user's natural mental model ("press what you logged again to remove it") without adding clutter to the 5-column prayer button grid.
  - *Alternatives Considered*: Adding a 6th button to every prayer row, which would compress touch targets on narrow mobile screens.

- **Decision 2: Separate `dontRememberRate` in Statistics & Distinct Matrix State**
  - *Chosen Approach*: Update the prayer rate calculation helper so `DONT_REMEMBER` (`—`) is tracked as its own percentage segment (`dontRememberRate`) instead of being merged into `missedRate`, and render it in both the Statistics stacked bars and the new Widgets matrix with a distinct gray/amber uncertain style.
  - *Why*: Merging "I don't remember" into "Missed" penalizes honest uncertainty and distorts which prayers are actually being skipped.
  - *Alternatives Considered*: Hiding `—` from calculations completely; rejected because users want to see gaps where memory/logging lapsed.

- **Decision 3: Unified Widget Tab Coverage for All Loggable Fields**
  - *Chosen Approach*: Include three cohesive widget sections inside **بطاقات الأداء اليومي**—(1) Prayer-by-Prayer × Day Matrix, (2) Quran Quarters Read Widget, and (3) Nawafil & Adhkar Habits Matrix—while keeping the sidebar uncluttered by placing all widgets in one dedicated tab.
  - *Why*: Directly fulfills "add a widget for everything that can be logged, quarters of quran read and prayer by prayer by day" while adhering to single-elevation layout discipline and keeping desktop/mobile navigation clean.
  - *Alternatives Considered*: Creating separate tabs per widget or mixing prayer-by-prayer matrices into the existing Statistics tab; rejected to keep Statistics day-centric and Widgets item-centric as requested.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                         Browser localStorage                              │
│  [Daily Logs Map: date -> prayers, extraprayers, quranPages]              │
│  [Quran Bookmark Index: 0..239 Rubs]   [Theme & Reminders Config]         │
└───────────────────────────────┬───────────────────────────────────────────┘
                                │ Read / Persist on every edit
                                ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                          App State Orchestrator                           │
│  - Holds `logs` state & `handleUpdateLog(updatedLog)`                     │
│  - Manages `selectedDate`, `activeTab`, `theme` (light / dark)            │
│  - Sidebar Tabs: صلاتي | إحصائيات | بطاقات الأداء اليومي | القرآن | ...  │
└──────┬────────────────────────┬────────────────────────┬──────────────────┘
       │                        │                        │
       ▼                        ▼                        ▼
┌──────────────┐     ┌─────────────────────┐    ┌───────────────────────────┐
│ Daily Log    │     │ Statistics View     │    │ Daily Widgets Tab         │
│ View         │     │ (Day-Centric)       │    │ (بطاقات الأداء اليومي)    │
│              │     │                     │    │                           │
│ - Toggle-off │     │ - 28-day day grid   │    │ ┌───────────────────────┐ │
│   on re-tap  │     │ - Stacked rates w/  │    │ │ Range Filter: 7/14/30 │ │
│ - Clear "—"  │     │   distinct "—" bar  │    │ └───────────┬───────────┘ │
│   label &    │     │ - Streak counters   │    │             │             │
│   tooltip    │     └─────────────────────┘    │ ┌───────────▼───────────┐ │
└──────────────┘                                │ │ 1. Prayer × Day Matrix│ │
                                                │ │   (Clickable cells -> │ │
                                                │ │    inline status pop) │ │
                                                │ ├───────────────────────┤ │
                                                │ │ 2. Quran Quarters     │ │
                                                │ │   (Daily count cells  │ │
                                                │ │    -> +/- stepper)    │ │
                                                │ ├───────────────────────┤ │
                                                │ │ 3. Nawafil & Adhkar   │ │
                                                │ │   (1-tap daily toggle │ │
                                                │ │    cells per habit)   │ │
                                                │ └───────────────────────┘ │
                                                └───────────────────────────┘
```

### Data Model & State

- **Existing Log Record (`DailyLog`)**: Reused without breaking existing saved `localStorage` data:
  - `prayers`: Maps `fajr | dhuhr | asr | maghrib | isha` to `PrayerStatus` (`NOT_LOGGED`, `DONT_REMEMBER`, `NONE`, `ON_TIME`, `LATE`, `CONGREGATION`).
  - `quranPages`: Integer count of Quran quarters (`أرباع`) logged for that date.
  - `extraprayers`: Booleans for `fajrNafl`, `dhuhrNafl`, `maghribNafl`, `shaf`, `witr`, plus `duha`, `qiyam`, `adhkarMorning`, `adhkarEvening`.
- **Extended Prayer Rate Metrics**: Add `dontRememberRate` alongside `onTimeRate`, `jamaahRate`, `lateRate`, and `missedRate` in the rate calculation helper so `—` is never lumped with `NONE` (`×`) or `NOT_LOGGED`.
- **Date Range Generation**: Build a pure helper to generate an ordered array of the last `N` (`7`, `14`, or `30`) date strings ending at `todayStr`, shared across all widgets in the new tab.

### Interactive Component & State Mapping

- **Daily Prayer Toggle Handler**:
  - `updatePrayerStatus(prayerId, clickedStatus)`: Checks if `currentStatus === clickedStatus`. If equal, dispatches `PrayerStatus.NOT_LOGGED`; otherwise dispatches `clickedStatus`.
  - Updates the `—` button to display `—` alongside concise Arabic caption `لا أتذكر` and descriptive `title` tooltip explaining its meaning (uncertain if prayed on time, in congregation, or missed).
- **Widgets Tab (`بطاقات الأداء اليومي`) Interactive Handlers**:
  - **Timeframe Selector State (`7 | 14 | 30`)**: Filters all three widgets synchronously to the selected trailing day window.
  - **Prayer Matrix Cell Click -> Inline Popover**:
    - Stores `editingCell: { prayerId, dateStr } | null`.
    - Clicking a cell opens the compact popover anchored to that cell; selecting any status calls `onUpdateLog` for that `dateStr` (creating a clean initialized `DailyLog` entry if that date did not yet have one in `logs`, and toggling back to `NOT_LOGGED` if the active status is clicked again).
    - Clicking outside or pressing `Escape` closes the popover cleanly.
  - **Quran Quarters Cell Click -> Stepper Popover**:
    - Stores `editingQuranDate: string | null`.
    - Clicking a day cell opens a compact stepper (`+1 ربع`, `-1 ربع`, or reset to `0`) updating `logs[dateStr].quranPages` immediately.
  - **Nawafil & Habits Daily Cell Click -> Direct Toggle**:
    - Clicking any `(habitKey, dateStr)` square immediately flips `logs[dateStr].extraprayers[habitKey]` between `true` and `false` (initializing missing day/sub-object defaults safely) and persists via `onUpdateLog`.
- **Dual-Theme Styling Verification**:
  - Ensure all new widget containers, sticky row labels, cell states, and popovers use explicit light/dark pairs without brittle overrides and preserve WCAG AA contrast in both Light Mode and Night Mode.
