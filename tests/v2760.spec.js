import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { keyItems, NUTRI_ABBR } from "../src/components/NutriKey.jsx";

// v2.76.0 (Architect 1 Dec 12:10, E1): in every food result the additives sit on their OWN full-width row under the
// nutrient values, and a small key at the bottom names every abbreviation shown there (only those).
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };

test("the key lists only known abbreviations, once each, in order", () => {
  expect(keyItems(["kcal", "prot", "fat", "s/fat", "Add.", "kcal", "salt"])).toEqual(["kcal", "prot", "s/fat", "Add."]);
  expect(NUTRI_ABBR).toMatchObject({ kcal: "calories", prot: "protein", "s/fat": "saturated fat", carbs: "carbohydrate", fib: "fibre", "Add.": "additives" });
});

test("Snap result: additives on their own full-width row, then the key", async ({ page }) => {
  const { errors } = await openApp(page);
  await tab(page, "My Eating"); await page.getByRole("button", { name: /^Sun( \d+)?$/ }).first().click();
  await page.getByTestId("picker-trigger").first().click(); await page.getByTestId("act-snap").click();
  const box = page.getByTestId("picker-snap");
  await box.getByTestId("snap-choose").locator("input").setInputFiles(PNG);
  const values = box.getByTestId("snap-values"), row = box.getByTestId("additives-row");
  await expect(row).toContainText("Add. ?");
  await expect(values.getByTestId("additives")).toHaveCount(0);
  const vb = await values.boundingBox(), rb = await row.boundingBox();
  expect(rb.y).toBeGreaterThanOrEqual(vb.y + vb.height - 1);                 // below the values
  expect(Math.abs(rb.width - vb.width)).toBeLessThan(2);                     // full width
  await expect(box.getByTestId("nutri-key")).toHaveText("kcal = calories · prot = protein · s/fat = saturated fat · Add. = additives");
  expect(errors).toEqual([]);
});
