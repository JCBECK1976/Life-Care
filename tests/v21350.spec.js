import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { get, put, E, D, weekNow, seedFb, field, accept, stored } from "./fbnext-helpers.js";
import { skipEntry } from "../src/lib/exerciseWhy.js";

// v2.135.0 — the Architect's 14 Dec 21:25 (L1b) and 21:35 entries, JC's exact rule for targets. The same for Bronze (manual
// logging, no Companion) and Silver (Companion):
//  1. Before logging this week: "Set for this session: …" only if a target exists for this week (accepted, or the person's
//     own Plan/Set); otherwise "Last session (week N): …". The Log form pre-fills from that target, else the last session.
//  2. After logging: "Logged (week N): …" / "Skipped (week N)" and the pill from their own Progression choice. No "Next session".
//  3. The following week with no accepted feedback: "Last session (week N): …" only — nothing carried forward or guessed.
//  4. Feedback Accepted: the accepted values become the following week's "Set for this session" (and its pre-fill); the
//     logged week is unchanged.
//  5. A target the person plans on a future week (L3) counts like an accepted one (the Bronze route).
//  L2 future weeks: "Planned: …" only where 4 or 5 applies, else "No target set". Synthetic data only; no fixed dates.
const SHOTS = "test-results/v21350-shots/";
const CALF = (wk, extra = {}) => ({ name: "Standing Calf Raise", exType: "weights", status: "consolidating", current: "70kg", reps: "12x3", sets: 3,
  prog: [{ ...E(wk - 1, 70, 12), fullRange: "good", goodForm: "good" }], ...extra });
const T = (m1, m2, source, forWk) => ({ m1, m2, source, setAt: new Date().toISOString(), forWk });
const reopen = async (page) => { await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 }); await tab(page, "My Exercise"); };
async function seed(page, list, plans) { const d = await get("dashboard:data"); d.jc.exercises[D] = list; if (plans) d.jc.weekPlans = plans; else delete d.jc.weekPlans; await put("dashboard:data", d); await reopen(page); }
const card = (page, name = "Standing Calf Raise") => page.locator(`[id^="ex-${D}-"]`).filter({ has: page.getByTestId("ex-headline") }).filter({ hasText: name });
const head = (page) => card(page).getByTestId("ex-headline");
const next = async (page, n = 1) => { for (let i = 0; i < n; i++) await page.getByRole("button", { name: "Next week" }).click(); };
const prev = async (page, n = 1) => { for (let i = 0; i < n; i++) await page.getByRole("button", { name: "Previous week" }).click(); };
async function logForm(page) {
  await card(page).getByRole("button", { name: "📋 Log", exact: true }).click();
  return page.locator('[data-testid="log-sets"] input[type="number"]').evaluateAll((els) => els.map((e) => e.value));
}
async function logIt(page, reps, choice) {
  await logForm(page);
  for (const inp of await page.locator('[data-testid="log-sets"] input[type="number"]').all()) { if ((await inp.getAttribute("placeholder")) !== "Weight") await inp.fill(String(reps)); }
  await page.getByTestId("quality-range").getByRole("button", { name: "Good", exact: true }).click();
  await page.getByTestId("quality-form").getByRole("button", { name: "Good", exact: true }).click();
  await page.locator("#log-progression-select").selectOption(choice);
  await page.getByTestId("log-actions").getByRole("button", { name: /^(Save|Update)$/ }).click();
  await expect(page.getByTestId("log-actions")).toHaveCount(0, { timeout: 10000 });
}

test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 800 }); });

