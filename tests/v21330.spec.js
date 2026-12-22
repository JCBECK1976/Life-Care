import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { get, put, E, D, weekNow } from "./fbnext-helpers.js";
import { skipEntry } from "../src/lib/exerciseWhy.js";
const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);   // fixtures relative to today (fixed dates went stale as weeks passed)

// v2.133.0 (Architect 14 Dec 13:05, L2; JC's design): week ‹ › navigation in My Exercise, the same control as My Eating's
// Week header. Past weeks: what was logged that week (or Skipped / Not logged), the Companion's feedback for that week and
// Edit (opens the Log form for that week). Current week: as today (L1). Future weeks (at least 4 ahead): "Planned: …" from
// the accepted target, else carried forward from the last session; no Log button. Synthetic data only.
const SHOTS = "test-results/v21330-shots/";
const CALF = (wk, extra = {}) => {
  const past = E(wk - 1, 70, 12); past.companion = { verdict: "Good control", recommendation: "Add 2.5 kg next time", at: "Sun 7 Dec", decision: "accepted" };
  return { name: "Standing Calf Raise", exType: "weights", status: "consolidating", current: "77kg", reps: "12x3", sets: 3,
    next: { m1: "77", m2: "13", source: "Companion", setAt: daysAgo(0), forWk: wk + 1 }, prog: [skipEntry({ sets: 3 }, wk - 3, "away"), { ...E(wk - 2, 68, 12), fullRange: "good", goodForm: "good" }, past, E(wk, 77, 12)], ...extra };
};
const PRESS = (wk) => ({ name: "Leg Press", exType: "weights", status: "building", current: "100kg", reps: "10x3", sets: 3, prog: [E(wk - 1, 100, 10)] });
const reopen = async (page) => { await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 }); await tab(page, "My Exercise"); };
async function seed(page, list) { const d = await get("dashboard:data"); d.jc.exercises[D] = list; await put("dashboard:data", d); await reopen(page); }
const heading = (page) => page.getByTestId("ex-week-heading");
const card = (page, name) => page.locator(`[id^="ex-${D}-"]`).filter({ has: page.getByTestId("ex-headline") }).filter({ hasText: name });

test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 800 }); });

