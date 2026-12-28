import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { put } from "./fbnext-helpers.js";

// v2.139.0 — N4 (Architect 17 Dec 08:20): My Shop → "Weekly Defaults" looked like a square blue header on a rounded white
// body. Cause: the box was already one rounded container (radius 10, overflow hidden), but its header was the SAME blue as the
// "My Shopping List" panel behind it and its border was near-white, so the rounded top corners could not be seen. Now the whole
// box has a visible border and a header that differs from the panel, so it reads as one rounded card like the others.
// Synthetic data only.
const ready = (page) => expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });

test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 800 }); });

test("N4: Weekly Defaults is one rounded box whose header and border stand out from the panel behind it", async ({ page }) => {
  const { errors } = await openApp(page);
  await put("shop_defaults", ["Milk", "Bread", "Eggs"]);
  await page.reload(); await ready(page);
  await tab(page, "My Shop");
  const head = page.getByText("Weekly Defaults", { exact: true });
  const box = head.locator("xpath=..");
  await box.scrollIntoViewIfNeeded();
  const s = await box.evaluate((n) => { const c = getComputedStyle(n), p = getComputedStyle(n.parentElement), h = getComputedStyle(n.firstElementChild);
    return { radius: c.borderTopLeftRadius + " " + c.borderTopRightRadius + " " + c.borderBottomLeftRadius + " " + c.borderBottomRightRadius,
      overflow: c.overflow, border: c.borderTopColor, headBg: h.backgroundColor, panelBg: p.backgroundColor, headRadius: h.borderTopLeftRadius }; });
  expect(s.radius).toBe("8px 8px 8px 8px");                                                        // Z9.2-7: radius 8, like the day tab bar
  expect(s.overflow).toBe("hidden");                                                               // the header follows the rounded top
  expect(s.headBg).not.toBe(s.panelBg);                                                            // the header is visible against the panel
  // Z9.2-7 (JC 28 Dec, replaces Q11): the header looks like the day tab bar — accentMid background, white text.
  // accentMid is read from the My Profile tab bar on Home, which uses it directly.
  expect(await head.evaluate((h) => getComputedStyle(h).color)).toBe("rgb(255, 255, 255)");
  const headBg = s.headBg;
  await tab(page, "Home");
  await page.getByRole("button", { name: /My Profile/ }).first().click();
  const bar = page.locator("[data-keep=tabs]", { hasText: "Food & Drink" }).first().locator("xpath=..");
  expect(headBg).toBe(await bar.evaluate((n) => getComputedStyle(n).backgroundColor));
  await tab(page, "My Shop"); await box.scrollIntoViewIfNeeded();
  expect(s.border).not.toBe(s.panelBg);
  expect(s.border).not.toBe("rgb(226, 232, 240)");                                                 // the near-white border made the top corners vanish
  await box.screenshot({ path: "test-results/v21390-shots/weekly-defaults-360.png" });
  expect(errors).toEqual([]);
});
