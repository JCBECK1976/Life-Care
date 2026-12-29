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

// Z9.3-1 (replaces Z9.2-4; JC 28 Dec 21:58, Journal format): L1 white → L2 theme → label + WHITE field straight in it.
// The first ancestor with a background of its own, for a field: must be the L2 theme box (no L3 card, no grey Form box).
const holder = (loc) => loc.evaluate((e) => { let n = e.parentElement; while (n && getComputedStyle(n).backgroundColor === "rgba(0, 0, 0, 0)") n = n.parentElement; return n ? (n.getAttribute("data-layer") || n.getAttribute("data-testid") || n.tagName) : null; });
test("Z9.3-1: My Comments in Journal format on every page", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page); await slate(page);
  for (const [t, id] of [["My Body", "body"], ["My Exercise", "exercise"], ["My Health", "health"], ["Home", "home"]]) {
    await tab(page, t);
    const c = page.getByTestId("my-comments-" + id);
    if (!(await c.count())) continue;
    await c.scrollIntoViewIfNeeded();
    expect(await bg(c.locator("textarea")), t).toBe(WHITE);
    expect(await holder(c.locator("textarea")), t + ": field straight in the theme box").toBe("L2");
    expect(await c.evaluate((e) => e.closest("[data-fb-card]").getAttribute("data-layer")), t).toBe("L2");
  }
  await tab(page, "My Eating");
  const ed = page.locator("#eat-day-comments-box");
  if (await ed.count()) { expect(await bg(ed)).toBe(WHITE); expect(await holder(ed), "My Eating day comments").toBe("L2"); }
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

// Z9.3-6 (replaces Z9.2-8): every My Health tab in Journal format — white fields straight in ONE L2 theme box
// (HRT and GP prep get one too). Open edit panels (med form, log edit) stay grey Form boxes: not checked here.
test("Z9.3-6: My Health fields sit straight in the theme box on every tab", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ usePilotFeatures: true })));   // the pilot tabs (on for build)
  await openApp(page); await slate(page);
  await tab(page, "My Health");
  const tabs = page.locator('[data-testid^="health-tab-"]');
  await expect(tabs.first()).toBeVisible();
  const n = await tabs.count();
  expect(n).toBe(7);
  let fields = 0;
  for (let i = 0; i < n; i++) {
    await tabs.nth(i).click();
    const f = page.locator("textarea:visible, input:visible:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file])").filter({ hasNot: page.locator("xpath=ancestor::*[@data-fb-card]") });
    for (let k = 0; k < await f.count(); k++) {
      const el = f.nth(k);
      if (await el.evaluate((e) => !!e.closest("[data-fb-card],[data-layer=form]"))) continue;   // comments card checked above; open edit panels stay forms
      fields++;
      expect(await holder(el), "tab " + i + " field " + k).toBe("L2");
    }
  }
  expect(fields).toBeGreaterThan(5);
  for (const k of ["hrt-box", "gp-box"]) { await page.getByTestId("health-tab-" + (k === "hrt-box" ? "hrt" : "gp")).click(); await expect(page.getByTestId(k)).toHaveAttribute("data-layer", "L2"); }
});

// Z9.3-2/3 (replaces Z9.2-9): Update Eating Lists — L1 white section → ONE L2 box with the modes' white fields straight in
// it; the item lists sit in ONE white container inside the same box, rows split by the body-weight Progress divider.
test("Z9.3-2/3: Update Eating Lists in Journal format, item lists inside", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page); await slate(page);
  await tab(page, "My Eating");
  await page.getByRole("button", { name: /Update Eating Lists/ }).first().click();
  await expect(page.getByTestId("eating-lists-section")).toHaveAttribute("data-layer", "L1");
  const ul = page.getByTestId("update-lists");
  await expect(ul).toHaveAttribute("data-layer", "L2");
  expect(await holder(ul.locator("#single-search"))).toBe("L2");
  const lists = ul.getByTestId("eat-lists-box");
  await expect(lists).toHaveCount(1);
  expect(await bg(lists)).toBe(WHITE);
  for (const h of ["Breakfasts", "Lunches", "Dinners", "Snacks", "Desserts", "Drinks"]) await expect(lists.getByText(new RegExp("^" + h + " \\(")), h).toBeVisible();
  await expect(lists.getByRole("button", { name: /Photo or bulk paste/ })).toBeVisible();
  expect(await lists.getByTestId("list-row").first().evaluate((e) => getComputedStyle(e).borderBottom)).toBe("1px solid rgb(241, 245, 249)");
  await ul.getByRole("tab", { name: "Build a meal" }).click();
  for (const id of ["#meal-name", "#meal-search"]) expect(await holder(ul.locator(id)), id).toBe("L2");
  expect(await ul.locator("[data-layer=form], [data-layer=L3]:not([data-testid=eat-lists-box])").count(), "no cards or Form boxes in the mode area").toBe(0);
  await ul.getByRole("tab", { name: "My own" }).click();
  expect(await ul.locator("[data-layer=form]").count()).toBe(0);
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
