import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
// Z9.1 (JC 27 Dec 23:46): checks on the real app, not the screenshot harness.

const DB = (k) => "http://127.0.0.1:9000/data/" + k + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
async function slate(page) { await fetch(DB("user_colour_jc"), { method: "DELETE", headers: H }); await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 }); }   // Slate = the default theme
const logBtn = (r) => r.locator("button", { hasText: "📋 Log" }).first();
const progBtn = (r) => r.getByRole("button", { name: /progress$/ }).first();
const look = (loc) => loc.evaluate((b) => { const c = getComputedStyle(b); return { bg: c.backgroundColor, border: c.borderTopColor + " " + c.borderTopWidth, color: c.color, shadow: c.boxShadow }; });

// Z9.1-5: a closed Log button is identical to the Progress button beside it (fill, border, text colour, shadow).
test("Z9.1-5: closed Log = Progress on Measurements and every exercise", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page);
  await tab(page, "My Body");
  await page.getByRole("button", { name: "Measurements", exact: true }).click();
  const rows = page.getByTestId("meas-row");
  expect(await rows.count()).toBeGreaterThan(0);
  for (let i = 0; i < await rows.count(); i++) {
    const r = rows.nth(i);
    expect(await look(logBtn(r)), "measurement row " + i).toEqual(await look(progBtn(r)));
  }
  await tab(page, "My Exercise");
  await page.getByRole("button", { name: "Sun", exact: true }).click();
  const ex = page.getByTestId("ex-row");
  expect(await ex.count()).toBeGreaterThan(0);
  for (let i = 0; i < await ex.count(); i++) {
    const r = ex.nth(i);
    expect(await look(logBtn(r)), "exercise row " + i).toEqual(await look(progBtn(r)));
  }
});

// Z9-12 / Z9.1-3 / Z9.1-6: measurement and exercise rows are white L3 cards with the card shadow, in Slate (the default).
test("Z9.1-3/6: measurement and exercise rows are white cards with the card shadow (Slate)", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page); await slate(page);
  const card = (loc) => loc.evaluate((e) => { const c = getComputedStyle(e); return { bg: c.backgroundColor, shadow: c.boxShadow !== "none", radius: c.borderTopLeftRadius }; });
  await tab(page, "My Body");
  await page.getByRole("button", { name: "Measurements", exact: true }).click();
  await expect(page.getByTestId("meas-row").first()).toBeVisible();
  expect(await card(page.getByTestId("meas-row").first())).toEqual({ bg: "rgb(255, 255, 255)", shadow: true, radius: "8px" });
  await tab(page, "My Exercise");
  await page.getByRole("button", { name: "Sun", exact: true }).click();
  expect(await card(page.getByTestId("ex-row").first())).toEqual({ bg: "rgb(255, 255, 255)", shadow: true, radius: "8px" });
  // Z9.1-2: Slate's L2 theme container is #e2e8f0 with a #cbd5e1 border, unlike the form grey #f1f5f9
  const l2 = await page.getByTestId("ex-row").first().evaluate((e) => { const c = getComputedStyle(e.parentElement.closest("[data-layer=L2]")); return [c.backgroundColor, c.borderTopColor]; });
  expect(l2).toEqual(["rgb(226, 232, 240)", "rgb(203, 213, 225)"]);
});

// Z9.1-4: the exercise log form — read-only boxes on top, the entry part (Week … Save/Cancel) in its own form card,
// Session Quality an L2 box inside it.
test("Z9.1-4: the exercise log entry part is its own form card", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page);
  await tab(page, "My Exercise");
  await page.getByRole("button", { name: "Sun", exact: true }).click();
  await page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
  const entry = page.getByTestId("log-entry-card");
  await expect(entry).toHaveAttribute("data-layer", "form");
  await expect(entry.locator("#log-week")).toBeVisible();
  await expect(entry.getByTestId("log-actions")).toBeVisible();
  await expect(entry.getByTestId("session-quality")).toHaveAttribute("data-layer", "L2");
  await expect(page.getByTestId("log-form").getByTestId("log-target-box")).toBeVisible();
  await expect(entry.getByTestId("log-target-box")).toHaveCount(0);
});

// Z9-5 (Architect 23:50): "= 450 kcal" never wraps in the meal form — Slate and Classic, 360 and 412 px.
for (const theme of ["slate", "classic"]) for (const w of [360, 412]) {
  test("Z9-5: the kcal total stays on one line — " + theme + " " + w, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 915 });
    await openApp(page);
    if (theme === "slate") await slate(page);
    else { await fetch(DB("user_colour_jc"), { method: "PUT", headers: H, body: JSON.stringify("blue") }); await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 }); }
    await tab(page, "My Eating");
    await page.getByTestId("picker-trigger").filter({ hasText: /Add dinner/ }).first().click();
    await page.getByTestId("picker-results").locator("[role=option]").first().click();
    const t = page.getByTestId("snap-qty-total").first();
    await expect(t).toBeVisible();
    const lines = await t.evaluate((e) => { const r = e.getClientRects(); const lh = parseFloat(getComputedStyle(e).lineHeight) || parseFloat(getComputedStyle(e).fontSize) * 1.3; return Math.round(e.getBoundingClientRect().height / lh); });
    expect(lines, "= … kcal on one line").toBe(1);
  });
}
