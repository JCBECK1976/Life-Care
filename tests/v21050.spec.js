import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
// v2.148.1: the target was set during last week's session (a fixed date aged out on 20 Dec 2026: it fell before the last logged week).
const LAST_WEEK = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);

// v2.105.0 (E1, Architect 7 Dec 14:50, a repeat bug): the Companion's target must reach the Log pre-fill, and a target the
// PERSON set must win over the Companion's (card AND pre-fill).
//  - Becks' Tricep Pushdown: "Set for this session 10×3 (Companion)" but the Log pre-filled last session 25×8. Root cause:
//    switching person inside the Log form filled the other person from their LAST ENTRY and never read their target.
//  - Companion targets often have reps only: pre-fill = the target's reps × last session's weight, per set.
//  - JC: note "Wk21: next session 77kg · 10×3 (set by you)" while the card said "12×3 (set by Your Companion)". Root cause:
//    accepting a Companion recommendation overwrote ex.next even after the person had set their own; only the note was
//    left. Their note is read back as the target (until a later session is logged) and accepting never overwrites it.
const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const get = async (k) => { const v = await (await fetch(KEY(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(KEY(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const TODAY = DAYS[new Date().getDay()];
async function weekNow(page) { return page.evaluate(async () => { const u = await import("/Life-Care/src/lib/utils.js"); return u.calcWeek(window._lcData.config.trainingStart); }); }
async function seed(page, jcEx, becksEx) {
  const dash = await get("dashboard:data");
  dash.jc.exercises[TODAY] = [jcEx];
  if (becksEx) dash.becks.exercises[TODAY] = [becksEx];
  await put("dashboard:data", dash);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Exercise");
}
const sets = async (page) => page.locator('[data-testid="log-sets"] input[type="number"]').evaluateAll((els) => els.map((e) => e.value));
const openLog = (page) => page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
const LAST = (wk) => [{ wk: wk - 1, sets: [{ w: "25", r: "8" }, { w: "25", r: "8" }, { w: "22.5", r: "8" }], w: "25kg", r: "8,8,8" }];
const base = (wk, extra) => Object.assign({ name: "Tricep Pushdown", exType: "weights", status: "consolidating", current: "25kg", reps: "8x3", sets: 3, prog: LAST(wk) }, extra);

test("Companion target with reps only: the Log pre-fills the target's reps × LAST SESSION'S weight for each set", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page); const wk = await weekNow(page);
  await seed(page, base(wk, { next: { m1: "", m2: "10", source: "Companion", setAt: LAST_WEEK } }));
  await openLog(page);
  expect(await sets(page)).toEqual(["25", "10", "25", "10", "22.5", "10"]);
  await page.getByTestId("log-for").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/v21050-shots/e1-reps-only-log-360.png" });
  expect(errors).toEqual([]);
});

test("Companion target with weight and reps: both are pre-filled", async ({ page }) => {
  await openApp(page); const wk = await weekNow(page);
  await seed(page, base(wk, { next: { m1: "27.5", m2: "10", source: "Companion", setAt: LAST_WEEK } }));
  await openLog(page);
  expect(await sets(page)).toEqual(["27.5", "10", "27.5", "10", "27.5", "10"]);
});

test("Becks' case: switching person in the Log form pre-fills HER target (10×3), not her last session (25×8)", async ({ page }) => {
  await openApp(page); const wk = await weekNow(page);
  await seed(page, base(wk, {}), base(wk, { next: { m1: "", m2: "10", source: "Companion", setAt: LAST_WEEK } }));
  await openLog(page);
  await page.getByTestId("log-person-tabs").getByRole("button", { name: "Becks", exact: true }).click();
  await expect(page.getByTestId("log-for")).toHaveText("Logging for Becks");
  expect(await sets(page)).toEqual(["25", "10", "25", "10", "22.5", "10"]);
});

test("a target the person set wins over the Companion's: card and pre-fill (their note, after the Companion overwrote it)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page); const wk = await weekNow(page);
  await seed(page, base(wk, { next: { m1: "", m2: "12", source: "Companion", setAt: LAST_WEEK }, notes: "Wk" + (wk - 1) + ": next session 77kg · 10×3 (set by you)" }));
  await expect(page.getByTestId("ex-headline").first()).toContainText("77kg × 10 × 3");
  await openLog(page);
  await expect(page.getByTestId("log-set-line")).toHaveText("Set for this session: 77kg × 10 × 3"); // v2.108.0 (X2): no "(set by …)" on the Log form either
  expect(await sets(page)).toEqual(["77", "10", "77", "10", "77", "10"]);
  await page.getByTestId("log-for").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/v21050-shots/e1-user-target-log-360.png" });
});

test("legacy: a note-only target the person set (no stored target) is the target", async ({ page }) => {
  await openApp(page); const wk = await weekNow(page);
  await seed(page, base(wk, { notes: "Wk" + (wk - 1) + ": next session 30kg · 9×3 (set by you)" }));
  await expect(page.getByTestId("ex-headline").first()).toContainText("30kg × 9 × 3");
  await openLog(page);
  expect(await sets(page)).toEqual(["30", "9", "30", "9", "30", "9"]);
});

test("the rules: a person's target stays until a later session is logged; accepting the Companion never overwrites it", async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(async () => {
    const T = await import("/Life-Care/src/lib/nextTarget.js");
    const ex = (prog, extra) => Object.assign({ name: "X", exType: "weights", current: "25kg", reps: "8x3", sets: 3, prog }, extra);
    const pending = ex([{ wk: 20, w: "25kg", r: "8x3" }], { next: { m1: "77", m2: "10", source: "set by you", setAt: "2026-12-01", setWk: 21 } });
    const used = ex([{ wk: 20, w: "25kg", r: "8x3" }, { wk: 22, w: "77kg", r: "10x3" }], { next: { m1: "77", m2: "10", source: "set by you", setAt: "2026-12-01", setWk: 21 } });
    const staleNote = ex([{ wk: 22, w: "25kg", r: "8x3" }], { next: { m1: "", m2: "12", source: "Companion", setAt: "Wk22" },   /* v2.135.0: set in week 22 after its log → for week 23 */ notes: "Wk21: next session 77kg · 10×3 (set by you)" });
    return {
      pending: T.userTargetPending(pending), used: T.userTargetPending(used),
      stale: T.nextTarget(staleNote), head: T.parseHeadline("Plate 8 · 12×3"), cardio: T.parseHeadline("30 min · 5 km"),
    };
  });
  expect(r.pending).toBe(true);                                         // set in Wk21, last log Wk20 → still for the coming session
  expect(r.used).toBe(false);                                           // Wk22 logged after it → the Companion may set the next one
  expect(r.stale).toMatchObject({ m2: "12", source: "Companion" });     // an old note (before the last log) doesn't win
  expect(r.head).toEqual({ m1: "8", m2: "12" });
  expect(r.cardio).toEqual({ m1: "30", m2: "5" });
});
