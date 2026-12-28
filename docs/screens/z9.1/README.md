# Z9.1 evidence — v2.156.3 (synthetic data, 412 px)

Built on local branch z9 commit b2345b3 (on top of a20e74e v2.156.2). **Not on /build/ yet**: the gate is red on
the visual freeze test only (see below), so ship.sh committed and pushed nothing. /build/ is still v2.156.1 (865bf80).

## Items
| item | change | proof |
|---|---|---|
| Z9.1-1 | Favourites already saved shows **Added ♥**; aria-label "Added to Favourites" | `screens/*meal-form-fav.png`, tests/v21150 |
| Z9.1-2 | Slate only: L2 = #e2e8f0, 1px #cbd5e1 (new `--lc-l2-bg/--lc-l2-border`; other themes keep their light colour) | tests/z91-layers (computed colours) |
| Z9.1-3 | Exercise rows = white L3 cards with the card shadow, 8 px gaps, like the measurement rows | `*day-mon.png`, `*progress.png` |
| Z9.1-4 | Log form: read-only boxes (Editing, Logged, Notes, Companion feedback, Range) stay on top; Week … Save/Update + Cancel in their own raised form card; Session Quality an L2 box inside it. Same for the edit of a logged week | `*log-form-nofloat.png`, `*log-form-edit.png`, tests/z91-layers |
| Z9.1-5 | Closed Log = Progress (fill, border, text, shadow) on every measurement and exercise row — test compares computed styles | tests/z91-layers |
| Z9.1-6 | Cause: /build/ was never updated past v2.156.1, where Log was white with a border and rows had no cards. JC's phone was showing v2.156.1; the harness ran the Z9 code. The test now runs on the real app in Slate | tests/z91-layers |
| Z9.1-7 | Chat icon: see below | `Z9.1-7-*-frames.png`, tests/z91-bubble |
| Z9-5 | "= 450 kcal" stays on one line: Slate + Classic, 360 + 412 px (form padding 12px 14px → 12px 5px) | tests/z91-layers (4 cases) |
| Q2 | Update Eating Lists root = form layer | — |

## Z9.1-7 chat icon — cause
v2.156.1 (what /build/ runs) still has `src/lib/bubbleLift.js` (Z6 review 8): it moves the icon up with
`transform: translateY(...)` whenever right-edge buttons sit beneath it (−256 px on My Eating), and the icon used the
`ai` button variant's small shadow instead of prod's. That is why it sat at a different height on each screen and
moved while scrolling. Z9 removed the lift and restored prod's exact style; v2.156.3 is byte-identical to prod
v2.154.7 for the icon (fixed, `bottom/right: calc(12px + env(safe-area-inset-*))`, 52×52, shadow 0 4px 14px).
No ancestor has transform/filter/contain/will-change (the test checks every ancestor). The floating Update bar does not move it.

Proof (`Z9.1-7-<page>-frames.png`): 412 px, touch + mobile emulation, scroll down then up on My Body, My Exercise
(log form open, floating Update showing) and My Eating; every 4th frame the viewport shrinks 915 → 859 px (browser
bottom bar shown). Top row v2.156.3: the icon is 12 px from the bottom and right in every frame. Bottom row v2.156.1: lifted.
tests/z91-bubble asserts this on every frame (3 pages, ~16 frames each).

## Box diff vs v2.156.2 (`BOXDIFF.md`, both sets captured 28 Dec)
Only My Exercise states (Z9.1-3/4; Home setup tab 3 shows the same exercise day) and the meal form (Z9-5) move. Nothing else.

## Gate
lint 0 errors · functions 60/60 · Playwright 1020 passed, 1 failed, 8 skipped · the failure is visual-freeze (360 px) on
`my-exercise-session` (Z9.1-3/4, intended) and `my-shop` (only the fixed chat icon's position in a full-page shot —
`visual-freeze-my-shop-diff.png`; the page itself is unchanged). Green needs those two baselines re-staged, which waits for JC's OK.
