# Lifecare Companion: UI change list v2 (JC, 27 Dec 2026)

**This replaces UI_BASELINE.md v1.0/1.1, which is withdrawn.**
The starting point is **v2.156.0 (build commit fb268b8)**: the version JC reviewed on 26 Dec at 17:33. v2.157.0 and v2.157.1 (Z7, Z7.1) are scrapped completely.

This is **not a redesign**. Only the changes below are made. Everything else stays exactly as it is in v2.156.0.

## Hard rules
- **R1:** No change to any size, font size, font weight, spacing, padding, icon, text, wording, layout or position unless a change below says so. That includes buttons, headings, cards and fields.
- **R2:** No new containers or wrappers. No moving things into or out of boxes.
- **R3:** If a change below is unclear, or applying it seems to need anything else to change, **stop and ask**. List it as a question for the Architect, who takes it to JC. No decisions without JC's approval.
- **R4:** The header (logo, name, Help, ⚙, person switch) and every tab bar (page tabs, sub-tabs, day tabs) are not touched.

## The changes
1. **Containers follow the theme**, as in v2.156.0. **My Comments** cards take the theme palette background, the same as My Journal. (The log *forms* are the light grey; the My Comments container itself is not.)
2. **Companion Energy and Snap** on Home stay as in v2.156.0, except that Companion Energy gets the same card shadow as Snap. Nothing else changes on either.
3. **Every container gets a shadow** so it stands off the page. This is the one change to the agreed baseline. Value: `0 1px 2px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.06)`. Nothing else about the container changes.
4. **Every card** (body stat cards such as Weight, measurement cards, exercise cards, list items) gets the same shadow.
5. **Every button gets a shadow** and keeps the colours agreed in the Z6 baseline:
   - AI = electric blue;
   - Close = darkest grey, Edit = dark grey, Update/Back = mid grey, Cancel = light grey;
   - Delete/Clear = red; Remove/Stop/Sign out everywhere = pink;
   - Open/Log/Progress = their view blues;
   - select options as Z6;
   - tiles as Z6.

   Shadow: `0 1px 2px rgba(15,23,42,.12), 0 2px 6px rgba(15,23,42,.10)`, and `0 1px 2px rgba(15,23,42,.10)` on small buttons. No size or text change.
6. **"Add" buttons (every + Add …, Add, Add to …) are solid navy `#1e3a5f` with white text and no gradient, in every theme.** That keeps them close to the AI buttons but without the electric-blue look, which stays for AI buttons only. Save, Confirm and Apply stay as they are in v2.156.0.
7. **Links that open more information are links, not buttons.** That covers: ▼ My Profile, Show Feedback, Show Feedback History, Show earlier days, View more, Refresh, How this is calculated.
   - Style: the theme's dark accent text, the same size as now, with the arrow icon each already has (or ▸/▾ if it has none), no border, no background, no shadow.
   - Show Feedback is a link too: it already sits inside its container, which opens up, so it needs no button around it.
