import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { get, put, E, D, weekNow } from "./fbnext-helpers.js";
const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);   // fixtures relative to today (fixed dates went stale as weeks passed)

// v2.134.0 (Architect 14 Dec 13:05, L3; JC's design): plan ahead on future weeks in My Exercise. On a future week: change a
// planned target (the same boxes as Set my next session), add an exercise from the existing list and remove one, each with
// "Just this week" / "This week and after". Stored as a per-week plan (p.weekPlans); when the week arrives the plan becomes
// that week's session. The Companion's session feedback takes the plan into account and says what it is. Logs already stored
// are never changed. Synthetic data only.
const SHOTS = "test-results/v21340-shots/";
const CALF = (wk) => ({ name: "Standing Calf Raise", exType: "weights", status: "consolidating", current: "77kg", reps: "12x3", sets: 3,
  next: { m1: "77", m2: "13", source: "Companion", setAt: daysAgo(0), forWk: wk + 1 }, prog: [E(wk - 1, 70, 12), E(wk, 77, 12)] });
const PRESS = (wk) => ({ name: "Leg Press", exType: "weights", status: "building", current: "100kg", reps: "10x3", sets: 3, prog: [E(wk - 1, 100, 10)] });
const reopen = async (page) => { await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 }); await tab(page, "My Exercise"); };
async function seed(page, list, plans) { const d = await get("dashboard:data"); d.jc.exercises[D] = list; if (plans === undefined) delete d.jc.weekPlans; else d.jc.weekPlans = plans; await put("dashboard:data", d); await reopen(page); }
const heading = (page) => page.getByTestId("ex-week-heading");
const card = (page, name) => page.locator(`[id^="ex-${D}-"]`).filter({ has: page.getByTestId("ex-headline") }).filter({ hasText: name });
const next = async (page, n = 1) => { for (let i = 0; i < n; i++) await page.getByRole("button", { name: "Next week" }).click(); };
const prev = async (page, n = 1) => { for (let i = 0; i < n; i++) await page.getByRole("button", { name: "Previous week" }).click(); };
const plan = (page, name) => card(page, name).getByRole("button", { name: "Plan " + name });

test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 800 }); });

test("change a planned target on a future week: that week shows it (v2.135.0: later weeks don't); this week and the logs are unchanged", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  await seed(page, [CALF(wk), PRESS(wk)]);
  await next(page);
  await plan(page, "Standing Calf Raise").click();
  await expect(page.getByLabel("Weight (kg)")).toHaveValue("77"); await expect(page.getByLabel("Reps")).toHaveValue("13");
  await page.getByLabel("Weight (kg)").fill("80"); await page.getByLabel("Reps").fill("12");
  await page.getByTestId("plan-panel").screenshot({ path: SHOTS + "l3-plan-panel-360.png" });
  await page.getByTestId("plan-save").click();
  await expect(card(page, "Standing Calf Raise").getByTestId("ex-headline")).toHaveText("Planned: 80kg × 12 × 3");
  await next(page);
  await expect(card(page, "Standing Calf Raise").getByTestId("ex-headline")).toHaveText("No target set");   // v2.135.0 (rule 5): a plan is for its week only
  await prev(page, 2);
  await expect(heading(page)).toHaveText("Week " + wk);
  await expect(card(page, "Standing Calf Raise").getByTestId("ex-headline")).toHaveText("Logged (week " + wk + "): 77kg × 12 × 3");
  await expect(card(page, "Standing Calf Raise").getByTestId("ex-last")).toHaveCount(0);   // v2.135.0 (L1b)
  const d = await get("dashboard:data"); const p = d.jc;
  expect(p.weekPlans[wk + 1][D].t["Standing Calf Raise"]).toEqual({ m1: "80", m2: "12" });
  expect(p.exercises[D][0].prog).toEqual(CALF(wk).prog);
  expect(p.exercises[D][0].next.m1).toBe("77");
  expect(errors).toEqual([]);
});

