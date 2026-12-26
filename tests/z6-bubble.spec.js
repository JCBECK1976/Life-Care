import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
// Z6 review 8 (Architect 26 Dec 11:30): scroll every busy page in 60 px steps at 412 px; the chat bubble must never sit
// over a button, link or field (it lifts to a clear height, or fades and lets taps through). src/lib/bubbleLift.js.
test("Z6: the chat bubble never covers a control while scrolling", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page);
  const out = [];
  for (const p of ["My Body", "My Exercise", "My Eating", "My Health"]) {
    await tab(page, p); await page.waitForTimeout(400);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    let bad = 0, steps = 0, lifts = 0;
    for (let y = 0; y < h; y += 60) {
      await page.evaluate((y) => window.scrollTo(0, y), y); await page.waitForTimeout(450); steps++;
      let r; for (let t = 0; t < 5; t++) { r = await page.evaluate(() => { const b = document.querySelector("[data-lc-bubble]"); if (!b) return { gone: 1 }; if (b.style.pointerEvents === "none") return { hit: false, lifted: true }; const br = b.getBoundingClientRect();
        const hit = [...document.querySelectorAll("button, a[href], input, select, textarea, label[data-variant]")].filter((e) => !b.contains(e) && !e.closest("[data-testid=floating-save]")).some((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > br.left + 4 && r.left < br.right - 4 && r.bottom > br.top + 4 && r.top < br.bottom - 4; });
        return { hit, lifted: b.getAttribute("data-lifted") === "true" }; });
        if (!r.hit) break; await page.waitForTimeout(300); }   // the lift settles within a moment (under load: a few frames)
      if (r.hit) bad++; if (r.lifted) lifts++;
    }
    out.push(p + ": steps " + steps + ", lifted " + lifts + ", still overlapping " + bad);
  }
  expect(out.filter((l) => !/overlapping 0$/.test(l))).toEqual([]);
  expect(out.some((l) => !/lifted 0,/.test(l)), "the lift was exercised").toBe(true);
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
