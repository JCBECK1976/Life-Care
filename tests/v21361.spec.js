import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { get, put, E, D, weekNow } from "./fbnext-helpers.js";

// v2.136.1 — N1 (Architect 15 Dec 19:40): the Progress panel's "Next session: …" line shows only when a real target exists
// (Accepted feedback or the person's own Set/Plan). With no target it shows nothing — it is never guessed from the last session.
// The same for Bronze (target set by you / Plan) and Silver (Companion). Synthetic data only.
const CALF = (wk, extra = {}) => ({ name: "Standing Calf Raise", exType: "weights", status: "consolidating", current: "70kg", reps: "12x3", sets: 3,
  prog: [{ ...E(wk - 1, 70, 12), fullRange: "good", goodForm: "good" }], ...extra });
const T = (m1, m2, source, forWk) => ({ m1, m2, source, setAt: new Date().toISOString(), forWk });
const reopen = async (page) => { await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 }); await tab(page, "My Exercise"); };
async function seed(page, list) { const d = await get("dashboard:data"); d.jc.exercises[D] = list; delete d.jc.weekPlans; await put("dashboard:data", d); await reopen(page); }
const openProgress = (page) => page.getByRole("button", { name: /progress$/ }).first().click();

test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 800 }); });

test("N1: no target → the Progress panel has no 'Next session' line (not guessed from the last session)", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  await seed(page, [CALF(wk)]);
  await openProgress(page);
  await expect(page.getByTestId("ex-progress-panel")).toBeVisible();
  await expect(page.getByTestId("progress-next")).toHaveCount(0);
  await expect(page.getByTestId("ex-progress-panel")).not.toContainText("Next session");
  await page.getByTestId("ex-progress-panel").screenshot({ path: "test-results/v21361-shots/progress-no-target-360.png" });
  expect(errors).toEqual([]);
});

test("N1: a used-up target (logged this week) → no 'Next session' line", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  await seed(page, [CALF(wk, { next: T("72.5", "12", "Companion", wk), prog: [E(wk - 1, 70, 12), E(wk, 72.5, 12)] })]);
  await openProgress(page);
  await expect(page.getByTestId("ex-progress-panel")).toBeVisible();
  await expect(page.getByTestId("progress-next")).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const [path, source] of [["Bronze", "set by you"], ["Silver", "Companion"]]) {
  test(`N1 ${path}: a target for this week → the Progress panel shows it as 'Next session'`, async ({ page }) => {
    const { errors } = await openApp(page); const wk = await weekNow(page);
    await seed(page, [CALF(wk, { next: T("72.5", "12", source, wk) })]);
    await openProgress(page);
    await expect(page.getByTestId("progress-next")).toHaveText("Next session: 72.5kg · 12×3");
    expect(errors).toEqual([]);
  });
}