for (const [path, source] of [["Bronze", "set by you"], ["Silver", "Companion"]]) {
  test(`${path} rule 1: a target for this week → "Set for this session" + its pre-fill; none → "Last session" only + last-session pre-fill`, async ({ page }) => {
    const { errors } = await openApp(page); const wk = await weekNow(page);
    await seed(page, [CALF(wk, { next: T("72.5", "12", source, wk) })]);
    await expect(head(page)).toHaveText("Set for this session: 72.5kg × 12 × 3");
    await expect(card(page).getByTestId("ex-last")).toHaveText("Last session (week " + (wk - 1) + "): 70kg × 12 × 3");
    expect(await logForm(page)).toEqual(["72.5", "12", "72.5", "12", "72.5", "12"]);
    await expect(page.getByTestId("log-set-line")).toHaveText("Set for this session: 72.5kg × 12 × 3");
    await seed(page, [CALF(wk)]);
    await expect(head(page)).toHaveText("Last session (week " + (wk - 1) + "): 70kg × 12 × 3");
    await expect(card(page).getByTestId("ex-last")).toHaveCount(0);
    expect(await logForm(page)).toEqual(["70", "12", "70", "12", "70", "12"]);
    await expect(page.getByTestId("log-set-line")).toHaveText("Last session (week " + (wk - 1) + "): 70kg × 12 × 3");
    await expect(page.getByTestId("log-last-line")).toHaveCount(0);
    await page.getByTestId("log-target-box").screenshot({ path: SHOTS + `rule1-no-target-${path}-360.png` });
    expect(errors).toEqual([]);
  });

  test(`${path} rule 2: after logging, only "Logged (week N)" and the pill from the Progression choice; the target is used up`, async ({ page }) => {
    const { errors } = await openApp(page); const wk = await weekNow(page);
    await seed(page, [CALF(wk, { next: T("72.5", "12", source, wk) })]);
    await logIt(page, 12, "maintain");
    await expect(head(page)).toHaveText("Logged (week " + wk + "): 72.5kg × 12 × 3");
    await expect(card(page).getByTestId("ex-last")).toHaveCount(0);
    await expect.poll(async () => (await stored()).status).toBe("consolidate");   // v2.140.0 (N5): their Progression choice is saved for the Companion…
    await expect(card(page).getByTestId("ex-status")).toHaveText("Moved up");      // …and the card shows the past-tense pill: 72.5 × 12 vs 70 × 12
    await card(page).screenshot({ path: SHOTS + `rule2-logged-${path}-360.png` });
    await logIt(page, 12, "reduce");   // edit the same week: their own choice again
    await expect.poll(async () => (await stored()).status).toBe("reduce");   // v2.140.0 (N5, JC's rule): cards no longer show forward pills; the Progression status is still saved (asserted here)
    await logIt(page, 12, "standard");  // target met, form and range Good → Ready to progress
    await expect.poll(async () => (await stored()).status).toBe("move up");   // v2.140.0 (N5, JC's rule): cards no longer show forward pills; the Progression status is still saved (asserted here)
    await logForm(page);
    await expect(page.getByTestId("log-set-line")).toHaveText("Logged (week " + wk + "): 72.5kg × 12 × 3");
    await expect(page.getByTestId("log-last-line")).toHaveCount(0);
    await next(page);
    await expect(head(page)).toHaveText("No target set");
    const s = await stored(); expect(s.prog.length).toBe(2);
    expect(errors).toEqual([]);
  });

  test(`${path} rule 3: the week after, with no new target → "Last session" only; nothing carried forward (also for older targets)`, async ({ page }) => {
    const { errors } = await openApp(page); const wk = await weekNow(page);
    // a target for last week, used by last week's log (stamped, and an older one with only the week it was set)
    await seed(page, [CALF(wk, { next: T("70", "12", source, wk - 1) })]);
    await expect(head(page)).toHaveText("Last session (week " + (wk - 1) + "): 70kg × 12 × 3");
    expect(await logForm(page)).toEqual(["70", "12", "70", "12", "70", "12"]);
    await seed(page, [CALF(wk, { next: { m1: "70", m2: "10", source, setAt: "Wk" + (wk - 2), setWk: wk - 2 } })]);
    await expect(head(page)).toHaveText("Last session (week " + (wk - 1) + "): 70kg × 12 × 3");
    await next(page);
    await expect(head(page)).toHaveText("No target set");
    expect(errors).toEqual([]);
  });
}

