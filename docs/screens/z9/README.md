# Z9 consistency pass: evidence for the Architect (v2.156.2, not shipped)

Base: build 865bf80 (v2.156.1). Work: local branch `z9` in the Coder's worktree, not pushed (no authorisation yet to commit source outside `scripts/ship.sh`). Nothing on /build/, nothing on beta.
Synthetic data only, 412 px phone. Slate is the main set; Classic is in the crops as a second theme.

## The root-cause fix
The five layers are defined once in `src/constants/layers.js`: `layer(name, style)` plus the tokens (`SHADOW_CARD` = change 3, `SHADOW_FORM` = change 8, `L2_BG`/`L2_BORDER`, `FORM_BG`/`FORM_BORDER`, `INFO_BG`). Every container calls `layer(...)` and carries `data-layer="L1|L2|L3|form|info"`. `layer()` replaces the container's own background and shadow with the layer's and recolours its border to the layer border. Shadow strengths are unchanged.
`FormCard`/`formCard()` (change 8) and `INFO_BOX` (change 9) now come from the same tokens.

- **CONTAINERS.md**: every container: screen | component | layer. Runtime audit: 466 container boxes across all Slate states, **0 without a layer**. Section 3 lists what is excluded on purpose, and why.
- **shots/**: full-screen Slate shots of every tab, sub-tab, form and panel (58 states, `slate--<Page>--<state>.png`).
- **crops/**: before (v2.156.1) | after (v2.156.2), Slate row then Classic row, one per Z9 item.
- **BOXDIFF.md**: element positions vs v2.156.1, 1 px tolerance.

## Z9 items
| # | Change | Crop |
|---|---|---|
| 1 | Chat icon fixed bottom right as in prod v2.154.7 (12 px / 12 px, 52 px, prod shadow); the scroll-lift code (`bubbleLift.js`) removed | Z9-01 |
| 2 | Measurements white content areas shadowed (L3) | Z9-02 |
| 3 | Measurement Progress panel = L3 white | Z9-03 |
| 4 | Exercise Progress panel = L3 white | Z9-04 |
| 5 | Meal selection form (Add and Edit) = form layer: rounded 12, form shadow, inset 8 px in the sheet so the corners and shadow show | Z9-05 |
| 6 | Favourites = square 40 px navy Add button, "Add" over ♡ (♥ when saved), top right beside the name, saves at once; aria-label "Add to Favourites" / "In Favourites" | Z9-06 |
| 7 | Week Summary pills shadowed | Z9-07 |
| 8 | Show days / Hide days = link style | Z9-08 |
| 9 | My Eating Summary, Week and Day containers shadowed | Z9-09a/b/c |
| 10 | My Shop: all containers shadowed | Z9-10 |
| 11 | My Health, all tabs: all containers shadowed | Z9-11a/b/c |
| 12 | Each measurement row = its own L3 white card inside the L2 container | Z9-12 |
| 13 | Log button = the same style as Progress beside it | Z9-13 |
| 14 | Snap / Upload / Log tiles: one identical shadow (SHADOW.sm) | Z9-14 |
| 15 | Exercise week card: editing = form (grey); viewing = L3 | Z9-15 |
| 16 | Add/Edit Medication = form panel; Stopped Medications = L3 | Z9-16 |
| 17 | Symptoms check-in inside an L2 container | Z9-17 |
| 18 | Recommendations Daily Nutrition box and "Your information is private" box = `--lc-note-bg` (info) | Z9-18 |
| 19 | Week Summary and Week Nutrition Overview = the same L2 container | Z9-19 |
| 20 | "Moved up" pill: the same shape and 1 px border as Consolidated / Eased back, own colour | Z9-20 |
| 21 | Regenerate Warm-Up & Cool-Down = the same full width as Generate | Z9-21 |
| 22 | Icon-only close ✕ buttons: one size (24 × 24), #1e293b (18 buttons; remove-✕ buttons in lists not included) | Z9-22a/b |

## Box diff: what moved (BOXDIFF.md)
Allowed and expected:
- Z9-1: the chat icon sits 64 px lower than v2.156.1 (back at the prod position).
- Z9-6: the meal card is 24 px taller (the 40 px button beside the name).
- Z9-12: My Body Measurements is 63 px taller (the gap between the row cards).
- Z9-17: Symptoms is 28 px taller (the L2 container's padding).
- Z9-21: the Warm-Up button is 12 px wider.

Outside the list (please confirm):
- **Z9-22**: the close ✕ buttons themselves change size (e.g. 14×18 → 24×24 on the My Eating health banner; 30×26 → 24×24 on the chart close). A -3 px vertical margin keeps their rows at the old height, so nothing around them moves.
- **Z9-5**: the 8 px inset narrows the meal card's content by 18 px, so on Classic "= 450 kcal" wraps under the portion buttons. Without the inset the corners and shadow sit on the screen edge and cannot be seen.
- **Z9-12**: the open measurement panel (Progress / Log) uses 6 px of the row card's side padding, so the Log form inside keeps its width and the Snap Confirm / Re-check / Cancel buttons still fit at 360 px.
Fixed during the pass: the first ✕ size (28 px) made the health banner and two chart headers 10 px taller (now 0). The first Z9-6 padding narrowed the whole card (now only the name line). Gate run 1 caught a cut-off Re-check button at 360 px (fixed as above).

Test changes: `tests/v21150.spec.js` checks the new button text and aria-label, and waits 350 ms between taps. The button text now starts with "Add", so the existing double-tap guard (`src/lib/tapGuard.js`, 300 ms) applies to it, as it does to every Add button.

## Questions (R3: not decided by the Coder)
1. **Z9-13**: Log now uses exactly the Progress colours (indigo). Or should Log keep its own colour with the same shape?
2. **Update Eating Lists root** (change 17: note-bg + shadow): tagged `info`, so it lost its shadow. Should it be L2, or stay info?
3. **Overlays** (dialogs, bottom sheets, dropdowns, toasts): left as they are and listed as excluded in CONTAINERS.md. Should they be L1?
4. **Radii**: each container keeps its own radius (8 / 10 / 12). Unify per layer?
5. **Z9-6**: when the item is already a favourite the button shows "Add" over ♥. Keep, or a different word (e.g. "Saved")?
6. **Slate**: the L2 tint (#f1f5f9) is the same grey as the form layer, so in Slate an L2 container and a form differ only by border colour and shadow strength. OK?
7. **Z9-22 size**: 24 × 24 (WCAG 2.5.8 minimum) so rows don't grow. Or 28 or 44, accepting the 10 px row growth?

## Gate
See the HANDOVER (Coder) entry for the result of lint, the full Playwright suite and the functions tests. `visual-freeze` is expected to fail until the 8 baselines are re-staged after JC's OK.
