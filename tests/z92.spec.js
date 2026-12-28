import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { put } from "./fbnext-helpers.js";
// Z9.2 (JC 28 Dec 17:46–18:00): checks on the real app.

const DB = (k) => "http://127.0.0.1:9000/data/" + k + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
async function slate(page) { await fetch(DB("user_colour_jc"), { method: "DELETE", headers: H }); await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 }); }
const bg = (loc) => loc.evaluate((e) => getComputedStyle(e).backgroundColor);
const WHITE = "rgb(255, 255, 255)", FORM = "rgb(241, 245, 249)";

// Z9.2-2a: no big "Log <measurement>" toggle; the row Log opens the form, Cancel closes it, Log reopens it.
test("Z9.2-2a: measurement log form — row Log opens, Cancel closes, Log reopens", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page);
  await tab(page, "My Body");
  await page.getByRole("button", { name: "Measurements", exact: true }).click();
  const row = page.getByTestId("meas-row").first();
  const log = row.getByRole("button", { name: "📋 Log", exact: true });
  await log.click();
  const form = page.getByTestId("meas-log-form");
  await expect(form).toBeVisible();
  await expect(page.locator("button", { hasText: /^📋 Log \S/ })).toHaveCount(0);   // the old big toggle ("📋 Log Waist" etc.)
  await form.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(form).toHaveCount(0);
  await expect(row.getByTestId("meas-panel")).toHaveCount(0);   // the panel the Log button opened closes too
  await log.click();
  await expect(page.getByTestId("meas-log-form")).toBeVisible();
});

// Z9.2-2b: no big "Log <exercise>" toggle, no "Next session" line above the form; Cancel closes, Log reopens.
test("Z9.2-2b: exercise log form — row Log opens, Cancel closes, Log reopens", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page);
  await tab(page, "My Exercise");
  await page.getByRole("button", { name: "Sun", exact: true }).click();
  const log = page.getByTestId("ex-row").first().getByRole("button", { name: "📋 Log", exact: true });
  await log.click();
  const form = page.getByTestId("log-form");
  await expect(form).toBeVisible();
  await expect(page.locator("button", { hasText: /^📋 Log \S/ })).toHaveCount(0);
  await expect(page.getByTestId("ex-row").first().getByTestId("progress-next")).toHaveCount(0);
  await page.getByTestId("log-actions").getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(form).toHaveCount(0);
  await log.click();
  await expect(page.getByTestId("log-form")).toBeVisible();
});

// Z9.2-3: Rename measurement is a grey Form box.
test("Z9.2-3: Rename measurement is a form box", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page); await slate(page);
  await tab(page, "My Body");
  await page.getByRole("button", { name: "Measurements", exact: true }).click();
  await page.getByTestId("meas-row").first().locator('[data-variant="progress"]').first().click();   // Measurement Settings sit in the Progress panel
  await page.getByTestId("meas-row").first().locator('[data-variant="edit"]').first().click();
  const f = page.getByTestId("meas-rename-form");
  await expect(f).toHaveAttribute("data-layer", "form");
  expect(await bg(f)).toBe(FORM);
});

// Z9.2-4: My Comments — L2 theme card → L3 white → grey form box → white field.
test("Z9.2-4: My Comments box structure", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page); await slate(page);
  await tab(page, "My Health");
  const c = page.getByTestId("my-comments-health");
  await expect(c).toHaveAttribute("data-layer", "L3");
  expect(await bg(c)).toBe(WHITE);
  const f = c.locator("[data-layer=form]");
  expect(await bg(f)).toBe(FORM);
  expect(await bg(f.locator("textarea"))).toBe(WHITE);
  expect(await c.evaluate((e) => e.closest("[data-fb-card]").getAttribute("data-layer"))).toBe("L2");
});

// Z9.2-5 / 6: Week Summary — "Week to date" value on its own line; day rows are L3 white cards.
test("Z9.2-5/6: Week Summary pill and day rows", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page); await slate(page);
  await tab(page, "My Eating");
  await page.getByRole("button", { name: "Week", exact: true }).first().click();
  const ws = page.getByTestId("week-summary").first();
  await expect(ws).toBeVisible();
  const wtd = ws.getByText(/^Week to date:/).first();
  expect(await wtd.evaluate((e) => getComputedStyle(e.querySelector("span")).display)).toBe("block");
  await page.getByTestId("sum-toggle").first().click();
  const r = page.getByTestId("sum-row").first();
  await expect(r).toHaveAttribute("data-layer", "L3");
  expect(await bg(r)).toBe(WHITE);
});