test("JC's evidence (L1b): logged / skipped this week with an older target → only Logged / Skipped; never 'Next session'", async ({ page }) => {
  await openApp(page); const wk = await weekNow(page);
  const chest = { name: "Chest Press", exType: "weights", status: "consolidating", current: "70kg", reps: "12x3", sets: 3, next: { m1: "70", m2: "10", source: "Companion", setAt: "Wk" + (wk - 1), setWk: wk - 1 }, prog: [E(wk - 1, 70, 10), E(wk, 70, 12)] };
  const lat = { name: "Lat Pulldown", exType: "weights", status: "consolidating", current: "56kg", reps: "12x3", sets: 3, next: { m1: "56", m2: "12", source: "Companion", setAt: "Wk" + (wk - 1), setWk: wk - 1 }, prog: [E(wk - 1, 56, 11), skipEntry({ sets: 3 }, wk, "away")] };
  await seed(page, [chest, lat]);
  await expect(card(page, "Chest Press").getByTestId("ex-headline")).toHaveText("Logged (week " + wk + "): 70kg × 12 × 3");
  await expect(card(page, "Lat Pulldown").getByTestId("ex-headline")).toHaveText("Skipped (week " + wk + ")");
  await expect(page.getByTestId("ex-last")).toHaveCount(0);
  await expect(page.getByText(/Next session:/)).toHaveCount(0);
  await page.screenshot({ path: SHOTS + "l1b-logged-skipped-360.png", clip: { x: 0, y: 0, width: 360, height: 560 } });
  await next(page);
  await expect(card(page, "Chest Press").getByTestId("ex-headline")).toHaveText("No target set");
  await expect(card(page, "Lat Pulldown").getByTestId("ex-headline")).toHaveText("Planned: 56kg × 12 × 3");   // skipped: its session hasn't happened yet
});

test("Silver rule 4: Accept after logging → the logged week unchanged, the following week 'Planned: <accepted>'; that week's card and pre-fill use it", async ({ page }) => {
  const { errors } = await openApp(page);
  const REC = { name: "Standing Calf Raise", verdict: "Clean 12s.", icon: "arrow", newStatus: "ready to progress", recommendation: "Add 2.5–5%", alternative: "", targetWeight: "+2.5–5%", targetReps: "12x3", loadChange: "increase", next: { weight: 75, reps: 12 } };
  const wk = await seedFb(page, (w) => [CALF(w, { prog: [E(w - 1, 70, 12), { ...E(w, 72.5, 12), fullRange: "good", goodForm: "good" }] })], [REC]);
  await expect(field(page, 0, "m1")).toHaveValue("75");
  await accept(page).click();
  await expect.poll(async () => (await stored()).next && (await stored()).next.m1).toBe("75");
  expect((await stored()).next.forWk).toBe(wk + 1);
  await expect(head(page)).toHaveText("Logged (week " + wk + "): 72.5kg × 12 × 3");
  await expect(card(page).getByTestId("ex-last")).toHaveCount(0);
  await next(page);
  await expect(head(page)).toHaveText("Planned: 75kg × 12 × 3");
  await page.screenshot({ path: SHOTS + "rule4-next-week-planned-360.png", clip: { x: 0, y: 0, width: 360, height: 560 } });
  await next(page);
  await expect(head(page)).toHaveText("No target set");
  // that week, when it arrives (a target accepted last week, for this week): Set for this session + its pre-fill
  await seed(page, [CALF(wk, { next: T("75", "12", "Companion", wk) })]);
  await expect(head(page)).toHaveText("Set for this session: 75kg × 12 × 3");
  expect(await logForm(page)).toEqual(["75", "12", "75", "12", "75", "12"]);
  expect(errors).toEqual([]);
});

test("Bronze rule 5: a planned target counts like an accepted one — 'Planned' on its week only; when it arrives, 'Set for this session' and its pre-fill", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  await seed(page, [CALF(wk, { prog: [E(wk - 1, 70, 12), E(wk, 70, 12)] })]);
  await next(page);
  await expect(head(page)).toHaveText("No target set");
  await card(page).getByRole("button", { name: "Plan Standing Calf Raise" }).click();
  await expect(page.getByLabel("Weight (kg)")).toHaveValue("70"); await expect(page.getByLabel("Reps")).toHaveValue("12");   // starts from the last session
  await page.getByLabel("Weight (kg)").fill("72.5"); await page.getByTestId("plan-save").click();
  await expect(head(page)).toHaveText("Planned: 72.5kg × 12 × 3");
  await next(page);
  await expect(head(page)).toHaveText("No target set");
  await prev(page, 2);
  await expect(head(page)).toHaveText("Logged (week " + wk + "): 70kg × 12 × 3");
  // the planned week arrives
  await seed(page, [CALF(wk)], { [wk]: { [D]: { t: { "Standing Calf Raise": { m1: "72.5", m2: "12" } }, add: [], rm: [] } } });
  await expect(head(page)).toHaveText("Set for this session: 72.5kg × 12 × 3");
  expect(await logForm(page)).toEqual(["72.5", "12", "72.5", "12", "72.5", "12"]);
  expect((await stored()).next).toMatchObject({ m1: "72.5", m2: "12", forWk: wk });
  expect(errors).toEqual([]);
});
