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
  expect(s.radius).toBe("10px 10px 10px 10px");                                                    // the same radius as the other cards
  expect(s.overflow).toBe("hidden");                                                               // the header follows the rounded top
  expect(s.headBg).not.toBe(s.panelBg);                                                            // the header is visible against the panel
  // UI_CHANGES_v2 #13 + Q11 (Architect 27 Dec 19:40): the header strip is the Help Me with What to Eat colour (--lc-note-bg)
  expect(s.headBg).toBe(await page.evaluate(() => { const p = document.createElement("div"); p.style.background = "var(--lc-note-bg, #c9d6f8)"; document.body.appendChild(p); const c = getComputedStyle(p).backgroundColor; p.remove(); return c; }));
  expect(s.border).not.toBe(s.panelBg);
  expect(s.border).not.toBe("rgb(226, 232, 240)");                                                 // the near-white border made the top corners vanish
  await box.screenshot({ path: "test-results/v21390-shots/weekly-defaults-360.png" });
  expect(errors).toEqual([]);
});
