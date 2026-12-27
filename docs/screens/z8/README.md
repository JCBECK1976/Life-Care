# Z8: UI_CHANGES_v2 as v2.156.1: evidence and questions (Coder, 27 Dec 2026)

Starting point: build reverted to v2.156.0. The two revert commits are made locally: `git diff fb268b8` is empty.
Each PNG has v2.156.0 on the left and v2.156.1 on the right, Slate on the top row and Classic blue below. All crops are 412 px wide and use synthetic data.
Element-position diff: [BOXDIFF.md](BOXDIFF.md). It covers 91 screen states and every button, field, heading, label, box and chart, with a tolerance of 1 px.

## Position diff result
Nothing moved or resized by more than 1 px, with two exceptions, both allowed by the spec:
- **Change 22:** the meal form is 50 px shorter, because the full-width "Add to Favourites" button became a small link at the top right. The list below moves up 50 px.
- **Change 7:** "Show Feedback History (1)" on Home is 8.6 px wider, because it had no arrow and gained "▸" (change 7: "or ▸/▾ if none").

## Status per change
| # | Done | Crop |
|---|---|---|
| 1 | My Comments box = the theme palette box (My Journal's light + border), via new theme vars `--lc-light`, `--lc-light-border` | 01 |
| 2 | Companion Energy = the Snap tile's shadow | 02 |
| 3, 4, 11, 21 | Container/card shadow on every white bordered box (71 places, including stat cards, chart cards and symptom/HRT/GP cards) | 03, 04, 11, 21 |
| 5 | Button shadows set to the spec values. Close/Edit/Cancel follow #20. Other colours unchanged | 05 |
| 6 | Every "+ Add …", "Add" and "Add to …" button (34) is solid navy #1e3a5f with white text. Header tiles are unchanged (#14) | 06, 06b |
| 7 | Show Feedback (×7), Show Feedback History (×2), Show earlier days, View more (×3) and How this is calculated are links. My Profile now uses the theme's dark accent text. Refresh was already a link | 07, 07b, 07c |
| 8 | FormCard shadow set to the spec value | 08, 08b |
| 9 | INFO_BOX and 37 yellow/amber info boxes now use the Help Me with What to Eat colour (note-bg / banner-border). A field inside one gets a normal #cbd5e1 border | 09, 09b |
| 10 | Text fields, textareas and selects get the 0 1px 2px shadow | 10 |
| 12, 14, 16, 18 | Already as specified in v2.156.0. Shown unchanged | 12, 14, 16, 18 |
| 20 | Close #1e293b, Edit #64748b, Cancel #f8fafc / #cbd5e1 / #334155 | 20, 20b |
| 22 | Favourites moved to the top right of the meal card as a small link-style heart | 22 |
| Also | "My Comments (optional)" with a capital C. Shopping list unchanged apart from the shadows | 01, also |
| 13, 15, 17, 19, 23 | **Not done. Questions below (R3)** | 15, 17, 19, 23 show v2.156.0 |

## Questions for the Architect (R3). Each item is unchanged until answered
1. **#13 Weekly Defaults header:** which header is "the theme palette header design"? Today it's banner-bg / banner-border / banner-text. Should it be the My Day "My Eating" box header (theme light + accent border), or something else?
2. **#15 Exercise note pills:** what exact colour is "a lighter tint of the theme palette"? Today it's note-bg (L88; Slate #d9dfe8). Should it be theme light (Slate #f1f5f9, Classic #dbeafe)? And for the "very subtle 1px border", is the theme light-border (L78) right?
3. **#17 Update Eating Lists:** the panel is already the light grey FormCard, and its content boxes are white (they now have the container shadow). Which existing element is the "theme box" in the middle? Today there is no theme-coloured layer between them, so adding one would be a new container (R2).
4. **#19 Thick blue outline on open forms:** the only thick ring I can find is the keyboard focus ring on the focused search field (2 px, the theme focus colour). Removing it fails WCAG 2.4.7 Focus Visible. Is that the outline meant? If so, should it be thinner, or kept?
5. **#23 "Back to Saturday breakfast":** in v2.156.0 it is already the mid-grey `secondary` button, at 11 px with 2×8 padding. What makes it a "pill" that should change? Options: the radius, the padding, or putting it on its own line beside the text. "Same text and size" leaves only the radius, but I don't want to guess.
6. **#22 "chosen before Confirm":** the heart still saves to Favourites at once (one tap, as v2.115.0 F2). Should it instead only mark the choice and save on Confirm?
7. **#6 "Add custom: …"** (My Exercise search): an earlier JC decision (v2.55.0) and its test say it's *outlined*, under the main match. I left it as it was. Is it an "Add" button?
8. **#9 What counts as yellow:**
   - These are left unchanged: the "Check me" and warning badges, the yellow "Opportunities" section in Home feedback, the new-item highlight (yellow #fef9c3 with an amber outline), symptom severity colours, and the amber energy segments.
   - Also: the info boxes kept their amber-brown text (#92400e) on the new blue-grey (R1). Should that text become the theme text colour?
9. **#7 Outline buttons not on the list:** Send Feedback (footer), Show days, Stopped Exercises and Show Recommendations stay outline buttons, and now have a shadow (#5). Is that correct?
10. **Gate vs baselines:** the full gate can't be green with the new look until the visual-freeze baselines are re-staged, and that waits for JC's OK. Nothing is on build yet. Once JC OKs the crops, I re-stage the baselines and ship the reverts plus v2.156.1 together with ship.sh.