// Z9.2-8: My Health General — each item an L3 card with its field in a grey form box.
test("Z9.2-8: My Health fields sit in form boxes inside white cards", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ usePilotFeatures: true })));   // the pilot tabs (on for build)
  await openApp(page); await slate(page);
  await tab(page, "My Health");
  const tas = page.locator('[data-testid^="health-tab-"]').first();
  await expect(tas).toBeVisible();
  const n = await page.locator("main textarea:visible, [role=main] textarea:visible, textarea:visible").count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    const t = page.locator("textarea:visible").nth(i);
    const chain = await t.evaluate((e) => { const f = e.closest("[data-layer=form]"); const c = f && f.parentElement.closest("[data-layer]"); return [f ? getComputedStyle(f).backgroundColor : null, c ? c.getAttribute("data-layer") : null]; });
    expect(chain, "textarea " + i).toEqual([FORM, "L3"]);
  }
  for (const k of ["symptoms", "hrt", "gp"]) {
    await page.getByTestId("health-tab-" + k).click();
    await expect(page.getByTestId(k === "gp" ? "gp" : k)).toBeVisible();
    const f = page.getByTestId(k === "gp" ? "gp" : k).locator("[data-layer=form]").first();
    if (k === "hrt") await page.getByTestId("hrt-add").click();
    await expect(page.getByTestId(k === "gp" ? "gp" : k).locator("[data-layer=form]").first()).toBeVisible();
    expect(await bg(f), k).toBe(FORM);
  }
});

// Z9.2-9: Update Eating Lists — the root is the L2 theme, fields in form boxes inside L3 cards.
test("Z9.2-9: Update Eating Lists follows the edit rule", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page); await slate(page);
  await tab(page, "My Eating");
  await page.getByRole("button", { name: /Update Eating Lists/ }).first().click();
  const ul = page.getByTestId("update-lists");
  await expect(ul).toHaveAttribute("data-layer", "L2");
  const s = ul.locator("#single-search");
  expect(await s.evaluate((e) => [e.closest("[data-layer=form]") && getComputedStyle(e.closest("[data-layer=form]")).backgroundColor, e.closest("[data-layer=form]").parentElement.closest("[data-layer]").getAttribute("data-layer")])).toEqual([FORM, "L3"]);
  await ul.getByRole("tab", { name: "Build a meal" }).click();
  expect(await ul.locator("#meal-name").evaluate((e) => !!e.closest("[data-layer=form]"))).toBe(true);
  expect(await ul.locator("#meal-search").evaluate((e) => !!e.closest("[data-layer=form]"))).toBe(true);
});

// Z9.2-10: My Profile entry tabs are L3 white cards with fields straight in them (no form box).
test("Z9.2-10: My Profile entry tabs are white cards, no form box", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page); await slate(page);
  await page.getByRole("button", { name: /My Profile/ }).first().click();
  const box = page.locator("[data-layer=L2]").filter({ has: page.locator("[data-keep=tabs]", { hasText: "Food & Drink" }) }).last();   // the profile set-up box
  const tabs = box.locator('[data-keep="tabs"]');
  await expect(tabs).toHaveCount(8);
  for (let i = 1; i < 8; i++) {
    await tabs.nth(i).click();
    const card = page.locator('[data-testid^="pf-card-"]');
    await expect(card).toHaveCount(1);
    expect(await bg(card), "tab " + i).toBe(WHITE);
    await expect(card.locator("[data-layer=form]")).toHaveCount(0);
  }
});

// Z9.2-7: the Weekly Defaults header matches the day tab bar (accentMid, white text).
test("Z9.2-7: Weekly Defaults header colour", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page); await slate(page);
  await put("shop_defaults", ["Milk", "Bread", "Eggs"]);   // synthetic
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Shop");
  const h = page.getByTestId("shop-defaults-head");
  const c = await h.evaluate((e) => { const s = getComputedStyle(e); return [s.color, s.backgroundColor !== "rgba(0, 0, 0, 0)"]; });
  expect(c).toEqual(["rgb(255, 255, 255)", true]);
});
