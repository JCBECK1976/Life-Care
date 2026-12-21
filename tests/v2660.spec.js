import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);   // fixtures relative to today (fixed dates went stale as weeks passed)

// v2.66.0 (Architect 28/30 Nov, A3): Card vs Log rules, as one matrix.
//  · no target → the card shows "Nothing set for this session" (v2.80.3 F8; no numbers); Log pre-fills LAST session, "[Name] to set this session's exercise data"
//  · target (set by the person or the Companion) → the card shows the target; Log pre-fills the TARGET, "[Name] set this session's data since the last session"
//  · this week already logged → Log opens that entry, "Editing this week's log (week N)"
// × weight-only / reps-only / both targets, plus mixed legacy + new data (older string entries next to per-set entries,
// older stored targets next to the new one-target object).
const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const get = async (k) => { const v = await (await fetch(KEY(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(KEY(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

async function weekNow(page) { return page.evaluate(async () => { const u = await import("/Life-Care/src/lib/utils.js"); return u.calcWeek(window._lcData.config.trainingStart); }); }
async function seed(page, ex) {
  const dash = await get("dashboard:data"); dash.jc.exercises[DAYS[new Date().getDay()]] = [ex]; await put("dashboard:data", dash);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Exercise");
}
async function openLog(page) {
  await page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
  await expect(page.getByTestId("log-set-line")).toBeVisible();
}
const sets = async (page) => page.locator('[data-testid="log-sets"] input[type="number"]').evaluateAll((els) => els.map((e) => e.value));

// last two weeks logged; the current week is filled in per case
const base = (wk, extra) => Object.assign({ name: "Seated Cable Row", exType: "weights", status: "consolidating", current: "42kg", reps: "12x3", sets: 3,
  prog: [{ wk: wk - 2, w: "40kg", r: "12x3" }, { wk: wk - 1, sets: [{ w: "42", r: "10" }, { w: "42", r: "10" }, { w: "42", r: "9" }], w: "42kg", r: "10,10,9" }] }, extra || {});
const NEXT = { weight: { m1: "45", m2: "" }, reps: { m1: "", m2: "12" }, both: { m1: "45", m2: "12" } };
const HEAD = { weight: "45kg", reps: "42kg × 12 × 3", both: "45kg × 12 × 3" };   // v2.129.3 (K2): a reps-only target shows the last logged weight (42 kg)   // v2.80.3 (F8): "Set for this session: … (set by …)"
const FILL = { weight: ["45", "10"], reps: ["42", "12"], both: ["45", "12"] };   // a blank measure → last session's

for (const who of ["set by you", "Companion"]) for (const kind of Object.keys(NEXT)) test(`target ${kind}, ${who}: card, Log pre-fill and line agree`, async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  await seed(page, base(wk, { status: "move up", next: Object.assign({ source: who, setAt: daysAgo(14), forWk: wk }, NEXT[kind])   /* v2.135.0: a target for this week */ }));
  const SET = "Set for this session: " + HEAD[kind] + " (set by " + (who === "Companion" ? "Your Companion" : "JC") + ")";
  await expect(page.getByTestId("ex-headline").first()).toHaveText(SET.replace(/ \(set by [^)]*\)$/, ""));   // v2.106.0 (E2): the card has no "(set by …)"
  await expect(page.getByText("Ready to Progress")).toHaveCount(0);   // v2.140.0 (N5): no forward pill (status "move up" is still stored)
  await openLog(page);
  await expect(page.getByTestId("log-set-line")).toHaveText(SET.replace(/ \(set by [^)]*\)$/, "")); // v2.108.0 (X2): no "(set by …)" on the Log form either
  expect((await sets(page)).slice(0, 2)).toEqual(FILL[kind]);
  await expect(page.getByTestId("log-editing")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("no target: the card shows only the last session (no target numbers); Log pre-fills last session per set", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  await seed(page, base(wk));
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Last session (week " + (wk - 1) + "): 42kg × 10, 10, 9");   // v2.135.0 (JC's rule, Architect 14 Dec 21:35): no target → only the last session
  await expect(page.getByTestId("ex-status")).toHaveCount(0);   // v2.140.0 (N5): no target and nothing logged → no pill
  await openLog(page);
  await expect(page.getByTestId("log-set-line")).toHaveText("Last session (week " + (wk - 1) + "): 42kg × 10, 10, 9");
  expect(await sets(page)).toEqual(["42", "10", "42", "10", "42", "9"]);
  expect(errors).toEqual([]);
});

for (const kind of ["none", "both"]) test(`already logged this week (target: ${kind}): Log opens that entry, clearly marked as editing`, async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  const ex = base(wk, kind === "both" ? { status: "move up", next: { m1: "45", m2: "12", source: "Companion", setAt: daysAgo(14) } } : {});
  ex.prog.push({ wk, sets: [{ w: "44", r: "11" }, { w: "44", r: "11" }, { w: "44", r: "10" }], w: "44kg", r: "11,11,10" });
  await seed(page, ex);
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Logged (week " + wk + "): 44kg × 11, 11, 10");   // v2.132.1 (L1): a logged week says what was logged
  await expect(page.getByTestId("ex-last")).toHaveCount(0);   // v2.135.0 (L1b): a logged week shows only what was logged
  //   // v2.106.0 (E2): the card has no "(set by …)". v2.129.2 (K1): a logged week with no target stored with it shows the target as the NEXT session
  await openLog(page);
  await expect(page.getByTestId("log-editing")).toHaveText("✏️ Editing this week's log (week " + wk + ")");
  expect(await sets(page)).toEqual(["44", "11", "44", "11", "44", "10"]);              // the logged entry, not a pre-fill
  await page.getByRole("button", { name: "Cancel Edit — Log New Instead" }).click();
  await expect(page.getByTestId("log-editing")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("mixed legacy + new data: an older typed target with no week no longer counts (v2.135.0); an app-worked target is ignored", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  // older: a target the person typed (_userOverride) next to string entries and a new per-set entry
  await seed(page, base(wk, { target: "46kg x 12x3", _userOverride: true }));
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Last session (week " + (wk - 1) + "): 42kg × 10, 10, 9");   // v2.135.0: a target counts only for the session it was set for; this one has no week → not carried forward
  await openLog(page);
  expect((await sets(page)).slice(0, 2)).toEqual(["42", "10"]);
  // older: an app-worked "next increment" target → no target
  await seed(page, base(wk, { status: "ready to move", target: "Next increment up from 42kg x 12x3", current: "Next increment up from 42kg" }));
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Last session (week " + (wk - 1) + "): 42kg × 10, 10, 9");   // v2.135.0 (JC's rule, Architect 14 Dec 21:35): no target → only the last session
  await expect(page.getByTestId("ex-set-next")).toBeVisible();
  await openLog(page);
  await expect(page.getByTestId("log-set-line")).toHaveText("Last session (week " + (wk - 1) + "): 42kg × 10, 10, 9");
  expect(await sets(page)).toEqual(["42", "10", "42", "10", "42", "9"]);
  // older: the v2.20 "Set" value (progressionValue + progressionSetWk)
  await seed(page, base(wk, { progressionValue: 44, progressionSetWk: wk - 1 }));
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Set for this session: 44kg × 12 × 3");   // v2.106.0 (E2): the card has no "(set by …)"
  expect(errors).toEqual([]);
});
