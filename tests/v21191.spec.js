import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { openApp, tab } from "./helpers.js";

// v2.119.1 (G5, Architect 10 Dec 21:58; replaces F3's approach for Build a meal): after each add the whole add form is
// usable without scrolling by hand: the search box in view at the top (below anything fixed or sticky at the top of the
// screen), the item just added visible beneath it, and the cursor back in the search box for the next item.
const SHOTS = "test-results/v21191-shots";
const FOODS = ["fusilli", "rice", "chicken", "broccoli", "cheddar", "onion"];
// the bottom edge of anything fixed / sticky covering the top of the screen (0 if nothing)
const coverTop = (page) => page.evaluate(() => { let b = 0; for (const el of document.querySelectorAll("body *")) { const cs = getComputedStyle(el); if (cs.position !== "fixed" && cs.position !== "sticky") continue; const r = el.getBoundingClientRect(); if (r.top <= 1 && r.bottom > 0 && r.height < innerHeight / 2 && r.width > innerWidth / 2) b = Math.max(b, r.bottom); } return b; });
const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; });

test("G5: 6 adds in a row on a phone (412×915): after every add the search box is fully in view at the top, the new item visible beneath it, the cursor in the search box", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  const { errors } = await openApp(page);
  await tab(page, "My Eating"); await page.getByRole("button", { name: "Update Eating Lists" }).click();
  const ul = page.getByTestId("update-lists"); await ul.getByRole("tab", { name: "Build a meal" }).click();
  const mb = ul.getByTestId("meal-builder");
  const search = mb.getByLabel("Search available items");
  const seen = [];
  for (let i = 0; i < FOODS.length; i++) {
    await search.fill(FOODS[i]);
    await mb.getByTestId("avail-generic").first().click();
    await expect(mb.getByTestId("meal-comp")).toHaveCount(i + 1);
    await page.waitForTimeout(900);                                    // the smooth scroll settles
    const top = await coverTop(page), s = await box(search), c = await box(mb.locator('[data-testid="meal-comp"][data-idx="' + i + '"]'));
    seen.push({ add: i + 1, cover: Math.round(top), searchTop: Math.round(s.top), searchBottom: Math.round(s.bottom), itemTop: Math.round(c.top), itemBottom: Math.round(c.bottom) });
    expect(s.top, "add " + (i + 1) + ": search box below the top bar " + JSON.stringify(seen[i])).toBeGreaterThanOrEqual(top - 1);
    expect(s.top, "add " + (i + 1) + ": search box near the top " + JSON.stringify(seen[i])).toBeLessThan(top + 120);
    expect(s.bottom).toBeLessThanOrEqual(915);
    expect(c.top, "add " + (i + 1) + ": new item beneath the search box " + JSON.stringify(seen[i])).toBeGreaterThan(s.bottom);
    expect(c.bottom, "add " + (i + 1) + ": new item fully visible " + JSON.stringify(seen[i])).toBeLessThanOrEqual(915);
    await expect(search).toBeFocused();
  }
  fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: SHOTS + "/after-6-adds-412.png" });
  console.log("G5 positions", JSON.stringify(seen));
  expect(errors).toEqual([]);
});
