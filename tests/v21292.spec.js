import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { get, put, E, D, weekNow, field, accept } from "./fbnext-helpers.js";
const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);   // fixtures relative to today (fixed dates went stale as weeks passed)

// v2.129.2 (Architect 13 Dec 22:00/22:05, K1): a target accepted from feedback on a LOGGED session is for the NEXT session.
// Evidence (Becks' wk22 Sunday card): after logging and accepting, the card for the session just logged changed to
// "Set for this session: 69kg × 10 × 3" (logged 63 × 15 × 3). The card of a logged week keeps the target it was logged
// against; the new target shows as "Next session" and is what next week's card and Log pre-fill use. Synthetic data only.
const ROW = (wk, extra = {}) => ({ name: "Standing Calf Raise", exType: "weights", status: "consolidating", current: "63kg", reps: "12x3", sets: 3,
  next: { m1: "63", m2: "12", source: "Companion", setAt: daysAgo(7), forWk: wk }, prog: [E(wk - 1, 56, 12)], ...extra });   // v2.135.0: the target for this week
const REC = { name: "Standing Calf Raise", verdict: "15s clean at 63 kg.", icon: "arrow", newStatus: "ready to progress", recommendation: "Increase to 69 kg for 10×3", alternative: "", loadChange: "increase", next: { weight: 69, reps: 10 } };
const reopen = async (page) => { await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 }); await tab(page, "My Exercise"); };
const ex0 = async () => (await get("dashboard:data")).jc.exercises[D][0];
const good = async (page) => { for (const b of await page.getByRole("button", { name: "Good", exact: true }).all()) await b.click(); };

test.beforeEach(async ({ page }) => { page.on("dialog", (d) => d.accept()); await page.setViewportSize({ width: 360, height: 800 }); });

test("log this week → accept 69 kg × 10: this week's card keeps 'Set for this session: 63kg × 12 × 3'; next week's card and Log use 69 kg × 10", async ({ page }) => {
  await openApp(page); const wk = await weekNow(page);
  const dash = await get("dashboard:data"); dash.jc.exercises[D] = [ROW(wk)]; await put("dashboard:data", dash);
  await reopen(page);
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Set for this session: 63kg × 12 × 3");
  // log this week's session (63 × 15 × 3)
  await page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
  for (const inp of await page.locator('[data-testid="log-sets"] input[type="number"]').all()) { if ((await inp.getAttribute("placeholder")) !== "Weight") await inp.fill("15"); }
  await good(page);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect.poll(async () => ((await ex0()).prog || []).some((e) => e.wk === wk)).toBe(true);
  // the Companion's feedback on it → accept 69 × 10
  await put("session_feedback_all", { ["jc_" + D]: { summary: "Good", nextSession: "", exercises: [REC], _feedbackWeek: wk, _generatedAt: "now" } });
  await reopen(page);
  await page.getByRole("button", { name: "▼ Show Feedback" }).first().click();
  await page.getByRole("button", { name: /Exercise Feedback & Recommendations/ }).click();
  await expect(field(page, 0, "m1")).toHaveValue("69");
  await accept(page).click();
  await expect.poll(async () => (await ex0()).next).toMatchObject({ m1: "69", m2: "10" });
  await reopen(page);
  // this week (already logged): v2.132.1 (L1) says what was logged; the accepted target is the NEXT session
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Logged (week " + wk + "): 63kg × 15 × 3");
  await expect(page.getByTestId("ex-last")).toHaveCount(0);   // v2.135.0 (L1b): no "Next session" on the logged week
  expect((await ex0()).next.forWk).toBe(wk + 1);              // the accepted target is for the following week
  await page.screenshot({ path: "test-results/v21292-shots/logged-week-card-360.png" });
  // next week: the logged entry is last week now → the card and the Log form use the accepted target
  const after = await get("dashboard:data"); const ex = after.jc.exercises[D][0];
  ex.prog = ex.prog.map((e) => ({ ...e, wk: e.wk - 1 })); ex.next.forWk -= 1; await put("dashboard:data", after);   // the week passes (the target's week with it)
  await reopen(page);
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Set for this session: 69kg × 10 × 3");
  await page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
  await expect(page.getByTestId("log-set-line")).toHaveText("Set for this session: 69kg × 10 × 3");
  expect(await page.locator('[data-testid="log-sets"] input[type="number"]').evaluateAll((els) => els.map((e) => e.value))).toEqual(["69", "10", "69", "10", "69", "10"]);
  await page.screenshot({ path: "test-results/v21292-shots/next-week-log-360.png" });
});

test("a week logged before v2.129.2 (no target stored with it) never shows the newer target as 'Set for this session'", async ({ page }) => {
  await openApp(page); const wk = await weekNow(page);
  const dash = await get("dashboard:data");
  dash.jc.exercises[D] = [ROW(wk, { next: { m1: "69", m2: "10", source: "Companion", setAt: daysAgo(0) }, prog: [E(wk - 1, 56, 12), E(wk, 63, 15)] })];
  await put("dashboard:data", dash);
  await reopen(page);
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Logged (week " + wk + "): 63kg × 15 × 3");   // v2.132.1 (L1)
  await expect(page.getByTestId("ex-last")).toHaveCount(0);   // v2.135.0 (L1b)
});