test("remove from the plan: 'Just this week' only that week (Undo); 'This week and after' every later week", async ({ page }) => {
  await openApp(page); const wk = await weekNow(page);
  await seed(page, [CALF(wk), PRESS(wk)]);
  await next(page);
  await plan(page, "Leg Press").click();
  await page.getByTestId("plan-remove").click();
  await page.getByTestId("plan-rm-week").click();
  await expect(card(page, "Leg Press").getByTestId("ex-headline")).toHaveText("Removed from week " + (wk + 1) + "'s plan");
  await next(page);
  await expect(card(page, "Leg Press").getByTestId("ex-headline")).toHaveText("No target set");   // v2.135.0: no accepted target → nothing carried forward
  await plan(page, "Leg Press").click();
  await page.getByTestId("plan-remove").click();
  await page.getByTestId("plan-rm-after").click();
  await expect(card(page, "Leg Press").getByTestId("ex-headline")).toHaveText("Removed from week " + (wk + 2) + "'s plan");
  await next(page, 2);
  await expect(card(page, "Leg Press").getByTestId("ex-headline")).toHaveText("Removed from week " + (wk + 2) + "'s plan");
  await page.screenshot({ path: SHOTS + "l3-future-removed-360.png", clip: { x: 0, y: 0, width: 360, height: 560 } });
  await prev(page, 3);
  await expect(heading(page)).toHaveText("Week " + (wk + 1));
  await card(page, "Leg Press").getByRole("button", { name: "Undo removing Leg Press" }).click();
  await expect(card(page, "Leg Press").getByTestId("ex-headline")).toHaveText("No target set");   // v2.135.0: no accepted target → nothing carried forward
  const d = await get("dashboard:data");
  expect(d.jc.weekPlans[wk + 1][D].rm).toEqual([]);
  expect(d.jc.weekPlans[wk + 2][D].rm).toEqual([{ name: "Leg Press", after: true }]);
  expect(d.jc.exercises[D].map((x) => x.name)).toEqual(["Standing Calf Raise", "Leg Press"]);
});

test("add to the plan from the exercise list: 'Just this week' and 'This week and after'", async ({ page }) => {
  await openApp(page); const wk = await weekNow(page);
  await seed(page, [CALF(wk)]);
  await next(page);
  await page.getByTestId("plan-add").click();
  await page.getByTestId("plan-add-choice").click();
  await page.getByTestId("plan-add-choice-sheet").getByRole("option", { name: "Leg Curl" }).click();
  await page.getByTestId("plan-add-week").click();
  const added = page.getByTestId("plan-added").filter({ hasText: "Leg Curl" });
  await expect(added).toContainText("Added to week " + (wk + 1) + " only");
  await expect(added.getByTestId("ex-headline")).toHaveText("No target set");   // v2.135.0 wording
  await added.getByRole("button", { name: "Plan Leg Curl" }).click();
  await page.getByLabel("Weight (kg)").fill("30"); await page.getByLabel("Reps").fill("10");
  await page.getByTestId("plan-save").click();
  await expect(added.getByTestId("ex-headline")).toHaveText("Planned: 30kg × 10 × 3");
  await page.screenshot({ path: SHOTS + "l3-future-added-360.png", clip: { x: 0, y: 0, width: 360, height: 560 } });
  await next(page);
  await expect(page.getByTestId("plan-added")).toHaveCount(0);
  await page.getByTestId("plan-add").click();
  await page.getByTestId("plan-add-choice").click();
  await page.getByTestId("plan-add-choice-sheet").getByRole("option", { name: "Seated Calf Raise" }).click();
  await page.getByTestId("plan-add-after").click();
  await next(page);
  await expect(page.getByTestId("plan-added").filter({ hasText: "Seated Calf Raise" })).toContainText("Added from week " + (wk + 2));
  const d = await get("dashboard:data");
  expect(d.jc.weekPlans[wk + 1][D].add).toEqual([{ name: "Leg Curl", after: false }]);
  expect(d.jc.weekPlans[wk + 1][D].t["Leg Curl"]).toEqual({ m1: "30", m2: "10" });
  expect(d.jc.weekPlans[wk + 2][D].add).toEqual([{ name: "Seated Calf Raise", after: true }]);
  expect(d.jc.exercises[D].map((x) => x.name)).toEqual(["Standing Calf Raise"]);
});

