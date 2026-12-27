> **WITHDRAWN 27 Dec 2026 by JC.** Do not use. See docs/design/UI_CHANGES_v2.md.

# Lifecare Companion: UI Baseline (the single source of truth for how the app looks)

Owner: Lifecare Companion Architect. Approved by JC. Version 1.1, 27 Dec 2026 (1.1: Z7.1 decisions folded in).
This document **supersedes `DESIGN_SYSTEM.md` wherever they differ**. The Coder merges the token table into code and DESIGN_SYSTEM.md. The UX Reviewer checks the app against this document only.
Every rule has an ID (e.g. `C3`). Reports and fixes quote the ID. Applies to **every theme** unless a rule says "themed".

---

## 1. Layers: what sits on what

Every screen is built from four layers, always in this order. Nothing skips a layer, and nothing invents a new one.

| ID | Layer | Look | Shadow | Examples |
|---|---|---|---|---|
| **L0** | Page background | `#f8fafc` | none | behind everything |
| **L1** | Section | white, radius 16, 1px `#e2e8f0` | **none** (it's a background container) | the big white panel under each page's week header ("My Shop", "Friday") |
| **L2** | **Panel** (grey) | `#f1f5f9`, radius 14, 1px `#e2e8f0` | `shadow-lift` | every form and every expanded panel: log forms (exercise, measurement, weigh-in, medication, bloods), Add Exercise, Copy Day/Week, Update Eating Lists, the meal selection form, an exercise's expanded panel, a measurement's Progress panel, Send Feedback form, My Comments card, Quick Prep Days, Choose My Supermarket, Food Checker, My Shopping List (anything holding input fields) |
| **L3** | **Theme box** (themed) | theme tint `--lc-note-bg` (accent at lightness 88), radius 12, no border | none (it sits inside a Panel or Section) | Help Me with What to Eat and Session Quality (the two allowed "form in a theme box" cases, marked in code), Summary, Daily Eating Tracker, Latest Results group, the stat-card grid background |
| **L4** | **Content card** | white, radius 12, 1px `#e2e8f0` | `shadow-card` | body stat cards, measurement cards, chart cards, Companion Energy card, Snap tile, symptom cards, list items, journal entries, a viewed log entry ("Bicep — week 19"), blood result card, "Set for this session" box |

**The nesting rule (N1):** Section (L1) → Panel (L2, grey) → Theme box (L3) → Content card (L4, white). A Panel may hold content cards directly. A theme box may sit directly in a Section. **White is only ever for content cards and input fields**: never for a form or a panel.

**N2:** A form is always a grey Panel (L2), never white. If a form is open inside a white card, the card is wrong.

**N3:** Background containers (L0, L1, tab bars, the header) never have a shadow. Everything with rounded corners that *holds content* (L2, L4, buttons, fields) does.

---

## 2. Shadows

| Token | Value | Used on |
|---|---|---|
| `shadow-card` | `0 1px 2px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.06)` | L4 content cards, charts, tiles |
| `shadow-lift` | `0 2px 4px rgba(15,23,42,.06), 0 8px 20px rgba(15,23,42,.08)` | L2 panels and forms; the floating Save bar; the chat bubble |
| `shadow-btn` | `0 1px 2px rgba(15,23,42,.12), 0 2px 6px rgba(15,23,42,.10)` | buttons ≥ 36px high |
| `shadow-btn-sm` | `0 1px 2px rgba(15,23,42,.10)` | buttons < 36px high, chips |
| `shadow-field` | `0 1px 3px rgba(15,23,42,.07)` | every white input, textarea and select (including My Comments) |

---

## 3. Input fields (F)
- **F1:** White, radius 10, 1px `#cbd5e1`, `shadow-field`. Focus: 2px theme accent ring.
- **F2:** Labels sit above the field: 13px, weight 600, `#334155`.
- **F3:** Placeholder text is `#94a3b8`, in the normal font (not monospace).
- **F4:** Dates show dd/mm/yyyy.

---

## 4. Information and message boxes (I)
- **I1 Info box (the only box style for information, hints and guidance):** theme tint at accent lightness 93, 1px accent lightness 80, radius 10, text `#334155` 13px, optional ℹ️ icon. No shadow. This is the My Profile style.
- **I2 No yellow, cream or amber boxes anywhere.** This covers: "Enter any differences in weight or information", "Editing the log for week 22", "Your Companion said", exercise note pills, "Plan your week…". All of them become I1, I3 or I4.
- **I3 Companion box** (anything the Companion wrote, e.g. "Your Companion said (week 22)"): I1 look, with a 3px left border in the theme accent and a 💬 icon in the heading. The recommendation line is bold `#0f172a`, never red.
- **I4 Editing banner** ("Editing the log for week 22"): I1 look with ✏️, bold. Not yellow.
- **I5 Note pill** (exercise notes "keep the back flat"): `--lc-note-bg` (theme), text `--lc-note-text`, radius 8, 📋 icon.
- **I6 Errors only:** red box `#fee2e2`, text `#991b1b`. Use it only for things that went wrong.
- **I7 Dismissable banner** ("Health data updated…"): I1 with a small `close` icon button (✕), not a black square.

**Status colour exception:** green, amber and red are allowed **only** as text or chips that carry a rating or status (GREAT/AMBER/RED foods, HIGH/ACCEPTABLE, Low/OK, "check this weigh-in"). Never as box backgrounds.

---

## 5. Buttons (B)
One `Button` component. Every button has a `variant`. Sizes: **md** 44px high (primary actions in forms), **sm** 32px (row actions such as Open, Log, Progress, Edit/Remove in a row). Radius 10 (md) or 8 (sm). Shadows per §2.

| ID | Variant | Fill | Text | Border | Used for |
|---|---|---|---|---|---|
| **B1** | `ai` | electric-blue gradient `#1e3a5f → #2563eb` | white | none | anything where the AI works: My Companion … (all), Check, Prepare summary, Generate, find best option, Regenerate Warm-Up & Cool-Down, chat bubble |
| **B2** | `primary` | same electric-blue gradient | white | none | positive actions: Save, Confirm, Apply, Add, + Add …, Log <exercise> / Log Bicep, Update (when it saves), + Not in my list? |
| **B3** | `close` | `#1e293b` | white | none | every Close, ✕ Close, ✕ Progress, ✕ (chart close), Update Eating Lists when open |
| **B4** | `edit` | `#475569` | white | none | Edit, Copy Day, Copy Week, Update Eating Lists (closed), Change my goal |
| **B5** | `secondary` | `#cbd5e1` | `#0f172a` | none | Back, Back to the list, Back to Saturday breakfast, Edit Previous Entry, Cancel Edit — Log New Instead, Sign out, Restart, Debug toggle |
| **B6** | `cancel` | `#f1f5f9` | `#334155` | 1px `#cbd5e1` | Cancel only |
| **B7** | `danger` | `#dc2626` | white | none | Delete, Clear Week |
| **B8** | `danger-soft` | `#fee2e2` | `#b91c1c` | 1px `#fecaca` | Remove, Del, Stop, Stop Exercise, Sign out everywhere |
| **B9** | `view-open` | `#eff6ff` | `#1d4ed8` | 1px `#93c5fd` | Open (lists, history, My Day) |
| **B10** | `view-log` | `#f1f5ff` | `#1e3a8a` | 1px `#a5b4fc` | Log (row action) |
| **B11** | `view-progress` | `#eef2ff` | `#4338ca` | 1px `#c7d2fe` | Progress, Full Breakdown |
| **B12** | `select` (themed) | off: white, accent text, 1px accent border; on: solid dark accent, white text | | | option pickers: Single item / Build a meal / My own, portions, st/lb·kg, Individual/All, meal chips, Last 1/3/6 months, None/Mild/Moderate/Severe, My Shop Default, Bug/Feature |
| **B13** | `outline` | transparent | `#334155` | 1px `#cbd5e1` | Show Feedback, Show Feedback History, View more, footer Send Feedback, ♡ Add to Favourites |
| **B14** | `tile` | white tile, icon above label | `#0f172a` | 1px `#e2e8f0` | Snap, Upload, Bar Code, header Log, header + Add (Medications, Bloods), Add-meal sheet row (Snap, Favourites, Edit Item, Remove, Add to List) |
| **B15** | `soft` | `#f1f5f9` with icon | `#334155` | 1px `#e2e8f0` | Re-rate all lists, Re-check nutrition, Re-check (kept as JC asked), plus `shadow-btn-sm` |

**The greys must be clearly different (B3–B6):** darkest solid → dark solid → mid solid with dark text → palest outlined. Side by side, Edit, Close and Cancel must read as three different buttons.

**Excluded (unchanged):** Session Quality toggles (Working towards / Good), the person switch (JC / Becks), day and section tab bars, the header Help and ⚙, the round "+" in meal rows.

**Header rule (B16):** no electric blue in a title/header row. Header actions use `tile` or `edit`.

---

## 6. Text (T)
- **T1:** Field and section labels use Title Case for the first word of each word in a short label: **"My Comments (optional)"**, "My Notes", "Session Quality". Words in brackets stay lower case.
- **T2:** Heading tiers: page title 22/800; section title 18/800; panel title 16/700; group label 13/700 `#475569`.
- **T3:** Links use the theme link colour and underline, and are only for navigation inside text. Anything that does an action is a button.

---

## 7. Components (how each one is built)

**C1 My Comments card:** Panel (L2). Label "My Comments (optional)" (T1), white textarea (F1), then the `ai` button, then `outline` Show Feedback (and Show Feedback History where there is a history).

**C2 Body stat cards and measurement cards:** content cards (L4) on a theme box (L3) grid. Row actions are `view-progress` and `view-log`, size sm. No value = "—" and no rating.

**C3 Expanded measurement / exercise panel:** opens as a Panel (L2) under its card. Inside: the `primary` "Log …" button, the history list as content cards with `view-open` Open, the chart as a content card (L4), and Settings with `edit` + `danger` (and `danger-soft` Stop).

**C4 Viewed log entry** ("Bicep — week 19", "Lateral Raise — week 22"): a content card (L4) with a VIEWING chip. Companion text inside uses I3. Buttons: `edit` Edit · `danger-soft` Remove · `close` Close.

**C5 Log forms** (exercise, measurement, weigh-in, Add Exercise, medication, bloods, health log): a Panel (L2, grey). Header text, then:
- the "Set for this session / Last session" box as a content card (L4);
- Companion feedback as I3 (collapsed: "Show");
- guidance as I1;
- Edit Previous Entry as `secondary`;
- fields (F1);
- Session Quality as a theme box (L3, `--lc-note-bg`, the same colour as Help Me with What to Eat);
- the person switch;
- `primary` Save / Update + `cancel` Cancel.

**C6 Meal selection form** (the open item in Add breakfast etc.): a Panel (L2), radius 14, `shadow-lift`. Item summary at the top, then portions (B12) and "Enter any differences…" as a field with an I1 label (not yellow). Buttons:
- Row 1: `primary` Confirm, then `outline` ♡ Add to Favourites on its right.
- Row 2: `soft` Re-check, then `secondary` Back to the list.

**C7 Update Eating Lists:** the outer area is a Panel (L2). Then:
- the "Adding for Saturday breakfast" line as I1, with `secondary` ‹ Back on the right of the same line (no pill inside a white box);
- the Single item / Build a meal / My own pickers (B12) in a theme box (L3);
- the search as a white field;
- the list as content cards or rows with `view-open` Open.

**C8 Exercise day:**
- Warm-up and Cool-down are plain headers in a content card.
- Each exercise is a content card (title, "Set for this session", note pill I5, status chip, sm `view-progress` + `view-log`).
- Expanded = C3.

**C9 Charts:** a content card (L4), titled, vertical x-axis labels with stepped granularity, value labels at least 28px apart from every other label. Priority: latest value always; then highest, lowest, first only if they fit; every value on tap. Close = `close` icon.

**C10 Symptom check-in:** each symptom is a content card (L4) holding its four `select` options.

**C11 Companion Energy and Snap (Home):** both content cards (L4) with `shadow-card`. Refresh is a small `soft` button, not a link.

**C12 Floating Save bar:** `primary`, `shadow-lift`. The page reserves its height at the bottom.

---

## 8. Done means
1. Every screen and every open state passes §1–§7, checked by the UX Reviewer from screenshots.
2. The enforcement tests use the token values in this document. A test that passes while a screen breaks a rule here is a test defect.
3. No yellow boxes, no white forms, no unshadowed content cards, and no buttons without a variant.
