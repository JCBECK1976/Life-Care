import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.92.0 (I2, Architect 2 Dec 22:45): the eating picker's action bar order — Snap · Favourites · Edit Item · Remove ·
// Add to List (renamed from "Add New", at the far right). Same icons and sizes.
test("action bar: Snap, Favourites, Edit Item, Remove, Add to List — Add to List at the far right, same size as the others", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page);
  await tab(page, "My Eating");
  await page.getByTestId("picker-trigger").first().click();
  const bar = page.getByTestId("picker-actions");
  const btns = bar.getByRole("button");
  expect(await btns.evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")))).toEqual(["Snap", "Favourites", "Edit Item", "Remove", "Add to List"]);
  await expect(bar.getByTestId("act-add")).toContainText("Add to List");
  const boxes = await btns.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.left, w: Math.round(r.width), h: Math.round(r.height) }; }));
  expect(boxes[4].x).toBe(Math.max(...boxes.map((b) => b.x)));                                  // the far right
  expect(new Set(boxes.map((b) => b.h)).size).toBe(1);                                         // same height
  await bar.screenshot({ path: "test-results/v2920-shots/i2-action-bar.png" });
});
