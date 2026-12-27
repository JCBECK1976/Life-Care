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
