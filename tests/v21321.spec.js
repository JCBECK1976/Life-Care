import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { get, put, E, D, weekNow } from "./fbnext-helpers.js";
import { skipEntry } from "../src/lib/exerciseWhy.js";
const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);   // fixtures relative to today (fixed dates went stale as weeks passed)

// v2.132.1 (Architect 14 Dec 13:05, L1; JC's phone 12:57): Standing Calf Raise week 22 already logged (77kg × 12 × 3), but the
// card and the Log form still said "Set for this session: 77kg × 13 × 3" (next week's accepted target — the entry was logged
// before v2.129.2 stored `tg`). JC's design: once the week is logged, never "Set for this session". Show
// "Logged (week 22): 77kg × 12 × 3" (or "Skipped (week 22)") and "Next session: …" if a target exists — on the card and in
// the Log form's yellow box when editing that week. Not logged yet → "Set for this session: …" as now. Synthetic data only.
const CALF = (wk, extra = {}) => ({ name: "Standing Calf Raise", exType: "weights", status: "consolidating", current: "77kg", reps: "12x3", sets: 3,
  next: { m1: "77", m2: "13", source: "Companion", setAt: daysAgo(0), forWk: wk + 1 }, prog: [E(wk - 1, 70, 12), E(wk, 77, 12)], ...extra });   // v2.135.0: accepted after this week's log → for next week
const reopen = async (page) => { await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 }); await tab(page, "My Exercise"); };
async function seed(page, ex) { const d = await get("dashboard:data"); d.jc.exercises[D] = [ex]; await put("dashboard:data", d); await reopen(page); }

test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 800 }); });

test("JC's case: week logged before v2.129.2 (no stored target) → card and Log form say only Logged (v2.135.0 L1b), never 'Set for this session'", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  await seed(page, CALF(wk));
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Logged (week " + wk + "): 77kg × 12 × 3");
  await expect(page.getByTestId("ex-last")).toHaveCount(0);   // v2.135.0 (L1b): no "Next session" on a logged / skipped week
  await page.getByTestId("ex-headline").first().locator("xpath=ancestor::*[starts-with(@id,'ex-')][1]").screenshot({ path: "test-results/v21321-shots/l1-card-logged-360.png" });
  await page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
  await expect(page.getByTestId("log-editing")).toBeVisible();
  await expect(page.getByTestId("log-set-line")).toHaveText("Logged (week " + wk + "): 77kg × 12 × 3");
  await expect(page.getByTestId("log-last-line")).toHaveCount(0);   // v2.135.0 (L1b): no "Next session" on a logged / skipped week
  await page.getByTestId("log-target-box").screenshot({ path: "test-results/v21321-shots/l1-log-box-editing-360.png" });
  expect(errors).toEqual([]);
});

test("a logged week with a target stored at log time (v2.129.2+) also says Logged, not 'Set for this session'", async ({ page }) => {
  await openApp(page); const wk = await weekNow(page);
  const ex = CALF(wk); ex.prog[1].tg = { m1: "77", m2: "12" };
  await seed(page, ex);
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Logged (week " + wk + "): 77kg × 12 × 3");
  await expect(page.getByTestId("ex-last")).toHaveCount(0);   // v2.135.0 (L1b): no "Next session" on a logged / skipped week
});

test("a skipped week says only 'Skipped (week N)' (v2.135.0 L1b); no target → no second line", async ({ page }) => {
  await openApp(page); const wk = await weekNow(page);
  await seed(page, CALF(wk, { prog: [E(wk - 1, 70, 12), skipEntry({ sets: 3 }, wk, "away")] }));
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Skipped (week " + wk + ")");
  await expect(page.getByTestId("ex-last")).toHaveCount(0);   // v2.135.0 (L1b): no "Next session" on a logged / skipped week
  await seed(page, CALF(wk, { next: undefined }));
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Logged (week " + wk + "): 77kg × 12 × 3");
  await expect(page.getByTestId("ex-last")).toHaveCount(0);
});

test("not logged yet → 'Set for this session' and 'Last session' as before", async ({ page }) => {
  await openApp(page); const wk = await weekNow(page);
  await seed(page, CALF(wk, { prog: [E(wk - 1, 70, 12)], next: { m1: "77", m2: "13", source: "Companion", setAt: daysAgo(0), forWk: wk } }));
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Set for this session: 77kg × 13 × 3");
  await expect(page.getByTestId("ex-last").first()).toHaveText("Last session (week " + (wk - 1) + "): 70kg × 12 × 3");
});
