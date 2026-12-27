# Z8: UI_CHANGES_v2 as v2.156.1: round 2 evidence (Coder, 27 Dec 2026)

**Source:** branch `wip/z8` (e61c3d7) = the reverts of Z7/Z7.1 (`git diff fb268b8` before v2.156.1 is empty), plus v2.156.1. Not on build or beta.
**Crops:** each PNG has v2.156.0 on the left and v2.156.1 on the right, Slate on the top row and Classic blue below. All are 412 px wide and use synthetic data.
**Position diff:** [BOXDIFF.md](BOXDIFF.md) covers 95 screen states and every button, field, heading, label, box and chart, with a 1 px tolerance.

## Position diff result
Nothing moved or resized by more than 1 px, except:
- **Change 22:** the meal form is 50 px shorter. Favourites is now a small link at the top right, so the list below moves up.
- **Change 23:** "Back to Sunday dinner" moves 18 px to the right, onto the right edge of the "Adding for" line.
- **Change 7:** "Show Feedback History (1)" is 8.6 px wider, from its new "▸".

The note pills (change 15) gained a 1 px border, but their padding is 1 px less, so their size is unchanged.

## Round 2 (Architect 27 Dec 18:05)
| Item | Done | Crop |
|---|---|---|
| 9 redo | Every info box that used the banner colour now uses `--lc-note-bg` (theme accent L88; Classic #c9d6f8, Slate #d9dfe8), about 30 boxes. They include: Last session, Notes from last session, Companion said / last feedback, the My Profile summary, Body Composition, the generator messages, the plan gate, HRT, onboarding and backup notes. Yellow boxes and bands follow too: the feedback "Opportunities" band, the just-added highlight, the Settings list highlight and the legal highlight. Rating/status text, chips and the severity scales are unchanged. | 09, 09b, 09c, 09d |
| 7 | No link underline in any theme (Slate's underline rule removed) | 01, 07* |
| 20 | Re-shot: Edit, Remove and Close side by side (viewed entry), then Save and Cancel, with the floating Save hidden for the shot | 20 |
| 13 | The Weekly Defaults header uses the My Day box header style: theme light strip (`--lc-light`), 1 px #cbd5e1 bottom line, #334155 text. Same size. | 13 |
| 15 | Note pills: background theme accent L96 (`--lc-pill-bg`), 1 px border at L88, no shadow, same size | 15 |
| 17 | The box holding "Adding for…", the pickers and the search uses `--lc-note-bg`, with the container shadow. No new container. | 17, 23 |
| 19 | Fields get a 2 px theme-accent ring, shown only on `:focus-visible`. Buttons keep their 3 px ring. | 19 |
| 23 | "Back to …" sits on the "Adding for…" line, right-aligned. Same button, same size. | 23 |
| 22 | Unchanged: the heart saves at once | 22 |
| Add custom | Navy, like every Add | - |
| Outline buttons not on the list | Stay outline buttons, with the shadow | - |

## Gate (full run, before the last two test updates)
- **Lint:** 0 errors.
- **Functions tests:** passed.
- **Playwright:** 1004 passed, 4 failed.
  - Two tests asserted the old info colour (v21060, v2400). Both were updated to `--lc-note-bg` and now pass.
  - `visual-freeze`: expected. The baselines wait for JC's OK.
  - **`v21390` (N4, JC 15 Dec):** fails, and this one is a question.
- **Z8-T:** tester-journey now runs on a fixed clock (Wed 30 Dec 2026, after the synthetic data). It passes 3 runs out of 3. The 27 Dec failure was date-dependent (a Sunday).

## Question for the Architect
**Q11, change 13 vs N4:** N4 (v2.139.0) requires the Weekly Defaults header to stand out from the "My Shopping List" panel behind it, so the box's rounded top shows.
- With the My Day style, the header is the theme light colour. In Classic that is #dbeafe, which is the **same** as the panel behind it (see crop 13, Classic row).
- In Slate the two differ only slightly.

Should I:
- (a) keep the My Day style and retire the N4 check (the box border and bottom line still outline it);
- (b) use the My Day style with a different strip colour, e.g. `--lc-note-bg`;
- (c) something else?

I left the N4 test failing and did not change it.
