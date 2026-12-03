import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { additiveInfo, eNumber } from "../src/components/Additives.jsx";
import { HIGH_RISK, OFF_TAKEN, OFF_SOURCE } from "../src/data/offHighRiskAdditives.js";

// v2.69.0 (C2): additives as a count; amber ONLY for Open Food Facts "high risk of over exposure" (bundled, dated list);
// "Add. ?" when not known (a photo) — never guessed.
test("the bundled list: 38 E-numbers, dated, with its source", () => {
  expect(Object.keys(HIGH_RISK)).toHaveLength(38);
  expect(HIGH_RISK.E250).toBe("Sodium nitrite");
  expect(HIGH_RISK.E330).toBeUndefined();                         // citric acid: not high risk
  expect(OFF_TAKEN).toBe("2026-11-30"); expect(OFF_SOURCE).toContain("openfoodfacts.org");
});
test("count + high-risk count from additives_tags; unknown = null", () => {
  expect(eNumber("en:e407a")).toBe("E407A"); expect(HIGH_RISK.E407A).toBeTruthy();
  expect(additiveInfo(["en:e330", "en:e250", "en:e211"])).toMatchObject({ count: 3, high: 2 });
  expect(additiveInfo([])).toMatchObject({ count: 0, high: 0 });
  expect(additiveInfo(undefined)).toBe(null);
});
test("Snap result shows 'Add. ?' (a photo: additives not known)", async ({ page }) => {
  const { errors } = await openApp(page);
  await tab(page, "My Eating"); await page.getByRole("button", { name: /^Sun( \d+)?$/ }).first().click();
  await page.getByTestId("picker-trigger").first().click(); await page.getByTestId("act-snap").click();
  const box = page.getByTestId("picker-snap");
  await box.getByTestId("snap-choose").locator("input").setInputFiles({ name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") });
  await expect(box.getByTestId("additives-row").getByTestId("additives")).toHaveText("Add. ?");   // v2.76.0 (E1): its own full-width row
  await page.getByTestId("picker-sheet").getByRole("button", { name: "Close the list" }).click().catch(() => {});
  expect(errors).toEqual([]);
});
