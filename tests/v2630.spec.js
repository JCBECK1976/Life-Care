import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.63.0 (Architect 30 Nov, B4): every Snap button offers "Take photo" (camera) or "Choose from photos" (a photo taken
// earlier, analysed now). Home's tile opens the phone's own chooser (camera or photos).
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };

test("eating Snap: Take photo uses the camera; Choose from photos takes a saved photo and checks it", async ({ page }) => {
  const { errors } = await openApp(page);
  await tab(page, "My Eating"); await page.getByRole("button", { name: /^Sun( \d+)?$/ }).first().click();
  await page.getByTestId("picker-trigger").first().click(); await page.getByTestId("act-snap").click();
  const box = page.getByTestId("picker-snap");
  await expect(box.getByTestId("snap-take").locator("input")).toHaveAttribute("capture", "environment");
  const choose = box.getByTestId("snap-choose");
  await expect(choose).toContainText("Upload");   // v2.80.0 (E5): Snap · Upload · Bar Code
  expect(await choose.locator("input").getAttribute("capture")).toBeNull();                        // the gallery, not the camera
  await choose.locator("input").setInputFiles(PNG);
  await expect(box.getByTestId("snap-values")).toBeVisible();
  expect(errors).toEqual([]);
});

test("Food Checker: a Choose-from-photos button next to the camera; Home's tile lets the phone offer camera or photos", async ({ page }) => {
  await openApp(page);
  await page.getByTestId("home-snap-tile").click();   // v2.65.0: Home Snap's overlay offers both
  expect(await page.getByTestId("wit-take").locator("input").getAttribute("capture")).toBe("environment");
  expect(await page.getByTestId("wit-choose").locator("input").getAttribute("capture")).toBeNull();
  await page.getByTestId("wit-cancel").click();
  await tab(page, "My Shop");
  const c = page.getByTestId("food-choose");
  await expect(c).toHaveAttribute("aria-label", "Upload from your photos");
  expect(await c.locator("input").getAttribute("capture")).toBeNull();
});
