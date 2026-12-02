import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.80.5 (F4, Architect 1 Dec 23:45): My Body's Snap · Upload · Log are the same HEIGHT, and Snap and Upload the same WIDTH.
// Fixed in the shared PicButtons (one tile size), so every set of picture buttons in the app matches too.
const box = (loc) => loc.evaluate((e) => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });

test("My Body (360 px): Snap, Upload and Log the same height; Snap and Upload the same width", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  await tab(page, "My Body");
  const snap = await box(page.getByTestId("body-pic-take")), up = await box(page.getByTestId("body-pic-choose"));
  const log = await box(page.getByRole("button", { name: "📋 Log", exact: true }).first());
  expect(up.w).toBe(snap.w);
  expect(up.h).toBe(snap.h); expect(log.h).toBe(snap.h);
  await page.getByTestId("body-pic-buttons").locator("xpath=..").screenshot({ path: "test-results/v2805-shots/f4-my-body-buttons.png" });
  expect(errors).toEqual([]);
});

test("everywhere: every picture button in a set has the same width and height (My Health, Food Checker, Help Me, Home Snap box)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => { window.BarcodeDetector = function() {}; });   // show Bar Code too
  await openApp(page);
  const same = async (prefix) => {
    const tiles = page.getByTestId(prefix + "-buttons").first().locator("label");
    const sizes = await tiles.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return Math.round(r.width) + "x" + Math.round(r.height); }));
    expect(sizes.length, prefix).toBeGreaterThan(1);
    expect(new Set(sizes).size, prefix + " " + sizes.join(" ")).toBe(1);
  };
  await tab(page, "My Health"); await same("health-pic");
  await tab(page, "My Shop"); await same("food");
  await tab(page, "My Eating"); await page.getByRole("button", { name: /^dinner$/i }).last().click(); await same("help");
  await tab(page, "Home"); await page.getByTestId("home-snap-tile").click(); await same("wit");
});
