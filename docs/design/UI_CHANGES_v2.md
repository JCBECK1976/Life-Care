# Lifecare Companion: UI change list v2 (JC, 27 Dec 2026)

**This replaces UI_BASELINE.md v1.0/1.1, which is withdrawn.**
The starting point is **v2.156.0 (build commit fb268b8)**: the version JC reviewed on 26 Dec at 17:33. v2.157.0 and v2.157.1 (Z7, Z7.1) are scrapped completely.

This is **not a redesign**. Only the 14 changes below are made. Everything else stays exactly as it is in v2.156.0.

## Hard rules
- **R1:** No change to any size, font size, font weight, spacing, padding, icon, text, wording, layout or position unless a change below says so. That includes buttons, headings, cards and fields.
- **R2:** No new containers or wrappers. No moving things into or out of boxes.
- **R3:** If a change below is unclear, or applying it seems to need anything else to change, **stop and ask**. List it as a question for the Architect, who takes it to JC. No decisions without JC's approval.
- **R4:** The header (logo, name, Help, ⚙, person switch) and every tab bar (page tabs, sub-tabs, day tabs) are not touched.

## The changes
1. **Containers follow the theme**, as in v2.156.0. **My Comments** cards take the theme palette background, the same as My Journal. (The log *forms* are the light grey; the My Comments container itself is not.)
2. **Companion Energy and Snap** on Home stay exactly as in v2.156.0.
3. **Every container gets a shadow** so it stands off the page. This is the one change to the agreed baseline. Value: `0 1px 2px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.06)`. Nothing else about the container changes.
4. **Every card** (body stat cards such as Weight, measurement cards, exercise cards, list items) gets the same shadow.
5. **Every button gets a shadow** and keeps the colours agreed in the Z6 baseline:
   - AI = electric blue;
   - Close = darkest grey, Edit = dark grey, Update/Back = mid grey, Cancel = light grey;
   - Delete/Clear = red; Remove/Stop/Sign out everywhere = pink;
   - Open/Log/Progress = their view blues;
   - select options as Z6;
   - Show Feedback outline;
   - tiles as Z6.

   Shadow: `0 1px 2px rgba(15,23,42,.12), 0 2px 6px rgba(15,23,42,.10)`, and `0 1px 2px rgba(15,23,42,.10)` on small buttons. No size or text change.
6. **"Add" buttons (every + Add …, Add, Add to …) change colour:** the pale blue from the original Classic blue palette (`#dbeafe` fill, `#93c5fd` border) with dark text (`#1e3a8a`). This is the same in every theme. Electric blue is for AI buttons only. Save, Confirm and Apply stay as they are in v2.156.0.
7. **Links that open more information are links, not buttons.** That covers: ▼ My Profile, Show Feedback History, Show earlier days, View more, Refresh, How this is calculated.
   - Style: the theme's dark accent text, the same size as now, with the arrow icon each already has (or ▸/▾ if it has none), no border, no background, no shadow.
   - Show Feedback stays as the outline button (change 5).
8. **Forms when opened** (log forms, Add/Edit forms, Copy Day/Week, meal selection, Update Eating Lists form area, Send Feedback form) use the light grey `#f1f5f9`, with rounded corners, a subtle 1px `#e2e8f0` border, and the shadow `0 2px 4px rgba(15,23,42,.06), 0 8px 20px rgba(15,23,42,.08)`. No other change.
9. **Information boxes** (hints, guidance, "Enter any differences…", "Set for this session", Companion said, editing banner, all the yellow boxes) use the **same colour as the Help Me with What to Eat box** (the theme tint at lightness 88, which is the darker grey in Slate), so they stand out on the light grey forms. They keep their existing text, size and layout. No yellow anywhere.
10. **White content fields** (inputs, textareas, selects) get a barely visible shadow, `0 1px 2px rgba(15,23,42,.05)`, so they aren't completely flat.
11. **Charts:** keep the agreed label changes from Z5/Z6 (vertical labels, stepped weeks → months → quarters → years, labels that don't overlap, value on tap). The chart card gets the change 3 shadow.
12. **Session Quality** keeps the theme palette background.
13. **My Shop → Weekly Defaults header** uses the theme palette header design (like the other section headers in the theme colour).
14. **The three header-row tile buttons** (Snap / Upload / Log on My Body; Upload / + Add on Medications and Bloods) stay as in v2.156.0.

Also:
- **My Shopping List:** the "Add item to shopping list" field and button should not have their own extra container. Put them back directly in the list box, as in v2.156.0, with the buttons shadowed.
- **"My Comments (optional)":** a capital C (wording change already approved).

## Evidence before JC looks
- Before/after crops (v2.156.0 vs new), 412 px, synthetic data, in Slate and Classic blue, **one pair per change number**.
- A pixel-diff check: apart from colour and shadow, nothing has moved. Element boxes (x, y, width, height) for every button, heading, card and field must be identical to v2.156.0, within 1 px. Any element that moved is listed and explained, or fixed.
