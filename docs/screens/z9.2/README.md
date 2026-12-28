# Z9.2 evidence — v2.156.4 (synthetic data, 412 px)

JC's review of /build/ v2.156.3, 28 Dec 17:46–18:00. Spec: `docs/design/UI_CHANGES_v2.md` → "Z9.2".
Built on build 558ebee (v2.156.3) → **fe0f951** (on /build/, smoke ok: build v2.156.4). "Before" and "after" were both captured on 28 Dec with the same
harness (`tests/z6-pages.spec.js`), Slate and Classic. Every screen is a full-page shot in `screens/`.

**Edit rule** (everywhere except My Profile): L1 white section → L2 theme → L3 white card → grey Form box
(#f1f5f9, form shadow) → white fields.

## Items
| item | change | proof |
|---|---|---|
| Z9.2-1 | Home Today: "To plan" / "To log", one line each (`emptyDayText` itself is unchanged; My Eating still uses it) | `*Home--page.png`, tests/v2200, v21570 |
| Z9.2-2a | The big "📋 Log <measurement>" toggle is gone. The row 📋 Log opens the form (and the panel); Cancel closes both, and Log opens it again | `*MyBody--measurement-log.png`, tests/z92 |
| Z9.2-2b | The big "📋 Log <exercise>" toggle is gone, and so is the "Next session: …" line above the open form. Row Log opens; Cancel closes; Log reopens | `*MyExercise--log-form.png`, tests/z92 |
| Z9.2-3 | Edit-the-item panels are Form boxes — see the list below | `*MyBody--measurement-rename.png`, tests/z92 |
| Z9.2-4 | My Comments on every page: L1 white → L2 theme (the feedback card) → L3 white card → grey Form box → white field. The extra white wrapper is gone. Where a page has no white section round the card (My Health, Home, My Profile's box) the card draws one itself (`FeedbackCard section=`). Button and Show Feedback unchanged | any page shot; tests/v21530, v21520, z92 |
| Z9.2-5 | Week Summary: the "Week to date:" value is on its own line, like Average | `*MyEating--week-days-shown.png`, tests/z92 |
| Z9.2-6 | Week Summary day rows (Sun–Sat) are L3 white cards with the card shadow (6 px apart) | `*MyEating--week-days-shown.png`, tests/z92 |
| Z9.2-7 | My Shop Weekly Defaults header = the day tab bar: accentMid, white text, radius 8 | `*MyShop--weekly-defaults.png`, tests/v21390, z92 |
| Z9.2-8 | My Health, all 7 tabs: each item an L3 white card with its fields in a grey Form box (General: My conditions, Personal Health Profile, My Notes, Health Log; Vitals: Record Vitals, History; Medications: Active list, Add form; Bloods: Add form; Symptoms: check-in, Trends; HRT: theme box → Current HRT card (Add form inside) → History card; GP prep: theme box → period/include card with a Form box → review card → Saved summaries card) | `*MyHealth--*.png`, tests/z92 |
| Z9.2-9 | Update Eating Lists: root = L2 theme (was the form layer, Q2 replaced); each mode area an L3 card; the search, the meal builder (Available items + meal name/ingredients/portions) and My own fields in grey Form boxes. The meal-builder card and its Form box have 4 px sides so the ingredient rows still fit at 360 px (tests/v2192) | `*MyEating--update-lists*.png`, tests/z92 |
| Z9.2-10 | My Profile: every entry tab (My Details … My Health) is an L3 white card like "My training style" — heading, help text, a divider line above each field, white fields straight in the card, no Form box. Read-only boxes unchanged | `*Home--setup-tab-1..8.png`, tests/z92 |

No change to the Snap / Upload / Log header tiles.

## Z9.2-3: edit panels
Changed to a Form box: Rename measurement (`meas-rename-form`); Health Log item edit (`health-log-edit-form`);
My Shop item edits (Weekly Defaults and list items, `shop-item-edit-form`); exercise ✎ rename row (`ex-rename-form`;
note: nothing in the app opens this row today).
Already a Form box: Exercise Settings "Edit:", every Open card when editing (Tracker, Progress entries), medication
edit (`med-edit-form`), the eating item edit (`pick-edit-form`).

## Found on the way (flag for the Architect)
- **Harness bug:** the old `setup-tab-1..4` states clicked `[data-keep=tabs]` by index across the whole page, which hit
  the **main nav** (Home, My Body…) and not the My Profile tabs, so My Profile's sub-tabs were never captured or axe-checked.
  Now all 8 are clicked by name inside the profile box.
- **Contrast (already in v2.156.3):** once My Details was reached, axe failed on "✓ Baseline body composition recorded"
  (box at opacity 0.6). Opacity removed; 0 violations in both themes.
- **Exercise "Next session" line:** removed above the open log form only. It still shows in the closed row and the
  Progress view (tests v21361/v21293 check it there).

## Box diff
`BOXDIFF.md`: every element that moved or resized (tolerance 1 px), per state. In short:
- Home: Today rows (one line each) and the feedback card (L1 → L2 → L3 → Form adds ~40 px); My Profile tabs (card + dividers).
- My Body / My Exercise / My Eating: the feedback card (inner field 302 → 328 px wide, +40 px tall); My Eating also the
  Week Summary pill (+18 px, the value on its own line) and the Update Lists boxes; My Exercise the log form without the toggle.
- My Health: every tab (cards + Form boxes).
- My Shop and Settings: nothing moved (the Weekly Defaults header changed colour and radius only).

## Visual freeze
The first gate run was red on the visual freeze only (1029 passed): home, my-body, my-exercise-session, my-eating-day,
my-eating-update-lists and my-health differ, exactly the Z9.2 screens; my-shop and settings match. Those 6 were re-staged
from that run under the approval note in HANDOVER (a993168) and the gate re-run green. Before | after for each:
`visual-freeze-<name>-before-after.png` (360 px). The final lock of all 8 baselines waits for JC's "build OK".
