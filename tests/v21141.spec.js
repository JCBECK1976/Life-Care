import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.114.1 (F1, JC tracker / Architect 10 Dec 13:10): My Eating's day tabs were coloured against a FIXED 2,200 (JC) /
// 1,900 (Becks), not the day's goal. JC's Week 21: Sun 2,240 red, yet the Summary said Goal 2,350 (Body Burn 2,130 − Target
// Deficit 71 + Exercise Benefit 291) and On Track −110 (green). Now one shared rule (goals.js dayStatus): tabs, the Summary
// pill and week-to-date all use the Summary's goal, Exercise Benefit (steps included) and all.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const url = (k) => "http://127.0.0.1:9000/data/" + k.replace(/[.#$/[\]]/g, "_") + ".json" + NS;
const H = { Authorization: "Bearer owner" };
const getKey = async (k) => { const v = await (await fetch(url(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const setKey = (k, obj) => fetch(url(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(obj)) });
const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
function thisWeek() {
  const base = new Date(2026, 6, 19), now = new Date();
  const ws = new Date(base); ws.setDate(ws.getDate() + Math.floor((now - base) / (7 * 864e5)) * 7);
  const mon = new Date(ws); mon.setDate(mon.getDate() + 1);
  return { key: "mealplan:" + ymd(ws) + ":jc", childKey: "eat_children:jc:" + ymd(ws), sun: ymd(ws), mon: ymd(mon) };
}
const dayBtn = (page, d) => page.getByRole("button", { name: new RegExp("^" + d + "( \\d+)?$") }).first();

test("Sunday under its goal (which includes the Exercise Benefit) is GREEN on the tab and in the Summary, though over 2,200; over the goal is red", async ({ page }) => {
  test.skip(new Date().getDay() < 1, "needs Sunday and Monday of this week in the past or today");
  await page.setViewportSize({ width: 360, height: 800 });
  const w = thisWeek();
  await openApp(page);
  // a walking Sunday and Monday: steps give an Exercise Benefit, so the goal is well above the old fixed 2,200
  const dash = await getKey("dashboard:data");
  dash.jc.dailyActivity = Object.assign({}, dash.jc.dailyActivity, { [w.sun]: { steps: 18000, source: "Health Connect" }, [w.mon]: { steps: 18000, source: "Health Connect" } });
  await setKey("dashboard:data", dash);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  const goal = await page.evaluate(async (d) => { const g = await import("/Life-Care/src/lib/goals.js"); const t = g.dayTable(window._lcData.jc, d, null); return t.ready ? { goal: t.goal.actual, ex: t.exercise.actual } : null; }, w.sun);
  expect(goal, "JC's goal setup is complete in the seed").not.toBeNull();
  expect(goal.ex).toBeGreaterThan(0);
  const under = goal.goal - 110, over = goal.goal + 150;
  expect(under).toBeGreaterThan(2200);                                                                   // the old rule said red
  const A = { id: "t_f1_under", name: "Test F1 Under", jcKcal: under, beckKcal: under, protein: 30, satFat: 4, carbs: 80, fibre: 6, salt: 1, rating: "GOOD" };
  const B = { id: "t_f1_over", name: "Test F1 Over", jcKcal: over, beckKcal: over, protein: 30, satFat: 4, carbs: 80, fibre: 6, salt: 1, rating: "GOOD" };
  await setKey("custom_breakfasts", [A, B, ...((await getKey("custom_breakfasts")) || []).filter((x) => !/^t_f1_/.test(x.id))]);
  await setKey(w.key, { sunday: { b: A.id }, monday: { b: B.id } });
  await page.waitForTimeout(300); await fetch(url(w.childKey), { method: "DELETE", headers: H }); await page.reload();
  await tab(page, "My Eating");
  await page.getByRole("button", { name: "Week", exact: true }).first().click();
  const sunK = dayBtn(page, "Sun").getByTestId("tab-kcal"), monK = dayBtn(page, "Mon").getByTestId("tab-kcal");
  await expect(sunK).toHaveText(String(under)); await expect(sunK).toHaveAttribute("data-over", "0");
  await expect(monK).toHaveText(String(over)); await expect(monK).toHaveAttribute("data-over", "1");
  await dayBtn(page, "Sun").click();
  const ds = page.getByTestId("day-summary");
  await expect(ds.getByTestId("sum-day")).toHaveText("Day Calories: " + under.toLocaleString("en-GB"));
  await expect(ds.getByTestId("sum-day")).toHaveAttribute("data-ok", "true");
  await expect(sunK).toHaveAttribute("data-over", "0");                                                // selected tab: still green
  await page.locator('[data-testid="tab-kcal"]').first().locator("xpath=ancestor::div[1]").screenshot({ path: "test-results/v21141-shots/day-tabs-360.png" });
});
