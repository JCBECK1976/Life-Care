# Z9.4 evidence — v2.156.5 (ca9c553) → v2.156.6

Before = build v2.156.5 at ca9c553; after = the v2.156.6 working tree. Same date and same seed data, 412 × 915, Slate and Classic (blue). Synthetic data only.

| file | what it shows |
|---|---|
| `<theme>-journal-before-after.png` | Z9.4-1: the Journal box empty, and with long text (the bar appears only when the text is longer than the box; the empty box was 1 px too short for the wrapped placeholder) |
| `<theme>-fullbreakdown-before-after.png` | Z9.4-2: Full Breakdown on a day and in the week view, next to Re-rate all lists |
| `<theme>-exercise-before-after.png` + `exercise-heights.md` | Z9.4-3: 3 exercise cards (one with a note); card heights 92 / 81 / 68 px before and after; Progress and Log 78.1 × 19 px, gap 8 px |
| `<theme>-profile-before-after.png` | Z9.4-4: My Profile My Comments as one white card |
| `<theme>-help-before-after.png` | Help → How it works: Add / + Add New, Bloods + Add, + Add Journal Entry in navy |
| `boxdiff.md` | the full box diff of all 145 states per theme (1 px tolerance) |

Box diff summary:
- **My Exercise states:** only the Progress and Log buttons change (21 → 19 px tall, Log 55.6 → 78.1 px wide, Log 2 px higher). They show as "only before / only after" too, because of the added `<style>` element. No other element moves.
- **Home → My Profile (and setup tab 1):** the My Comments card is 26 px shorter (183 → 157 px) because the grey inner box and its padding are gone. Everything below it moves up 26 px. This is the only layout change.
- **All other states:** no change. The Journal and Full Breakdown changes are colour and scroll bar only.
- The pill case is in `tests/z94.spec.js`: it seeds a logged "Moved up" card and checks that the card height is identical.
