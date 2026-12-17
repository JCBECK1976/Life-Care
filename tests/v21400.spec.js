import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { get, put, E, D, weekNow } from "./fbnext-helpers.js";

// v2.140.0 — N5 (Architect 17 Dec 09:35, JC's rule): a card shows only what has happened or what's set for this session.
// ONE past-tense pill, worked out from the NUMBERS, comparing this session with the last session:
//   Moved up (heavier, or more reps at the same load; more time/distance) · Consolidated (the same) · Eased back (lighter or fewer)
//   · Skipped (as before). Before logging: the set target vs last session; after logging: what was logged vs last session.
//   No target and nothing logged → no pill. Future weeks: no pill. Past weeks: that week vs the week before.
// The forward-looking pills (Ready to Progress / Consolidate / Reduce) are gone from every card; the Progression choice is
// still saved for the Companion. The same for Bronze (own target) and Silver (Companion target). Synthetic data only.
const T = (m1, m2, source, forWk) => ({ m1, m2, source, setAt: new Date().toISOString(), forWk });
const W = (wk, extra = {}) => ({ name: "Standing Calf Raise", exType: "weights", status: "move up", current: "70kg", reps: "12x3", sets: 3,
  prog: [E(wk - 2, 67.5, 12), E(wk - 1, 70, 12)], ...extra });
const reopen = async (page) => { await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 }); await tab(page, "My Exercise"); };
async function seed(page, list) { const d = await get("dashboard:data"); d.jc.exercises[D] = list; delete d.jc.weekPlans; await put("dashboard:data", d); await reopen(page); }
const card = (page, name) => page.locator(`[id^="ex-${D}-"]`).filter({ has: page.getByTestId("ex-headline") }).filter({ hasText: name });
const pill = (page, name = "Standing Calf Raise") => card(page, name).getByTestId("ex-status");
const next = async (page, n = 1) => { for (let i = 0; i < n; i++) await page.getByRole("button", { name: "Next week" }).click(); };
const prev = async (page, n = 1) => { for (let i = 0; i < n; i++) await page.getByRole("button", { name: "Previous week" }).click(); };
const FORWARD = /Ready to Progress|Consolidate\b(?!d)|\bReduce\b/;

test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 800 }); });

test("pure: sessionPill compares the numbers — weights, bodyweight, holds, cardio; before and after logging; skipped; future; past", async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(async () => {
    const m = await import("/Life-Care/src/lib/pills.js");
    const E = (wk, w, r, n = 3) => ({ wk, w: w === "" ? "" : String(w), r: Array(n).fill(String(r)).join(","), sets: Array(n).fill(0).map(() => ({ w: String(w), r: String(r) })) });
    const T = (m1, m2, forWk) => ({ m1, m2, source: "Companion", setAt: new Date().toISOString(), forWk });
    const cw = 30, base = { name: "X", exType: "weights", sets: 3 };
    const w = (prog, next) => Object.assign({}, base, { prog, next });
    const out = {};
    // weights, before logging (this week's target vs last session)
    out.tHeavier = m.sessionPill(w([E(29, 70, 12)], T("72.5", "12", 30)), 30, cw);
    out.tSame = m.sessionPill(w([E(29, 70, 12)], T("70", "12", 30)), 30, cw);
    out.tLighter = m.sessionPill(w([E(29, 70, 12)], T("67.5", "12", 30)), 30, cw);
    out.tMoreReps = m.sessionPill(w([E(29, 70, 10)], T("", "12", 30)), 30, cw);      // reps-only target keeps the load → more reps
    out.noTarget = m.sessionPill(w([E(29, 70, 12)]), 30, cw);
    out.noPrev = m.sessionPill(w([], T("70", "12", 30)), 30, cw);
    // weights, after logging (logged vs last session); the target no longer matters
    out.lMoreReps = m.sessionPill(w([E(29, 70, 10), E(30, 70, 12)]), 30, cw);
    out.lSame = m.sessionPill(w([E(29, 70, 12), E(30, 70, 12)]), 30, cw);
    out.lFewer = m.sessionPill(w([E(29, 70, 12), E(30, 70, 10)]), 30, cw);
    out.lHeavierFewer = m.sessionPill(w([E(29, 70, 12), E(30, 72.5, 8)]), 30, cw);  // heavier load counts as moving up
    out.lLighterMore = m.sessionPill(w([E(29, 70, 10), E(30, 65, 15)]), 30, cw);
    out.lSkipped = m.sessionPill(w([E(29, 70, 12), { wk: 30, skipped: true, w: "", r: "" }]), 30, cw);
    out.prevSkipped = m.sessionPill(w([E(28, 70, 10), { wk: 29, skipped: true, w: "", r: "" }, E(30, 70, 12)]), 30, cw);   // skips are passed over
    // bodyweight (reps), timed holds (seconds), cardio (minutes + km)
    out.bwUp = m.sessionPill({ name: "Push Up", exType: "bodyweight", sets: 3, prog: [E(29, "", 10), E(30, "", 12)] }, 30, cw);
    out.holdDown = m.sessionPill({ name: "Plank", exType: "timed_hold", sets: 3, prog: [E(29, "", 45), E(30, "", 40)] }, 30, cw);
    out.cardioUp = m.sessionPill({ name: "Bike", exType: "cardio", sets: 1, prog: [E(29, 20, 6, 1), E(30, 20, 6.5, 1)] }, 30, cw);
    out.cardioSame = m.sessionPill({ name: "Bike", exType: "cardio", sets: 1, prog: [E(29, 20, 6, 1), E(30, 20, 6, 1)] }, 30, cw);
    out.cardioDown = m.sessionPill({ name: "Bike", exType: "cardio", sets: 1, prog: [E(29, 20, 6, 1), E(30, 15, 6, 1)] }, 30, cw);
    out.cardioTarget = m.sessionPill({ name: "Bike", exType: "cardio", sets: 1, prog: [E(29, 20, 6, 1)], next: T("25", "", 30) }, 30, cw);
    // future weeks: none; past weeks: that week vs the week before
    out.future1 = m.sessionPill(w([E(29, 70, 12), E(30, 72.5, 12)], T("75", "12", 31)), 31, cw);
    out.future2 = m.sessionPill(w([E(29, 70, 12)]), 32, cw);
    out.past = m.sessionPill(w([E(27, 70, 12), E(28, 70, 12), E(29, 72.5, 12)]), 28, cw);   // wk28 vs wk27: the same
    out.pastNoEntry = m.sessionPill(w([E(27, 67.5, 12), E(29, 70, 12)]), 28, cw);
    out.labels = [m.PAST_PILLS.up.label, m.PAST_PILLS.same.label, m.PAST_PILLS.down.label, m.SKIPPED_PILL.label];
    return out;
  });
  expect(r).toEqual({ tHeavier: "up", tSame: "same", tLighter: "down", tMoreReps: "up", noTarget: null, noPrev: null,
    lMoreReps: "up", lSame: "same", lFewer: "down", lHeavierFewer: "up", lLighterMore: "down", lSkipped: "skipped", prevSkipped: "up",
    bwUp: "up", holdDown: "down", cardioUp: "up", cardioSame: "same", cardioDown: "down", cardioTarget: "up",
    future1: null, future2: null, past: "same", pastNoEntry: null,
    labels: ["Moved up", "Consolidated", "Eased back", "Skipped"] });
});

