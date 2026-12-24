# Release notes: v2.60.1 → v2.103.0 (beta and main)

Prepared by the Coder, 3 Dec 2026. **Not released.** Beta and main are both on v2.60.1 (26 Nov). Build is on v2.103.0 (`dc1335a`). This lists everything a release would bring, grouped by area. The same notes cover beta and main, because both get the same build.

**Before releasing (when JC says "release"):**
1. Take a Beta backup first.
2. Release to beta, then main (PR build → beta, then PR beta → main; the Architect tags it).
3. JC runs "Android → Play internal testing" with upload ticked.

## My Eating: choosing and confirming food
- **One confirm card for every way of choosing food** (v2.89.0, v2.96.0): list picks, Favourites, Snap, Upload and the Home box all show the same card. It has the name, values, Additives, Portions (½, 1, 1½, 2, 3 or typed) with "= N kcal", rating, Re-check and a "differences" box. Week → Set Defaults has it too.
- **The card sits between the search box and the list** (v2.93.0), so the list stays visible underneath.
- **Tapping a filled meal row opens straight into its card** (v2.102.0). There's no extra Edit Item tap. Tapping another item swaps it, and empty rows open with no card.
- **Editing a meal row uses the same card** (v2.97.0), with 🗑 Remove still there.
- **Picker buttons in a fixed order** (v2.92.0): Snap · Favourites · Edit Item · Remove · Add to List.
- **Re-check:**
  - shows "Checking…" in the button (v2.80.4);
  - gives the same kind of answer as the first check (v2.80.6);
  - when it can't do better, it says so and asks one clear question instead of throwing the result away (v2.99.0).
- **Save a re-check to your list** (v2.100.0):
  - After a Re-check, a tick "Also save to my list (per 1 portion)" appears, off by default.
  - A typed Additives count is saved to the list item.
  - Days already planned never change.
- **Build a meal** (v2.101.0): each food gets its own quantity (× 2), and "How many portions does this make?" starts at 1. Everything in a list counts as 1 portion.
- **Leaving My Eating closes its open panels** (v2.98.0).
- **Snap portions** (v2.61.0): a Portions box, plus "N seen in photo" for a group of the same thing. It sizes one item, or one sensible portion of a large item (v2.80.6).
- **Snap recognises your list item** (v2.64.0, v2.67.0): it shows "✓ Matched: [item]". If its values differ, it asks "Also update [item] in your list for next time?"
- **Snap adds to TODAY again** (v2.80.1). After the clocks went back, it had been saving to the day before.
- **A day keeps its own copy of a food** (v2.64.0): editing a list item never changes past days.
- **My Shop:** the week shown follows the week you're on. The shopping list counts every planned row, works with just one item, and gives a clear message when nothing is planned (v2.64.1).

## Nutrition colours and additives
- **Traffic-light colours** on the nutrient numbers in Snap results and the Food Checker (v2.68.0). They are text colours with the level in words.
- **Additives:**
  - "Add. N" (grey; tap it to see the E-numbers). It's amber only for an additive with a high risk of over-exposure (v2.69.0).
  - Additives now come with every nutrition result, from photos and names as well as barcodes (v2.81.0, v2.84.0).
  - An Additives box sits on the confirm card and the list item card (v2.90.0).
  - Its own full-width line in every food result (v2.76.0).
  - An "Add." column in the day and week Nutrition Overview (v2.77.0).
- **Refresh additives for existing list items** (v2.82.0, v2.85.0). It works on long lists and says clearly what it did.

## Home Snap and "What is this?" box
- **Home Snap opens the "What is this?" box first** (v2.65.0, v2.62.0), with Snap or Upload. The box is shared with share-in from other apps.
- **From the box you can:**
  - Add to today's eating; the new row is highlighted;
  - use the Food Checker (v2.70.0);
  - read a barcode from a photo where the phone supports it (v2.71.0);
  - Help Me with What to Eat (v2.72.0);
  - add Body stats (weight from a scale or app screenshot) or Health (medications or bloods, reviewed before saving) (v2.70.0, v2.78.0).
- **Picture buttons** (v2.79.0, v2.80.0, v2.80.5): one set app-wide, all the same size. They are Snap (camera), Upload (photos) and Bar Code (only where it works). They're on My Body and My Health too.

## My Exercise
- **Undo instead of Remove** on a Companion recommendation (v2.60.2). It never deletes the exercise.
- **The card and the Log form always show both lines** (v2.66.0, v2.80.3): the last session and the next target. With no target yet, it shows "Next session: to be set".
- **Soft delete** (v2.73.0): a deleted exercise stays 30 days in Settings → 🗑 Recently deleted, with ↩ Restore.

## Health connections and weigh-ins
- **One 🔗 Connections section in Settings** (v2.95.0). The web Google Fit sign-in is gone; it was blocked by Advanced Protection.
- **The web never pretends to connect** (v2.87.0, v2.94.0). Steps and weigh-in imports happen in the Android app; on the web the app says so.
- **Hints point to the right place** (v2.103.0):
  - On the phone, they're a link "Settings → 🔗 Connections" that opens Settings at Connections.
  - On the web, they say "Connect in the Lifecare phone app (Android)", with no dead link.

## Sign-in, header and privacy
- **Android Google sign-in fixed** (v2.72.1).
- **Signing in after signing out never hits a dead end** (v2.80.2).
- **Header:** the signed-in person's first name shows under the cog (v2.75.0).
- **Privacy:**
  - personal health details were removed from the app's code (v2.88.0);
  - the built-in starting data is now empty, with no real records (v2.90.1).
- **Look around** (v2.74.0–v2.91.0, v2.86.0, v2.88.1): a read-only, empty tour of the app for people who are signed out. It sits behind a switch and is **off** unless turned on.

## For the Architect
- 55 versions (v2.60.2 → v2.103.0) are on build, each through the full gate (lint + all Playwright tests).
- There's no change to the Firebase rules.
- The app's AI model is unchanged (`claude-sonnet-4-6`).
- Data: new fields are additive (for example additives on list items, `_before` on exercise decisions, soft-deleted exercises kept in the person's record). Old records are read as before.
- Known test flake (not from this work): `v2330` "Sign out everywhere" sometimes misses the 25 s wait for the second copy to sign out (1 in 3–6 runs alone, the same on v2.102.0). The gate passed on re-run.
- Still only provable on JC's phone (the reason for this release): Connections (Health Connect steps and weigh-ins), native Google sign-in, and the phone-app "Settings → 🔗 Connections" links.