test("‹ › moves between weeks like My Eating; the current week is as today (Logged + Next session, Log button)", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  await seed(page, [CALF(wk), PRESS(wk)]);
  await expect(heading(page)).toHaveText("Week " + wk);
  await expect(page.getByRole("button", { name: "Previous week" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next week" })).toBeVisible();
  await expect(card(page, "Standing Calf Raise").getByTestId("ex-headline")).toHaveText("Logged (week " + wk + "): 77kg × 12 × 3");
  await expect(card(page, "Standing Calf Raise").getByRole("button", { name: "📋 Log", exact: true })).toBeVisible();
  await page.getByTestId("ex-week-heading").scrollIntoViewIfNeeded(); await page.screenshot({ path: SHOTS + "l2-current-week-360.png", clip: { x: 0, y: 0, width: 360, height: 560 } });
  await page.getByRole("button", { name: "Previous week" }).click();
  await expect(heading(page)).toHaveText("Week " + (wk - 1));
  await page.getByRole("button", { name: "Next week" }).click();
  await expect(heading(page)).toHaveText("Week " + wk);
  expect(errors).toEqual([]);
});

test("a past week shows what was logged (or Skipped / Not logged), that week's Companion feedback, and Edit opens the Log form for that week", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  await seed(page, [CALF(wk), PRESS(wk)]);
  await page.getByRole("button", { name: "Previous week" }).click();
  await expect(heading(page)).toHaveText("Week " + (wk - 1));
  const calf = card(page, "Standing Calf Raise");
  await expect(calf.getByTestId("ex-headline")).toHaveText("Logged (week " + (wk - 1) + "): 70kg × 12 × 3");
  await expect(calf.getByTestId("ex-week-fb")).toContainText("Good control");
  await expect(calf.getByTestId("ex-week-fb")).toContainText("Add 2.5 kg next time");
  await expect(calf.getByRole("button", { name: "📋 Log", exact: true })).toHaveCount(0);
  await expect(card(page, "Leg Press").getByTestId("ex-headline")).toHaveText("Logged (week " + (wk - 1) + "): 100kg × 10 × 3");
  await page.screenshot({ path: SHOTS + "l2-past-week-360.png", clip: { x: 0, y: 0, width: 360, height: 560 } });
  // Edit → the Log form for that week, pre-filled with that week's sets
  await calf.getByRole("button", { name: "Edit week " + (wk - 1) }).click();
  await expect(page.getByTestId("log-editing")).toHaveText("✏️ Editing the log for week " + (wk - 1));
  await expect(page.getByTestId("log-set-line")).toHaveText("Logged (week " + (wk - 1) + "): 70kg × 12 × 3");
  await expect(page.locator("#log-week")).toHaveValue(String(wk - 1));
  await expect(page.getByRole("button", { name: /Edit Previous Entry|Cancel Edit/ })).toHaveCount(0);
  await page.getByTestId("log-target-box").screenshot({ path: SHOTS + "l2-past-edit-box-360.png" });
  // older weeks: Skipped and Not logged
  await page.getByRole("button", { name: "Previous week" }).click();
  await page.getByRole("button", { name: "Previous week" }).click();
  await expect(heading(page)).toHaveText("Week " + (wk - 3));
  await expect(card(page, "Standing Calf Raise").getByTestId("ex-headline")).toHaveText("Skipped (week " + (wk - 3) + ")");
  await expect(card(page, "Leg Press").getByTestId("ex-headline")).toHaveText("Not logged (week " + (wk - 3) + ")");
  expect(errors).toEqual([]);
});

test("editing a past week updates only that week's entry", async ({ page }) => {
  await openApp(page); const wk = await weekNow(page);
  await seed(page, [CALF(wk)]);
  await page.getByRole("button", { name: "Previous week" }).click();
  await page.getByRole("button", { name: "Previous week" }).click();
  await card(page, "Standing Calf Raise").getByRole("button", { name: "Edit week " + (wk - 2) }).click();
  await expect(page.locator("#log-week")).toHaveValue(String(wk - 2));
  for (const inp of await page.locator('[data-testid="log-sets"] input[type="number"]').all()) { if ((await inp.getAttribute("placeholder")) !== "Weight") await inp.fill("14"); }
  await page.getByTestId("log-actions").getByRole("button", { name: "Update" }).click();
  await expect(page.getByTestId("log-actions")).toHaveCount(0, { timeout: 10000 });
  const d = await get("dashboard:data"); const prog = d.jc.exercises[D][0].prog;
  expect(prog.length).toBe(4);
  const e2 = prog.find((e) => parseInt(e.wk, 10) === wk - 2), e1 = prog.find((e) => parseInt(e.wk, 10) === wk - 1), e0 = prog.find((e) => parseInt(e.wk, 10) === wk);
  expect(String(e2.r)).toMatch(/14/);
  expect(String(e1.r)).toMatch(/^12/); expect(String(e0.r)).toMatch(/^12/);
  await expect(heading(page)).toHaveText("Week " + (wk - 2));
  await expect(card(page, "Standing Calf Raise").getByTestId("ex-headline")).toHaveText("Logged (week " + (wk - 2) + "): 68kg × 14 × 3");
});

test("future weeks (4 ahead): 'Planned: …' only on the week the accepted target is for, else 'No target set' (v2.135.0: nothing carried forward); no Log button", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  await seed(page, [CALF(wk), PRESS(wk)]);
  await page.getByRole("button", { name: "Next week" }).click();
  await expect(heading(page)).toHaveText("Week " + (wk + 1));
  await expect(card(page, "Standing Calf Raise").getByTestId("ex-headline")).toHaveText("Planned: 77kg × 13 × 3");
  await expect(card(page, "Leg Press").getByTestId("ex-headline")).toHaveText("No target set");   // v2.135.0 (JC's rule 3): no accepted target → nothing carried forward
  await expect(page.getByRole("button", { name: "📋 Log", exact: true })).toHaveCount(0);
  await expect(page.getByTestId("ex-last")).toHaveCount(0);
  await page.screenshot({ path: SHOTS + "l2-future-week-360.png", clip: { x: 0, y: 0, width: 360, height: 560 } });
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Next week" }).click();
  await expect(heading(page)).toHaveText("Week " + (wk + 4));
  await expect(card(page, "Standing Calf Raise").getByTestId("ex-headline")).toHaveText("No target set");   // v2.135.0: the accepted target is for week wk+1 only
  expect(errors).toEqual([]);
});
