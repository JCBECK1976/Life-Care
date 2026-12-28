# Z9.3 evidence: v2.156.4 → v2.156.5 (JC's review 28 Dec 21:58)

Before = v2.156.4 (`fe0f951`), after = v2.156.5, both captured on 28 Dec 2026 with the same harness (`tests/z6-pages.spec.js`),
412 × 915 px, full page, synthetic data, local emulator. `after/` = every state below in Slate and Classic (`<theme>--<page>--<state>.png`);
`before/` = v2.156.4 for Journal, Eating Lists and My Health to compare. `BOXDIFF.md` = all 149 states, before vs after.

## What to look at
| Item | Shots (slate and classic) |
|---|---|
| Z9.3-1 My Comments | `my-body-page`, `my-exercise-page`, `my-eating-page`, `my-health-page` (the comments box, bottom of each) |
| Z9.3-2/3 Eating Lists, 3 modes + item lists | `my-eating-update-lists`, `-update-lists-meal`, `-update-lists-own` |
| Z9.3-4/5 meal form (placeholder, label colour) | `my-eating-meal-form`, `my-eating-meal-form-fav` |
| Z9.3-3 exercise Progress divider | `my-exercise-progress` |
| Z9.3-6 My Health, 7 tabs | `my-health-page`, `-tab-2`, `-tab-3`, `-tab-4`, `-symptoms`, `-hrt`, `-gp-prep` |
| Z9.3-7 Home unchanged | `home-page`, `home-my-day` |
| Z9.3-8 Journal before / after Add | `home-journal-typed`, `home-journal-added` |
| Navy "+ Add" in 8 themes | `add-strip-8-themes.png` |

## Z9.3-8: why "+ Add Journal Entry" seemed not to work
The entry **was saved** (v2.156.4 too), but Recent Entries stayed collapsed and the "✓ Journal entry added" note showed at the
top of the page, off screen, so nothing changed where JC was looking. With the box empty the button was half-faded and did nothing.
Now it is always the solid navy Add (like "+ Add Exercise"); an empty tap shows "Type your entry above first" under it and
puts the cursor in the box; a save opens Recent Entries with the new entry first and shows "✓ Journal entry added" under the button.
Test: `tests/z93-journal.spec.js` (types, taps Add, entry shown, saved, still there after reload).

## Navy "+ Add" in all 8 themes
Navy `#1e3a5f`, white text in every theme: text contrast **11.5:1**; button against the box behind it **9.3–10.7:1**
(Classic 9.43, Purple 10.66, Green 10.39, Teal 10.32, Rose 10.40, Amber 10.33, Indigo 10.39, Slate 9.33).
Every "+ Add …" button uses it, **except**: My Health → Medications and Bloods "+ Add" (these open their forms and use the
icon-tile style), and the samples in Help → How it works (drawn in the old muted style). Left unchanged: for JC to decide.

## Z9.3-4 placeholders: fields whose placeholder changed
One rule in `index.html` (`input::placeholder, textarea::placeholder { font-size: 13px; color: #757575 }`). Fields measured in
v2.156.4 whose placeholder was a different size (the grey was already #757575 everywhere):
| Field | Was |
|---|---|
| Meal form "e.g. '28g bar', 'small bowl'…" (Enter any differences…) | 16 px |
| My Comments "e.g. work events this week, ate badly" (Home, My Body, My Exercise, My Health) | 12 px |
| My Eating day comments "e.g. Ate out, exam stress, birthday..." | 12 px |
| Journal "How are you feeling? What's on your mind today..." | 12 px |
Every other measured field (Update Lists search/meal name/portions, My Health General/Vitals/log) was already 13 px. Settings and
the Home profile tabs were not measured before; `tests/z93-placeholder.spec.js` now checks every placeholder on the six pages,
the three Health pilot tabs, the three Update Lists modes and the meal form.

## Notes for the Architect
- Z9.3-1 vs Z9.3-7: the Home **My Comments** box (bottom of Home) also moved to Journal format (40 px shorter), as "every page"
  says. Nothing else on Home changed apart from Z9.3-8 (box diff: the only moves on Home are below that box).
- Exercise Progress divider: only the Progress week rows changed (`#f8fafc` → `#f1f5f9`); the feedback-decision rows keep theirs.
