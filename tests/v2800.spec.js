import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.80.0 (Architect 1 Dec 12:10, E5): ONE set of picture buttons app-wide (PicButtons, the Home Snap tile style: icon with
// a word underneath) — Snap · Upload · Bar Code — in the Home Snap overlay, My Eating's Snap, the Food Checker, Help Me,
// My Body and My Health. Bar Code only where the phone can read barcodes.
async function words(page, prefix) {
  return page.locator('[data-testid="' + prefix + '-buttons"] label').evaluateAll((ls) => ls.map((l) => ({ w: l.innerText.replace(/\s+/g, " ").trim(), r: getComputedStyle(l).borderTopLeftRadius, bg: getComputedStyle(l).backgroundColor })));
}
const SU = ["Snap", "Upload"], SUB = ["Snap", "Upload", "Bar Code"];
const only = (arr) => arr.map((x) => x.w.replace(/^\S+\s/, ""));   // drop the icon

test("the same Snap · Upload · Bar Code buttons everywhere", async ({ page }) => {
  await page.addInitScript(() => { window.BarcodeDetector = class { constructor() {} async detect() { return []; } }; });
  const { errors } = await openApp(page);
  await page.getByTestId("home-snap-tile").click();
  const home = await words(page, "wit");
  expect(only(home)).toEqual(SU);
  await page.getByTestId("wit-cancel").click();
  await tab(page, "My Eating"); await page.getByRole("button", { name: /^Sun( \d+)?$/ }).first().click();
  await page.getByTestId("picker-trigger").first().click(); await page.getByTestId("act-snap").click();
  expect(only(await words(page, "snap"))).toEqual(SU);
  await page.getByTestId("picker-sheet").getByRole("button", { name: "Close the list" }).click().catch(() => {});
  await page.getByText("🍽 Help Me with What to Eat").scrollIntoViewIfNeeded();
  await page.getByText("🍽 Help Me with What to Eat").locator("xpath=..").getByRole("button", { name: /^lunch$/i }).click();
  expect(only(await words(page, "help"))).toEqual(SUB);
  await tab(page, "My Shop");
  expect(only(await words(page, "food"))).toEqual(SUB);
  await tab(page, "My Body");
  expect(only(await words(page, "body-pic"))).toEqual(SU);
  await tab(page, "My Health");
  const health = await words(page, "health-pic");
  expect(only(health)).toEqual(SU);
  for (const b of home.concat(health)) { expect(b.r).toBe("12px");   /* Z7 B14: tiles = content-card radius */ expect(b.bg).toBe("rgb(255, 255, 255)"); }   // one look
  expect(errors).toEqual([]);
});
