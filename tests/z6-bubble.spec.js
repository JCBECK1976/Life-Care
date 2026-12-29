import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
// Z9-1 (JC 27 Dec 20:42): the chat icon is fixed at the bottom right exactly as in v2.154.7 (prod): it never moves or fades
// while scrolling (the Z6 review 8 lift is removed).
test("Z9-1: the chat icon stays fixed at the bottom right while scrolling", async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page);
  for (const p of ["My Body", "My Exercise", "My Eating", "My Health"]) {
    await tab(page, p); await page.waitForTimeout(300);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 240) {
      await page.evaluate((y) => window.scrollTo(0, y), y); await page.waitForTimeout(150);
      const b = await page.evaluate(() => { const e = document.querySelector("[data-lc-bubble]"), r = e.getBoundingClientRect(), cs = getComputedStyle(e);
        return { right: Math.round(innerWidth - r.right), bottom: Math.round(innerHeight - r.bottom), w: r.width, transform: cs.transform, opacity: cs.opacity, pe: cs.pointerEvents, shadow: cs.boxShadow }; });
      expect(b, p + " at " + y).toEqual({ right: 12, bottom: 12, w: 52, transform: "none", opacity: "1", pe: "auto", shadow: "rgba(30, 58, 95, 0.4) 0px 4px 14px 0px" });
    }
  }
});

// Z6 review 8, first half: while the floating Save shows, the page gets bottom room equal to its height, so the last
// fields of the log form (My Notes) can scroll fully clear of the bar.
test("Z6: the floating Save adds bottom room; the form's last field scrolls clear of it", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page);
  await tab(page, "My Exercise");
  await page.getByRole("button", { name: "Sun", exact: true }).click();
  await page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
  await page.locator("#log-week").scrollIntoViewIfNeeded();
  const bar = page.getByTestId("floating-save"); await expect(bar).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--lc-float-pad").trim())).toBe("72px");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(300);
  // at the very bottom the bar has gone (the real Save row is on screen) or nothing interactive is under it
  if (await bar.isVisible()) {
    const covered = await page.evaluate(() => { const b = document.querySelector("[data-testid=floating-save]").getBoundingClientRect();
      return [...document.querySelectorAll("textarea, input, select")].some((e) => { const r = e.getBoundingClientRect(); return r.width && r.bottom > b.top + 2 && r.top < b.bottom - 2; }); });
    expect(covered).toBe(false);
  }
});
