import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.93.0 (I1, Architect 2 Dec 22:45): in every food picker the confirm card (H1) sits BETWEEN the search box and the list;
// the list stays visible and scrollable below. Tapping another item swaps the card (typed values dropped); "Back to the
// list" collapses the card; Snap / Upload results use the same slot with the list below.
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };
const top = (loc) => loc.evaluate((e) => e.getBoundingClientRect().top);

test("pick → the card between the search box and the list; another item swaps it; Back collapses it", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  await tab(page, "My Eating");
  await page.getByTestId("picker-trigger").filter({ hasText: /Add breakfast/ }).first().click();
  const sheet = page.getByTestId("picker-sheet"), rows = sheet.getByTestId("picker-results").getByTestId("picker-row");
  const first = (await rows.nth(0).innerText()).split(" (")[0], second = (await rows.nth(1).innerText()).split(" (")[0];
  await rows.nth(0).click();
  const card = sheet.getByTestId("pick-confirm-form");
  await expect(card).toBeVisible();
  await expect(sheet.getByLabel("Search items")).toBeVisible();
  await expect(sheet.getByTestId("picker-results")).toBeVisible();
  expect(await top(sheet.getByLabel("Search items"))).toBeLessThan(await top(card));
  expect(await top(card)).toBeLessThan(await top(sheet.getByTestId("picker-results")));
  await expect(card).toContainText(first);
  await card.locator("#pick-qty").fill("3");
  await page.screenshot({ path: "test-results/v2930-shots/i1-card-above-list.png" });
  await rows.nth(1).click();                                                                // another item → the card swaps
  await expect(card).toContainText(second);
  await expect(card.locator("#pick-qty")).toHaveValue("1");                               // the typed 3 was dropped
  await card.getByRole("button", { name: "Back to the list" }).click();
  await expect(sheet.getByTestId("pick-confirm-form")).toHaveCount(0);
  await expect(sheet.getByTestId("picker-results")).toBeVisible();
  expect(errors).toEqual([]);
});

test("Snap / Upload: the result appears in the same slot with the list still below", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page);
  await tab(page, "My Eating");
  await page.getByTestId("picker-trigger").first().click(); await page.getByTestId("act-snap").click();
  const sheet = page.getByTestId("picker-sheet"), box = sheet.getByTestId("picker-snap");
  await box.getByTestId("snap-choose").locator("input[type=file]").setInputFiles(PNG);
  await expect(box.getByTestId("snap-card")).toBeVisible();
  await expect(sheet.getByTestId("picker-results")).toBeVisible();
  expect(await top(box)).toBeLessThan(await top(sheet.getByTestId("picker-results")));
});