for (const [path, source] of [["Bronze", "set by you"], ["Silver", "Companion"]]) {
  test(`${path}: before logging the card's pill compares the set target with last session; no target → no pill; no forward pills`, async ({ page }) => {
    const { errors } = await openApp(page); const wk = await weekNow(page);
    await seed(page, [W(wk, { next: T("72.5", "12", source, wk) }), W(wk, { name: "Seated Calf Raise", next: T("70", "12", source, wk) }),
      W(wk, { name: "Leg Press", next: T("65", "12", source, wk) }), W(wk, { name: "Leg Curl" })]);
    await expect(pill(page)).toHaveText("Moved up");
    await expect(pill(page, "Seated Calf Raise")).toHaveText("Consolidated");
    await expect(pill(page, "Leg Press")).toHaveText("Eased back");
    await expect(pill(page, "Leg Curl")).toHaveCount(0);                                            // no target, nothing logged
    await expect(page.locator(`[id^="ex-${D}-"]`).filter({ hasText: FORWARD })).toHaveCount(0);
    if (path === "Silver") await page.screenshot({ path: "test-results/v21400-shots/before-logging-360.png", clip: { x: 0, y: 0, width: 360, height: 640 } });
    expect(errors).toEqual([]);
  });
}

test("after logging the pill compares what was logged with last session; skipped shows Skipped; the Progression choice is still saved", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  const up = W(wk); up.prog.push(E(wk, 70, 14));
  const same = W(wk, { name: "Seated Calf Raise" }); same.prog.push(E(wk, 70, 12));
  const down = W(wk, { name: "Leg Press" }); down.prog.push(E(wk, 70, 10));
  const sk = W(wk, { name: "Leg Curl" }); sk.prog.push({ wk, w: "", r: "", skipped: true });
  await seed(page, [up, same, down, sk]);
  await expect(pill(page)).toHaveText("Moved up");
  await expect(pill(page, "Seated Calf Raise")).toHaveText("Consolidated");
  await expect(pill(page, "Leg Press")).toHaveText("Eased back");
  await expect(card(page, "Leg Curl").getByTestId("ex-skipped-pill")).toHaveText("Skipped");
  await expect(pill(page, "Leg Curl")).toHaveCount(0);
  await expect(page.locator(`[id^="ex-${D}-"]`).filter({ hasText: FORWARD })).toHaveCount(0);
  await page.screenshot({ path: "test-results/v21400-shots/after-logging-360.png", clip: { x: 0, y: 0, width: 360, height: 640 } });
  // the Progression choice on the Log form is still saved (for the Companion)
  const s = (await get("dashboard:data")).jc.exercises[D][0];
  expect(s.status).toBe("move up");
  expect(errors).toEqual([]);
});

test("future weeks: no pills; past weeks: that week's own pill (vs the week before); the Progress panel has no forward pill", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  await seed(page, [W(wk, { next: T("72.5", "12", "Companion", wk), prog: [E(wk - 3, 65, 12), E(wk - 2, 67.5, 12), E(wk - 1, 67.5, 10)] })]);
  await expect(pill(page)).toHaveText("Moved up");
  await next(page); await expect(pill(page)).toHaveCount(0);
  await next(page); await expect(pill(page)).toHaveCount(0);
  await prev(page, 3);                                                                              // wk-1: 67.5 × 10 vs wk-2 67.5 × 12
  await expect(pill(page)).toHaveText("Eased back");
  await prev(page);                                                                                 // wk-2: 67.5 vs 65 → heavier
  await expect(pill(page)).toHaveText("Moved up");
  await next(page, 2);
  await page.getByRole("button", { name: /progress$/ }).first().click();
  await expect(page.getByTestId("ex-progress-panel")).toBeVisible();
  await expect(page.getByTestId("ex-progress-panel").getByText(FORWARD)).toHaveCount(0);
  expect(errors).toEqual([]);
});
