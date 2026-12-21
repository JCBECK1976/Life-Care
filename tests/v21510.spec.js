import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { get, put, D, weekNow } from "./fbnext-helpers.js";
import { entryVolume } from "../src/lib/exercise.js";

// v2.151.0 — Y13 (Architect 20 Dec 23:00): the Progress chart's second line ("Set Total (kg)" = weight × the planned sets,
// "Total reps"/"Total (sec)" = reps × sets) wasn't a real number. It's replaced by real volume — what was done each week,
// every set logged — in its own chart with its own scale: weights "Volume (kg lifted)" (29 × (9+8+8) = 725 kg), bodyweight
// "Total reps", timed holds/stretching "Total (sec)". Cardio/walking/sports keep their chart. Synthetic data only.
const S = (w, rs) => ({ w: w + "kg", r: rs.join(","), sets: rs.map((r) => ({ w: String(w), r: String(r) })) });
const reopen = async (page) => { await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 }); await tab(page, "My Exercise"); };
async function seed(page, list) { const d = await get("dashboard:data"); d.jc.exercises[D] = list; delete d.jc.weekPlans; await put("dashboard:data", d); await reopen(page); }
const openProgress = (page) => page.getByRole("button", { name: /progress$/ }).first().click();

test("Y13 rule: volume is what was done — weight × every rep logged; reps / seconds summed; old '10x3' = 3 sets", () => {
  expect(entryVolume({ wk: 22, ...S(29, [9, 8, 8]) }, "weights")).toBe(725);
  expect(entryVolume({ wk: 22, w: "16kg", r: "10x3" }, "weights")).toBe(480);
  expect(entryVolume({ wk: 22, w: "16kg", r: "10×3" }, "weights")).toBe(480);
  expect(entryVolume({ wk: 22, sets: [{ w: "20", r: "10" }, { w: "22.5", r: "8" }] }, "weights")).toBe(380);
  expect(entryVolume({ wk: 22, w: "BW", r: "12,10,8", sets: [{ w: "BW", r: "12" }, { w: "BW", r: "10" }, { w: "BW", r: "8" }] }, "bodyweight")).toBe(30);
  expect(entryVolume({ wk: 22, w: "BW", r: "30x3" }, "timed_hold")).toBe(90);
  expect(entryVolume({ wk: 22, w: "20", r: "2.5" }, "cardio")).toBe(0);
});

test("Y13: weights Progress — no 'Set Total (kg)'; a separate 'Volume (kg lifted)' chart with the real totals", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page); const wk = await weekNow(page);
  await seed(page, [{ name: "Synthetic Chest Press", exType: "weights", status: "consolidating", current: "29kg", reps: "10x3", sets: 3,
    prog: [{ wk: wk - 2, ...S(27, [10, 10, 9]) }, { wk: wk - 1, ...S(29, [9, 8, 8]) }] }]);
  await openProgress(page);
  const panel = page.getByTestId("ex-progress-panel");
  await expect(panel).toBeVisible();
  await expect(panel).not.toContainText("Set Total");
  const main = panel.getByRole("img", { name: /Synthetic Chest Press Progress chart/ });
  await expect(main).toHaveAttribute("aria-label", /Weight \(kg\)/);
  const vol = panel.getByTestId("prog-volume-chart").getByRole("img");
  await expect(vol).toHaveAttribute("aria-label", /Synthetic Chest Press Volume \(kg lifted\) chart/);
  await expect(vol).toHaveAttribute("aria-label", /783/);                     // 27 × 29
  await expect(vol).toHaveAttribute("aria-label", /725/);                     // 29 × 25
  await panel.screenshot({ path: "test-results/v21510-shots/progress-volume-360.png" });
  expect(errors).toEqual([]);
});

test("Y13: bodyweight Progress — 'Total reps' is the reps actually done, in its own chart (not reps × planned sets)", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  const BW = (rs) => ({ w: "BW", r: rs.join(","), sets: rs.map((r) => ({ w: "BW", r: String(r) })) });
  await seed(page, [{ name: "Synthetic Press-Up", exType: "bodyweight", status: "consolidating", current: "BW", reps: "12x3", sets: 3,
    prog: [{ wk: wk - 2, ...BW([12, 10, 8]) }, { wk: wk - 1, ...BW([12, 12, 10]) }] }]);
  await openProgress(page);
  const panel = page.getByTestId("ex-progress-panel");
  const main = panel.getByRole("img", { name: /Synthetic Press-Up Progress chart/ });
  await expect(main).not.toHaveAttribute("aria-label", /Total reps/);
  const vol = panel.getByTestId("prog-volume-chart").getByRole("img");
  await expect(vol).toHaveAttribute("aria-label", /Total reps/);
  await expect(vol).toHaveAttribute("aria-label", /30/);
  await expect(vol).toHaveAttribute("aria-label", /34/);
  expect(errors).toEqual([]);
});