8. **Forms when opened** (log forms, Add/Edit forms, Copy Day/Week, meal selection, Update Eating Lists form area, Send Feedback form) use the light grey `#f1f5f9`, with rounded corners, a subtle 1px `#e2e8f0` border, and the shadow `0 2px 4px rgba(15,23,42,.06), 0 8px 20px rgba(15,23,42,.08)`. No other change.
9. **Information boxes** (hints, guidance, "Enter any differences…", "Set for this session", Companion said, editing banner, all the yellow boxes) use the **same colour as the Help Me with What to Eat box** (the theme tint at lightness 88, which is the darker grey in Slate), so they stand out on the light grey forms. They keep their existing text, size and layout. No yellow anywhere.
10. **White content fields** (inputs, textareas, selects) get a barely visible shadow, `0 1px 2px rgba(15,23,42,.05)`, so they aren't completely flat.
11. **Charts:** keep the agreed label changes from Z5/Z6 (vertical labels, stepped weeks → months → quarters → years, labels that don't overlap, value on tap). The chart card gets the change 3 shadow.
12. **Session Quality** keeps the theme palette background.
13. **My Shop → Weekly Defaults header** uses the theme palette header design (like the other section headers in the theme colour).
14. **The three header-row tile buttons** (Snap / Upload / Log on My Body; Upload / + Add on Medications and Bloods) stay as in v2.156.0.

15. **Exercise note pills** (the yellow "keep the back flat"): a *lighter* tint of the theme palette, flat (no shadow), with a very subtle 1px border. Same text and size.
16. **My Eating Summary box:** the same colour as Help Me with What to Eat.
17. **Update Eating Lists:** light grey panel → theme box → white content box, with the shadows above. Colours and shadows only; nothing moves.
18. **Charts:** the visible "As text" is removed, and the text table stays available, hidden, for screen readers. The axis steps weeks → months → quarters → years, and data-point labels follow the agreed logic: no overlap, and every value shows on tap.
19. **Open forms** have no thick blue outline; the change 8 shadow replaces it.
20. **Edit, Close and Cancel are clearly different (colour only):** Close `#1e293b` (darkest), Edit `#64748b` (a clearly lighter dark grey), Cancel `#f8fafc` fill with a `#cbd5e1` border and `#334155` text. Update/Back stays mid grey.
21. **Symptom cards** get the card shadow (change 4).
22. **Meal selection form:** "♡ Add to Favourites" moves to the **top right of the form, beside the item name**, as a small link-style heart (change 7 style). It's chosen before Confirm, not after.
23. **"Adding for Saturday breakfast":** the "Back to Saturday breakfast" pill becomes a normal mid-grey Back button beside the text, with the same text and size.

Also:
- **My Shopping List:** the "Add item to shopping list" field and button should not have their own extra container. Put them back directly in the list box, as in v2.156.0, with the buttons shadowed.
- **"My Comments (optional)":** a capital C (wording change already approved).

## Evidence before JC looks
- Before/after crops (v2.156.0 vs new), 412 px, synthetic data, in Slate and Classic blue, **one pair per change number (1–23, plus the two "Also" items)**.
- A pixel-diff check: apart from colour and shadow, nothing has moved. Element boxes (x, y, width, height) for every button, heading, card and field must be identical to v2.156.0, within 1 px. Any element that moved is listed and explained, or fixed.

---

## Z9 addendum — approved by JC 27 Dec 2026 20:42 (after his /build/ v2.156.1 check)

R1–R4 still apply. Base: build v2.156.1 (865bf80). Nothing else changes.

### The layer system (one definition, used by every container)
| Layer | Look | Shadow |
|---|---|---|
| L1 Section card | white, rounded | card shadow (change 3) |
| L2 Theme container | theme tint, rounded | card shadow |
| L3 Content area (stat tiles, charts, list rows, view cards, opened panels) | white, rounded | card shadow |
| Form (anything opened to enter or edit) | `#f1f5f9`, rounded, 1px `#e2e8f0`, white fields | form shadow (change 8) |
| Info box | `--lc-note-bg` (the Help Me colour) | none |

Shadow strengths stay as agreed (changes 3, 5, 8). The fault is that they're missing in places, not their strength. Every container must be one of these layers, set through shared classes/tokens and not styled screen by screen.

### Fixes (JC's list)
- Z9-1 **Chat icon** fixed at bottom right exactly as in v2.154.7 (prod): no jumping between heights and no new scroll behaviour.
- Z9-2 **My Body → Measurements:** the white content areas get the card shadow.
- Z9-3 **Measurements → opened Progress panel:** L3 white with shadow, not theme tint on theme tint.
- Z9-4 **Exercise opened Progress panel** (e.g. Leg Extension): the same as Z9-3.
- Z9-5 **Meal selection form** (Add breakfast etc.): rounded corners and the form shadow.
- Z9-6 **Add to Favourites:** a square button in the navy Add style (change 6). "Add" on top with a ♡ underneath, top right beside the item name, saving at once as now.
- Z9-7 **Week Summary pills** (Average daily calories, Week to date) get the card shadow.
- Z9-8 **"Hide days" / "Show days"** become a link (change 7), not a button.
- Z9-9 **My Eating → Week Summary, the Week view and the Day views:** containers shadowed as in My Eating Lists.
- Z9-10 **My Shop:** all containers shadowed.
- Z9-11 **My Health (all tabs):** all containers shadowed.

### Fixes (Architect findings, JC said yes to all)
- Z9-12 **Measurements rows** (Bicep, Forearm …): each row is an L3 white content card inside the theme container.
- Z9-13 **Log button** (Measurements and exercises): the same style as the Progress button beside it.
- Z9-14 **My Body Stats header tiles:** Snap, Upload and Log have an identical shadow (Log is heavier today).
- Z9-15 **Exercise week EDITING card:** becomes a Form (grey). The VIEWING card stays L3 white.
- Z9-16 **Add/Edit Medication form:** a Form (grey) panel, not fields straight on the theme colour.
- Z9-17 **Symptoms daily check-in:** inside an L2 theme container like the other Health tabs (with change 21 shadows).
- Z9-18 **JC/Becks Recommendations:** Daily Nutrition box and "Your information is private" box become `--lc-note-bg`, not mint.
- Z9-19 **Week Summary and Week Nutrition Overview:** the same L2 theme container (same shade, same border).
- Z9-20 **Exercise status labels:** "Moved up" gets the same pill shape as "Consolidated" and "Eased back". Each keeps its own colour.
- Z9-21 **Regenerate Warm-Up & Cool-Down:** the same full width as the Generate button above it.
- Z9-22 **Icon-only close X buttons** ("Health data updated" banner, Nutrition Overview, and any others): one size, `#1e293b`.

### Evidence before JC looks
1. `docs/screens/z9/CONTAINERS.md`: every container in the app, giving screen, component or class, and layer. No container is left without a layer.
2. Full-screen phone screenshots (412 px, synthetic data, Slate) of every tab and sub-tab, both the default state and with each form or panel open. These are whole screens, not crops.
3. Before/after crops for Z9-1 to Z9-22.
4. A box diff against v2.156.1. Only the approved changes move: Z9-6, Z9-8, Z9-12, Z9-17, Z9-21, and Z9-1 if needed.
5. The Architect reviews all of it before it goes to /build/ for JC.

## Z9.1 — JC decisions on /build/, 27 Dec 2026 23:46
- Z9.1-1 **Favourites, already saved:** the button shows "Added" with ♥ (not "Add").
- Z9.1-2 **Slate: theme containers and forms must look different.** Forms stay `#f1f5f9` with the form shadow, and L3 stays white. Slate's L2 tint becomes `#e2e8f0` with a 1px `#cbd5e1` border (Architect proposal; JC checks it on /build/). Other themes are unchanged.
- Z9.1-3 **Exercise rows** (Leg Press, Leg Curl …) become L3 white cards with the card shadow, the same as the measurement rows (Z9-12).
- Z9.1-4 **Exercise log/edit form:** the entry part, from "Week" through Sets, "Skipped this session", Session Quality, Progression and My Notes down to the Save/Update and Cancel buttons, sits in its own raised Form card (grey, rounded, form shadow), like the "Log Calf" measurement log form. Session Quality inside it is an L2 theme-colour box. The read-only boxes above it (Editing banner, Logged, Notes from last session, Companion feedback, Range line) stay above the card.
- Z9.1-5 **Log buttons (closed state)** are identical to the Progress button beside them: same fill, border, text colour and shadow, on Measurements, My Body Stats and Exercises. The open state stays the dark "✕ Log", matching "✕ Progress".
- Z9.1-6 **Check Z9-12 on the real build in Slate:** JC's phone shows measurement rows as plain rows with dividers on the container, not white cards.
- Plus the Z9-5 fix: "= 450 kcal" must not wrap.

## Z9.2 — JC's review of /build/ v2.156.3, 28 Dec 2026 17:46–18:00 → v2.156.4
JC: "much better, but more to do". R1–R4 still apply.

**Edit rule** (everywhere except My Profile): L1 white section → L2 theme container → L3 white content card → every place the user types or edits sits in a light grey Form box (#f1f5f9, form shadow), with white fields inside. Reference: the measurement "Log Calf" form.

- Z9.2-1 Home "Today" table: "Nothing planned yet" → **"To plan"**, "Nothing logged yet" → **"To log"** (JC-approved wording), one line each.
- Z9.2-2a Measurements: remove the big "Log <measurement>" toggle button (e.g. "Log Bicep"). The small row "Log" button opens the log form directly. No Close button is added: the form's existing Cancel closes it ("we don't need 2 cancel buttons"). To log again, tap the small row Log button again. Every measurement.
- Z9.2-2b Exercises: remove the big "Log <exercise>" toggle button and the "Next session: …" line above it (the grey "Set for this session" box already shows it). The small row Log button shows the form directly; Cancel is the way out. Every exercise.
- Z9.2-3 "Rename measurement" and every other edit-the-item panel (exercise rename/edit, list item edit, etc.) = Form (light grey), not white. The Coder lists each one changed.
- Z9.2-4 My Comments, every page: today white → white → theme → white field. Becomes L1 white section → L2 theme → L3 white card → grey Form box holding the white comment field. The extra white wrapper goes. The Companion Feedback button and Show Feedback link stay where they are.
- Z9.2-5 Week Summary pills: "Week to date:" puts its value on the next line, the same as "Average daily calories:".
- Z9.2-6 Week Summary day rows (Sun–Sat): each day is an L3 white card with the card shadow, like the exercise rows.
- Z9.2-7 My Shop "Weekly Defaults" header: the same look as the day-of-week tab bar heading (same background colour, white text, same radius).
- Z9.2-8 My Health, all tabs (General, Vitals, Medications, Bloods, Symptoms, HRT, GP prep) follow the edit rule. For example, My conditions, Personal Health Profile, My Notes and Health Log are each an L3 white card with their field in a grey Form box.
- Z9.2-9 My Eating Lists follow the edit rule: L1 → L2 theme (the Single item / Build a meal / My own area) → L3 white card → grey Form box around the search, meal-builder and "My own" fields. **Replaces the Z9 Q2 answer** (root = form).
- Z9.2-10 My Profile is the **exception**: every entry section in My Profile (all tabs) follows the "My training style" card: L3 white card with heading, help text and divider lines, and white fields directly in the card (no grey Form box). Read-only boxes (the Name/Age summary, Recommendations, the privacy box) stay as they are.
- No change to the Snap / Upload / Log header tiles.

**Tests:** tests that tap the big Log buttons open the form through the small row Log button instead. New test: Cancel closes the measurement and exercise log forms, and the small Log button reopens them.

**Evidence (Architect first):** full-screen Slate and Classic shots of Home (Today), My Body Measurements (Log open, Rename open), a My Exercise day (log form open, edit open), My Eating (Week with days shown; Lists in all three modes), My Shop, every My Health tab, every My Profile tab, and one My Comments box. Plus a box diff against v2.156.3, listing every element that moved.

**Baselines:** JC approved a temporary re-stage of only the visual-freeze baselines these changes affect, so v2.156.4 can reach /build/. The final lock of all 8 waits for JC's "build OK". Nothing to beta.

## Z9.3 — JC's review of /build/ v2.156.4, 28 Dec 2026 21:58 → v2.156.5

JC: "more issues, but they are reducing". R1–R4 still apply.

**Journal format (replaces the Z9.2 edit rule):** L1 white section (with its heading) → ONE L2 theme box → labels, help text and WHITE fields directly inside it, plus the existing buttons and links. No L3 white card and no grey Form box around fields. Reference: Home "My Journal" and My Eating "Daily Eating Tracker".
Unchanged: opened log/edit forms JC has already approved (measurement Log form, exercise log/edit form, item edit panels, meal selection form) stay grey Form boxes. List rows that are white cards (measurements, exercises, Week Summary days) stay as they are.

- Z9.3-1 My Comments, every page: Journal format. L1 white → L2 theme → "My Comments (optional)" label → white field → the Companion Feedback button → Show Feedback / Show Feedback History links. The L3 white card and grey Form box from Z9.2-4 go. Content, text and button design unchanged.
- Z9.3-2 My Eating Lists (Update Eating Lists): Journal format. L1 white section "My Eating Lists" → ONE L2 theme box holding the Single item / Build a meal / My own buttons and the chosen mode's fields, white fields directly in the box. Build a meal = ONE area in that box (Available items search, Meal name, portions, Per portion line, Next), not two cards. The L3 cards and Form boxes from Z9.2-9 go.
- Z9.3-3 The item lists (Breakfasts … Drinks, with their headings and the Photo/bulk paste and Refresh additives buttons) sit in ONE big white container inside the same theme box, below the mode area. Items are separated by the faint grey divider used between the body weight Progress week rows. The same divider goes on every exercise Progress week-rows table that doesn't use it yet.
- Z9.3-4 Placeholder (example) text: one shared style everywhere, the one in "e.g. fusilli, porridge, Aldi pasta bake" (same size, same grey). Includes the meal form "e.g. '28g bar', 'small bowl'…" field (larger and darker today). List the fields changed.
- Z9.3-5 The meal form label "Enter any differences in weight or information": orange → the dark grey of other field labels.
- Z9.3-6 My Health, all 7 tabs: Journal format, like the Daily Eating Tracker. Headings and help text in the L2 theme box with white text boxes directly in it. The L3 cards and Form boxes from Z9.2-8 go. HRT and GP prep get a theme box. Saved-entry lists (medications, bloods results, history) look as in v2.156.3.
- Z9.3-7 Home "My Day": NO changes (the agreed Home exception), including the Journal (apart from Z9.3-8) and the Today card. The day Summary pill "Week to date" stays as it is.
- Z9.3-8 Journal "+ Add Journal Entry": JC reports it doesn't work. Find the cause (disabled until text is typed, or broken?) and fix it, so typing an entry and tapping Add saves it and it appears under Recent Entries. Style it exactly like "+ Add Exercise" (navy solid Add style, change 6). Confirm the navy Add style reads well in every theme (Classic, Purple, Green, Teal, Rose, Amber, Indigo, Slate) and that every "+ Add …" button uses it; report any that don't.

**Tests:** update the tests asserting the Z9.2 card/Form structure for My Comments, Eating Lists and Health. New: a Journal entry saves through Add; the placeholder styles match.

**Evidence (Architect first):** full-screen Slate and Classic shots of a My Comments box on My Body, My Exercise, My Eating and My Health; My Eating Lists in all three modes including the item lists; every My Health tab; the meal form; an exercise Progress view; a Home Journal entry before and after Add. One strip of the navy "+ Add" button in all 8 themes. A box diff against v2.156.4.

**Baselines:** JC approved a temporary re-stage of only the visual-freeze baselines these changes affect, so v2.156.5 can reach /build/. The final lock of all 8 waits for JC's "build OK". Nothing to beta.

## Z9.4 — JC's review of /build/ v2.156.5, 29 Dec 2026 06:46 → v2.156.6 (final tweaks)

JC: "Finally we are getting there… looking really good now. Just a couple of tweaks, then good to push through." R1–R4 still apply.

**Answers to the Coder's two Z9.3 points (Architect, from JC's decisions):**
- A. Home My Comments, 40 px shorter: **keep**. JC asked for "all My Comments sections" in Journal format; the Home exception covers My Day only.
- B. My Health Medications and Bloods "+ Add" stay as header tiles (approved in Z6). **Update** the Help → How it works sample buttons to the current navy Add style.

**Items:**
- **Z9.4-1** Home Journal entry box: no scroll bar unless the text is longer than the box (shown only when needed). No other change to the box.
- **Z9.4-2** My Eating "👁 Full Breakdown" buttons (Week view and every day): the same style as "Re-rate all lists" / "Re-check nutrition" above them (fill, border, text colour, shadow, height, radius). Keep the icon and text; no layout change.
- **Z9.4-3** Exercise rows, Progress and Log buttons: the SAME width (the wider of the two now) and DOUBLE the vertical gap between them. **Hard rule:** the exercise card must not get taller, and nothing else on it may move or resize (title, text lines, pills, notes). Find the space inside the button column (e.g. slightly less vertical padding on the buttons), keeping the text size; buttons **19 px tall; centres at least 24 px apart (they will be 27 px)** (corrected 29 Dec: the "≥ 40 px" was an Architect error — the buttons were already 21 px; JC approved 19 px). Prove it with a box diff of several exercise cards against v2.156.5: card heights identical, only the two buttons change. If it can't fit, STOP and report to the Architect. Exercise rows only; measurement rows unchanged.
- **Z9.4-4** My Profile "My Comments" box (with "My Companion Recommendations" and "Show Recommendations"): the My Profile exception, like "My training style": an L3 white card with the label, the white field straight in it, the button and the link. Remove the light-grey inner container. Content, button and link design unchanged.

**Tests:** the Journal box has no scroll bar when empty; Z9.4-3 card-height equality on at least 3 exercise cards (one with a note, one with a pill).

**Evidence (Architect first):** Slate and Classic crops of the Journal box (empty and long text), Full Breakdown next to Re-rate (week and a day), 3 exercise cards before/after with heights, My Profile My Comments before/after, the Help samples, and a box diff against v2.156.5.

**Baselines:** JC approved a temporary re-stage of only the affected visual-freeze baselines so v2.156.6 can reach /build/. The final lock of all 8 waits for JC's "build OK". Nothing to beta.
