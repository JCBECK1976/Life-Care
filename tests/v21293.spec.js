import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { get, put, E, D, weekNow, field, accept } from "./fbnext-helpers.js";
// v2.148.1: the target was set during last week's session (a fixed date aged out on 20 Dec 2026: it fell before the last logged week).
const LAST_WEEK = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);

// v2.129.3 (Architect 13 Dec 22:00, K2): a weights exercise's target always shows and stores weight × reps × sets.
// Evidence (JC, v2.128.1): Single Leg Calf Raise, last 10kg × 15 × 3 — the Log form said "Set for this session: 10 × 3"
// and the card "Next session: 10×3" (a reps-only target, weight dropped); its why line said "you hit 10×3" when the last
// session was 15 × 3 (the line was built from the NEW target, not what was logged). Synthetic data only.
const CALF = (wk, extra = {}) => ({ name: "Single Leg Calf Raise", exType: "weights", status: "move up", current: "10kg", reps: "15x3", sets: 3,
  next: { m1: "", m2: "10", source: "Companion", setAt: LAST_WEEK }, prog: [E(wk - 2, 10, 12), E(wk - 1, 10, 15)], ...extra });
const reopen = async (page) => { await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 }); await tab(page, "My Exercise"); };
async function seed(page, ex) { const d = await get("dashboard:data"); d.jc.exercises[D] = [ex]; await put("dashboard:data", d); await reopen(page); }

test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 800 }); });

test("a reps-only target shows the weight: card, Progress 'Next session' and the Log form say 10kg × 10 × 3", async ({ page }) => {
  await openApp(page); const wk = await weekNow(page);
  await seed(page, CALF(wk));
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Set for this session: 10kg × 10 × 3");
  await page.getByRole("button", { name: /progress$/ }).first().click();
  await expect(page.getByTestId("progress-next")).toHaveText("Next session: 10kg · 10×3");
  await page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
  await expect(page.getByTestId("log-set-line")).toHaveText("Set for this session: 10kg × 10 × 3");
  await page.getByTestId("log-target-box").screenshot({ path: "test-results/v21293-shots/log-target-with-weight-360.png" });
});

test("the why line names the reps that were logged (15 × 3), not the new target", async ({ page }) => {
  await openApp(page); const wk = await weekNow(page);
  await seed(page, CALF(wk));
  await page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
  await expect(page.getByTestId("log-why")).toContainText("you hit 15 × 3");
  await expect(page.getByTestId("log-why")).not.toContainText("you hit 10×3");
});

test("Accept with the weight box cleared stores the last weight with the reps (never a reps-only target)", async ({ page }) => {
  await openApp(page); const wk = await weekNow(page);
  await put("session_feedback_all", { ["jc_" + D]: { summary: "Good", nextSession: "", exercises: [{ name: "Single Leg Calf Raise", verdict: "Clean 15s.", icon: "arrow", newStatus: "consolidating", recommendation: "Stay here and do 10×3 slower", alternative: "", loadChange: "same", next: { weight: 10, reps: 10 } }], _feedbackWeek: 0, _generatedAt: "now" } });
  await seed(page, CALF(wk, { next: undefined }));
  await page.getByRole("button", { name: "▼ Show Feedback" }).first().click();
  await page.getByRole("button", { name: /Exercise Feedback & Recommendations/ }).click();
  await field(page, 0, "m1").fill("");
  await field(page, 0, "m2").fill("10");
  await accept(page).click();
  await expect.poll(async () => (await get("dashboard:data")).jc.exercises[D][0].next).toMatchObject({ m1: "10", m2: "10" });
});
