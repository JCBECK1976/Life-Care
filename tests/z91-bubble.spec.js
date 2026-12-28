import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
// Z9.1-7 (Architect 28 Dec 00:05): the chat icon is fixed at the bottom right exactly as in prod v2.154.7 — on a phone
// viewport (412 px, touch), while scrolling down and up, and while the browser's bottom bar shows and hides (the viewport
// height changes). FRAMEDIR=<dir> also saves one viewport frame per step, for the evidence strip.
test.use({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });

const PROD = { right: 12, bottom: 12, w: 52, h: 52, transform: "none", opacity: "1", shadow: "rgba(30, 58, 95, 0.4) 0px 4px 14px 0px", position: "fixed" };
const read = (page) => page.evaluate(() => {
  const e = document.querySelector("[data-lc-bubble]"), r = e.getBoundingClientRect(), cs = getComputedStyle(e);
  const bad = [];   // an ancestor with any of these makes position: fixed relative to it, not the screen
  for (let a = e.parentElement; a && a !== document.documentElement; a = a.parentElement) {
    const c = getComputedStyle(a);
    if (c.transform !== "none" || c.filter !== "none" || c.perspective !== "none" || (c.contain && c.contain !== "none") || /transform|filter/.test(c.willChange) || (c.backdropFilter && c.backdropFilter !== "none")) bad.push(a.tagName + (a.dataset.testid ? "#" + a.dataset.testid : ""));
  }
  return { right: Math.round(innerWidth - r.right), bottom: Math.round(innerHeight - r.bottom), w: r.width, h: r.height, transform: cs.transform, opacity: cs.opacity, shadow: cs.boxShadow, position: cs.position, bad };
});

for (const [name, open] of [
  ["My Body", async () => {}],
  ["My Exercise", async (page) => { await page.getByRole("button", { name: "Sun", exact: true }).click(); await page.getByRole("button", { name: "📋 Log", exact: true }).first().click(); }],   // log form open (floating Save showing)
  ["My Eating", async () => {}],
]) {
  test("Z9.1-7: the chat icon never moves while scrolling — " + name, async ({ page }) => {
    test.setTimeout(120000);
    await openApp(page);
    await tab(page, name); await open(page); await page.waitForTimeout(300);
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    const ys = []; for (let y = 0; y < H; y += 300) ys.push(y); for (let y = H; y >= 0; y -= 300) ys.push(y);   // down, then back up
    let n = 0;
    for (const y of ys) {
      await page.mouse.wheel(0, y - await page.evaluate(() => scrollY)); await page.waitForTimeout(120);
      const vh = n % 4 === 2 ? 859 : 915;   // every 4th frame the browser's bottom bar is shown (56 px less viewport)
      await page.setViewportSize({ width: 412, height: vh }); await page.waitForTimeout(80);
      const b = await read(page);
      if (process.env.FRAMEDIR) await page.screenshot({ path: process.env.FRAMEDIR + "/" + name.replace(/ /g, "") + "-" + String(n).padStart(2, "0") + "-y" + Math.round(await page.evaluate(() => scrollY)) + "-vh" + vh + ".png" });
      expect.soft(b.bad, name + ": ancestors that break position: fixed").toEqual([]);
      delete b.bad;
      expect.soft(b, name + " at scrollY " + y + ", viewport " + vh).toEqual(PROD);
      n++;
    }
  });
}
