import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { setLine, lastLine, entryText, repsList } from "../src/lib/sessionLines.js";
const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);   // fixtures relative to today (fixed dates went stale as weeks passed)

// v2.80.3 (F8, Architect 1 Dec 23:45, P1, repeated failure): the exercise CARD and the top of the LOG form always show BOTH
//   1. "Set for this session: <weight × reps × sets> (set by <name> / Your Companion)" — or "Nothing set for this session"
//   2. "Last session (week N): <what was logged>" — or "No previous session"
// Log pre-fills from the target if set, else last session (A3). Matrix: target set / not × last session yes / no ×
// legacy / new data, plus cardio. Synthetic data only; screenshots of the 4 states go to HANDOVER.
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
const sets = async (page) => page.locator('[data-testid="log-sets"] input[type="number"]').evaluateAll((els) => els.map((e) => e.value));

// The data, in both shapes. "legacy": string entries ("40kg", "12x3") and the older stored target (progressionValue);
// "new": per-set entries and the one-target object ex.next.
const PROG = {
  legacy: (wk) => [{ wk: wk - 2, w: "40kg", r: "12x3" }, { wk: wk - 1, w: "42kg", r: "12x3" }],
  new: (wk) => [{ wk: wk - 2, w: "40kg", r: "12x3" }, { wk: wk - 1, sets: [{ w: "42", r: "10" }, { w: "42", r: "10" }, { w: "42", r: "9" }], w: "42kg", r: "10,10,9" }],
};
const TARGET = {
  legacy: (wk) => ({ progressionValue: "45", progressionSetWk: wk - 1, reps: "12x3" }),
  new: (wk) => ({ next: { m1: "45", m2: "12", source: "Companion", setAt: daysAgo(14), forWk: wk } }),   // v2.135.0: a target for this week
};
const SET_TXT = { legacy: "Set for this session: 45kg × 12 × 3", new: "Set for this session: 45kg × 12 × 3" };   // v2.108.0 (X2): no "(set by …)" anywhere
const LAST_TXT = { legacy: (wk) => `Last session (week ${wk - 1}): 42kg × 12 × 3`, new: (wk) => `Last session (week ${wk - 1}): 42kg × 10, 10, 9` };
const FILL = { target: ["45", "12", "45", "12", "45", "12"], legacy: ["42", "12", "42", "12", "42", "12"], new: ["42", "10", "42", "10", "42", "9"] };

for (const shape of ["legacy", "new"]) for (const target of [true, false]) for (const last of [true, false]) {
  test(`${shape} data · target ${target ? "set" : "not set"} · last session ${last ? "yes" : "no"}: card and Log show BOTH lines; Log pre-fills ${target ? "the target" : last ? "last session" : "nothing"}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    const { errors } = await openApp(page); const wk = await weekNow(page);
    const ex = Object.assign({ name: "Seated Cable Row", exType: "weights", status: "consolidating", current: "42kg", reps: "12x3", sets: 3, prog: last ? PROG[shape](wk) : [] }, target ? TARGET[shape](wk) : {});
    await seed(page, ex);
    const lastTxt = last ? LAST_TXT[shape](wk) : "No previous session", setTxt = target ? SET_TXT[shape] : lastTxt;   // v2.135.0 (JC's rule 1): no target → only the last session
    await expect(page.getByTestId("ex-headline").first()).toHaveText(setTxt);
    if (target) await expect(page.getByTestId("ex-last").first()).toHaveText(lastTxt); else await expect(page.getByTestId("ex-last")).toHaveCount(0);
    const tag = `${shape}-${target ? "target" : "notarget"}-${last ? "last" : "nolast"}`;
    await page.getByTestId("ex-headline").first().locator("xpath=ancestor::*[starts-with(@id,'ex-')][1]").screenshot({ path: `test-results/v2803-shots/f8-card-${tag}.png` });
    await page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
    await expect(page.getByTestId("log-set-line")).toHaveText(setTxt);           // the top of the Log form
    if (target) await expect(page.getByTestId("log-last-line")).toHaveText(lastTxt); else await expect(page.getByTestId("log-last-line")).toHaveCount(0);
    const filled = await sets(page);
    if (target) expect(filled).toEqual(FILL.target);
    else if (last) expect(filled).toEqual(FILL[shape]);
    else expect(filled.every((v) => v === "")).toBe(true);
    if (shape === "new") await page.getByTestId("log-set-line").locator("xpath=..").screenshot({ path: `test-results/v2803-shots/f8-log-${tag}.png` });
    expect(errors).toEqual([]);
  });
}

test("cardio: the same two lines in min / km, on the card and in the Log", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  await seed(page, { name: "Treadmill Walk", exType: "cardio", current: "20", reps: "1.5", sets: 1, prog: [{ wk: wk - 1, w: "20", r: "1.5" }], next: { m1: "25", m2: "2", source: "set by you", setAt: daysAgo(14), forWk: wk } });   // v2.135.0: for this week
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Set for this session: 25 min · 2 km");   // v2.106.0 (E2): the card has no "(set by …)"
  await expect(page.getByTestId("ex-last").first()).toHaveText(`Last session (week ${wk - 1}): 20 min · 1.5 km`);
  await page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
  await expect(page.getByTestId("log-set-line")).toHaveText("Set for this session: 25 min · 2 km"); // v2.108.0 (X2): no "(set by …)" on the Log form either
  await expect(page.getByTestId("log-last-line")).toHaveText(`Last session (week ${wk - 1}): 20 min · 1.5 km`);
  expect(errors).toEqual([]);
});

test("unit: the line texts for every stored shape (pure)", () => {
  const w = { name: "Leg Press", exType: "weights", sets: 3 };
  expect(repsList("12x3")).toEqual([12, 12, 12]); expect(repsList("12×3")).toEqual([12, 12, 12]); expect(repsList("10,10,9")).toEqual([10, 10, 9]); expect(repsList("10/10/9")).toEqual([10, 10, 9]);
  expect(setLine(w, "JC")).toBe("Nothing set for this session");
  expect(setLine(Object.assign({ next: { m1: "45", m2: "", source: "set by you", forWk: 1 } }, w), "JC")).toBe("Set for this session: 45kg");   // v2.135.0: a target has the week it is for
  expect(setLine(Object.assign({ next: { m1: "", m2: "12", source: "Companion", forWk: 1 } }, w), "JC")).toBe("Set for this session: 12 × 3"); // v2.108.0 (X2): no "(set by …)" on the Log form either
  expect(lastLine(w, null)).toBe("No previous session");
  expect(lastLine(w, { wk: 19, sets: [{ w: "40", r: "10" }, { w: "42", r: "8" }], w: "40kg", r: "10,8" })).toBe("Last session (week 19): 40kg × 10, 42kg × 8");
  expect(entryText({ name: "Plank", exType: "timed_hold", sets: 3 }, { wk: 3, w: "", r: "30x3" })).toBe("30 s × 3");
});