test("when the planned week arrives the plan becomes that week's session (target, added, removed); logs unchanged", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  const old = { name: "Leg Curl", exType: "weights", status: "building", current: "30kg", reps: "10x3", sets: 3, planOnlyWk: wk - 1, prog: [E(wk - 1, 30, 10)] };
  const calf = CALF(wk); calf.prog = [E(wk - 1, 70, 12)];
  // a plan made last week for this week: Calf 80 × 12, add Seated Calf Raise from now on, Leg Press out just this week
  await seed(page, [calf, PRESS(wk), old], { [wk]: { [D]: { t: { "Standing Calf Raise": { m1: "80", m2: "12" }, "Seated Calf Raise": { m1: "40", m2: "15" } }, add: [{ name: "Seated Calf Raise", after: true }], rm: [{ name: "Leg Press", after: false }] } } });
  await expect(card(page, "Standing Calf Raise").getByTestId("ex-headline")).toHaveText("Set for this session: 80kg × 12 × 3");
  await expect(card(page, "Seated Calf Raise").getByTestId("ex-headline")).toHaveText("Set for this session: 40kg × 15 × 3");
  await expect(card(page, "Leg Press").getByTestId("ex-headline")).toHaveText("Not in this week's plan");
  await expect(card(page, "Leg Press").getByRole("button", { name: "📋 Log", exact: true })).toHaveCount(0);
  await expect(card(page, "Leg Curl")).toHaveCount(0);   // added "just this week" last week → stopped (its log kept)
  await page.screenshot({ path: SHOTS + "l3-week-arrived-360.png", clip: { x: 0, y: 0, width: 360, height: 560 } });
  const d = await get("dashboard:data"); const p = d.jc, list = p.exercises[D];
  expect(p.weekPlans[wk]._applied).toBe(true);
  expect(list.map((x) => x.name)).toEqual(["Standing Calf Raise", "Leg Press", "Leg Curl", "Seated Calf Raise"]);
  expect(list[0].prog).toEqual(calf.prog); expect(list[0].next).toMatchObject({ m1: "80", m2: "12", source: "set by you" });
  expect(list[1].planOutWk).toBe(wk); expect(list[1].stopped).toBeFalsy(); expect(list[1].prog).toEqual(PRESS(wk).prog);
  expect(list[2].stopped).toBe(true); expect(list[2].prog).toEqual(old.prog); expect(list[2].planOnlyWk).toBeUndefined();
  expect(errors).toEqual([]);
});

test("the Companion's session feedback is told the plan and asked to say what it is", async ({ page }) => {
  const { aiCalls } = await openApp(page); const wk = await weekNow(page);
  await seed(page, [CALF(wk), PRESS(wk)], { [wk + 1]: { [D]: { t: { "Standing Calf Raise": { m1: "80", m2: "12" } }, add: [], rm: [{ name: "Leg Press", after: false }] } } });
  const n0 = aiCalls.length;
  await page.getByRole("button", { name: "My Companion Session Feedback" }).first().click();
  await expect.poll(() => aiCalls.length).toBeGreaterThan(n0);
  const sent = JSON.stringify(aiCalls.slice(n0));
  const day = D.charAt(0).toUpperCase() + D.slice(1);
  expect(sent).toContain("Week " + (wk + 1) + " " + day + ": Standing Calf Raise target 80kg × 12 × 3; remove Leg Press (just this week)");
  expect(sent).toContain("say what the plan is");
});
