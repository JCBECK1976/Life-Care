import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.65.0 (Architect 30 Nov 19:05): Home Snap opens the "What is this?" overlay FIRST with only Take photo / Choose from
// photos (the same buttons as My Eating's Snap); once an image is taken or picked, the Snap options show. Cancel closes it.
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };

for (const route of ["take", "choose"]) test(`Home Snap → overlay first → ${route} → the Snap options`, async ({ page }) => {
  const { errors } = await openApp(page);
  await page.getByTestId("home-snap-tile").click();
  const o = page.getByTestId("share-picker");
  await expect(o.getByTestId("wit-pick")).toBeVisible();
  await expect(o.getByTestId("wit-take")).toContainText("Snap");   // v2.80.0 (E5): the app-wide buttons
  await expect(o.getByTestId("wit-choose")).toContainText("Upload");
  await expect(o.getByTestId("share-eat")).toHaveCount(0);                        // no options before an image
  await o.getByTestId("wit-" + route).locator("input").setInputFiles(PNG);
  await expect(o.getByTestId("wit-pick")).toHaveCount(0);
  await expect(o.getByTestId("share-eat")).toBeVisible();
  await expect(o.getByRole("button", { name: /Food Checker/ })).toBeVisible();
  await expect(o.getByRole("button", { name: /Body measurements/ })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("Home Snap: Cancel at the first step closes the overlay; the buttons match My Eating's", async ({ page }) => {
  await openApp(page);
  await page.getByTestId("home-snap-tile").click();
  const css = (l) => l.evaluate((e) => { const s = getComputedStyle(e); return [s.backgroundImage, s.backgroundColor, s.color, s.fontSize, s.fontWeight, s.borderRadius].join("|"); });
  const take = await css(page.getByTestId("wit-take")), choose = await css(page.getByTestId("wit-choose"));
  await page.getByTestId("wit-cancel").click();
  await expect(page.getByTestId("share-picker")).toHaveCount(0);
  await tab(page, "My Eating"); await page.getByRole("button", { name: /^Sun( \d+)?$/ }).first().click();
  await page.getByTestId("picker-trigger").first().click(); await page.getByTestId("act-snap").click();
  const box = page.getByTestId("picker-snap");
  expect(await css(box.getByTestId("snap-take"))).toBe(take);
  expect(await css(box.getByTestId("snap-choose"))).toBe(choose);
});
