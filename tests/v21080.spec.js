import { test, expect } from "@playwright/test";
import { Z6 } from "./z6-tokens.js";
import { openApp, tab } from "./helpers.js";
const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);   // fixtures relative to today (fixed dates went stale as weeks passed)

// v2.108.0 (Architect 7 Dec 21:35, batch 2 — JC's test of beta v2.107.0):
//  X1 — Accept on a Companion exercise recommendation saves what is in its "Set my next session" box as the next target
//       (set by Your Companion), with no separate Set. The box starts on the Companion's numbers (the person's own pending
//       target still wins). Edit before Accept → the edited numbers; clear it → no target ("Nothing set" → last session).
//       Undo still reverts both the recommendation and the exercise.
//  X2 — no "(set by …)" anywhere: the Log form's yellow box says "Set for this session: 42kg × 11 × 3" on one line.
//  X3 — the amber "✏️ Editing this week's log (week N)" goes at the very TOP, above "Logging for <name>".
//  X4 — "Cancel Edit — Log New Instead" is a grey button (My Eating's Cancel/Re-check colours) sized like the card's Log button.
const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const get = async (k) => { const v = await (await fetch(KEY(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(KEY(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const D = DAYS[new Date().getDay()];
async function weekNow(page) { return page.evaluate(async () => { const u = await import("/Life-Care/src/lib/utils.js"); return u.calcWeek(window._lcData.config.trainingStart); }); }
const PRESS = (wk, extra) => Object.assign({ name: "Chest Press", exType: "weights", status: "consolidating", current: "29kg", reps: "12x3", sets: 3,
  prog: [{ wk: wk - 1, sets: [{ w: "29", r: "12" }, { w: "29", r: "12" }, { w: "29", r: "12" }], w: "29kg", r: "12,12,12" }] }, extra);
const REC = { name: "Chest Press", verdict: "Strong session.", icon: "star", newStatus: "ready to move", recommendation: "Move up to 31kg for 10 reps", targetWeight: "31kg", targetReps: "10" };
async function seedFb(page, ex) {
  const wk = await weekNow(page);
  await put("session_feedback_all", { ["jc_" + D]: { summary: "Good", nextSession: "", exercises: [REC], _feedbackWeek: 0, _generatedAt: "now" } });
  const dash = await get("dashboard:data"); dash.jc.exercises[D] = [ex(wk)]; await put("dashboard:data", dash);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Exercise");
  await page.getByRole("button", { name: "▼ Show Feedback" }).first().click();
  await page.getByRole("button", { name: /Exercise Feedback & Recommendations/ }).click();
  return wk;
}
const m1 = (page) => page.locator('[id^="set-next-m1-0-"]');
const m2 = (page) => page.locator('[id^="set-next-m2-0-"]');
const stored = async () => (await get("dashboard:data")).jc.exercises[D][0];
const sets = async (page) => page.locator('[data-testid="log-sets"] input[type="number"]').evaluateAll((els) => els.map((e) => e.value));
const openLog = (page) => page.getByRole("button", { name: "📋 Log", exact: true }).first().click();

test("X1: Accept with the box untouched saves the Companion's numbers as the next target — card and Log pre-fill", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  await seedFb(page, (wk) => PRESS(wk));
  await expect(m1(page)).toHaveValue("31"); await expect(m2(page)).toHaveValue("10");      // the box starts on the Companion's numbers
  await page.locator('[id^="rec-0-"]').screenshot({ path: "test-results/v21080-shots/x1-box-before-accept-360.png" });
  await page.getByTestId("rec-accept").click();
  await expect.poll(async () => (await stored()).next).toMatchObject({ m1: "31", m2: "10", source: "Companion" });
  await expect(page.getByTestId("set-next-done")).toHaveCount(0);                            // no separate Set step
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Set for this session: 31kg × 10 × 3");
  await openLog(page);
  expect(await sets(page)).toEqual(["31", "10", "31", "10", "31", "10"]);
  expect(errors).toEqual([]);
});

test("X1: Accept with the box edited saves the edited numbers (set by Your Companion)", async ({ page }) => {
  await openApp(page);
  await seedFb(page, (wk) => PRESS(wk));
  await m1(page).fill("30"); await m2(page).fill("11");
  await page.getByTestId("rec-accept").click();
  await expect.poll(async () => (await stored()).next).toMatchObject({ m1: "30", m2: "11", source: "Companion" });
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Set for this session: 30kg × 11 × 3");
});

test("X1: Accept with the box cleared saves no target — 'Nothing set', the Log pre-fills last session; Undo reverts both", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  const before = { m1: "", m2: "13", source: "Companion", setAt: daysAgo(14) };
  await seedFb(page, (wk) => PRESS(wk, { next: before }));
  await m1(page).fill(""); await m2(page).fill("");
  await page.getByTestId("rec-accept").click();
  await expect.poll(async () => (await stored()).status).toBe("move up");
  expect((await stored()).next).toBeUndefined();
  await expect(page.getByTestId("ex-headline").first()).toHaveText(/^Last session \(week \d+\): 29kg × 12 × 3$/);   // v2.135.0 (JC's rule 1): no target → only the last session
  await openLog(page);
  expect(await sets(page)).toEqual(["29", "12", "29", "12", "29", "12"]);
  await page.getByRole("button", { name: "📋 Log", exact: true }).first().click();           // close the form again
  await page.getByTestId("rec-undo").click();
  await expect.poll(async () => (await stored()).next).toEqual(before);                      // the exercise as it was
  expect((await stored()).status).toBe("consolidating");
  await expect(page.getByTestId("rec-accept")).toBeVisible();     // the recommendation undecided again
  expect(errors).toEqual([]);
});

test("X1: the person's own pending target still wins — the box starts on it and an untouched Accept keeps it", async ({ page }) => {
  await openApp(page);
  const wk = await weekNow(page);
  const mine = { m1: "27.5", m2: "12", source: "set by you", setAt: daysAgo(7), setWk: wk - 1 };
  await seedFb(page, (w) => PRESS(w, { next: mine }));
  await expect(m1(page)).toHaveValue("27.5"); await expect(m2(page)).toHaveValue("12");
  await page.getByTestId("rec-accept").click();
  await expect.poll(async () => (await stored()).status).toBe("move up");
  expect((await stored()).next).toMatchObject({ m1: "27.5", m2: "12", source: "set by you" });
});

test("X2: the Log form's yellow box has no '(set by …)' and fits on one line at 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page);
  const wk = await weekNow(page);
  const dash = await get("dashboard:data");
  dash.jc.exercises[D] = [PRESS(wk, { next: { m1: "42", m2: "11", source: "set by you", setAt: daysAgo(7), setWk: wk - 1 } })];
  await put("dashboard:data", dash);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Exercise");
  await openLog(page);
  const line = page.getByTestId("log-set-line");
  await expect(line).toHaveText("Set for this session: 42kg × 11 × 3");
  const lh = await line.evaluate((e) => [e.getBoundingClientRect().height, parseFloat(getComputedStyle(e).lineHeight)]);
  expect(lh[0]).toBeLessThan(lh[1] * 1.5);                                                    // one line, not two
  await page.getByTestId("log-target-box").screenshot({ path: "test-results/v21080-shots/x2-log-box-360.png" });
});

test("X3 + X4: editing — the amber box at the very top, then Logging for, Log:, the yellow box; Cancel Edit is a small grey button", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  const wk = await weekNow(page);
  const ex = PRESS(wk);
  ex.prog.push({ wk, sets: [{ w: "29", r: "11" }, { w: "29", r: "11" }, { w: "29", r: "10" }], w: "29kg", r: "11,11,10" });
  const dash = await get("dashboard:data"); dash.jc.exercises[D] = [ex]; await put("dashboard:data", dash);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Exercise");
  await openLog(page);
  await expect(page.getByTestId("log-editing")).toHaveText("✏️ Editing this week's log (week " + wk + ")");
  const r = await page.evaluate(() => { const o = {}; for (const id of ["log-editing", "log-for", "log-title", "log-target-box"]) { const b = document.querySelector('[data-testid="' + id + '"]').getBoundingClientRect(); o[id] = { y: b.y, h: b.height }; } return o; });
  expect(r["log-editing"].y).toBeLessThan(r["log-for"].y);
  const gap = r["log-for"].y - (r["log-editing"].y + r["log-editing"].h);
  expect(gap).toBeGreaterThanOrEqual(4); expect(gap).toBeLessThanOrEqual(12);                // a small gap
  expect(r["log-for"].y).toBeLessThan(r["log-title"].y);
  expect(r["log-title"].y).toBeLessThan(r["log-target-box"].y);
  // X4: grey fill + grey border (My Eating's Cancel / Re-check), the card's Log button size, not full width
  const cancel = page.getByRole("button", { name: "Cancel Edit — Log New Instead" });
  const card = page.getByRole("button", { name: "📋 Log", exact: true }).first();
  const s = await cancel.evaluate((e) => { const c = getComputedStyle(e), b = e.getBoundingClientRect(), f = e.parentElement.getBoundingClientRect(); return { bg: c.backgroundColor, bd: c.borderTopColor, fs: c.fontSize, pad: c.paddingTop + " " + c.paddingLeft, h: b.height, w: b.width, fw: f.width }; });
  const c = await card.evaluate((e) => { const x = getComputedStyle(e); return { fs: x.fontSize, pad: x.paddingTop + " " + x.paddingLeft, h: e.getBoundingClientRect().height }; });
  expect([s.bg, s.bd]).toEqual([Z6.cancel.bg, Z6.cancel.border]);   // Z6: the cancel grey
  // Z9.4-3 (JC approved 29 Dec): the card's Progress/Log are 19 px (3 px top/bottom); Cancel Edit is not part of that change
  // and keeps its 4 px — so the font size and side padding match the card's Log, the top/bottom padding stays 4 px.
  expect([s.fs, s.pad.split(" ")[1]]).toEqual([c.fs, c.pad.split(" ")[1]]);
  expect(s.pad.split(" ")[0]).toBe("4px");
  expect(Math.abs(s.h - c.h)).toBeLessThanOrEqual(2);
  expect(s.w).toBeLessThan(s.fw * 0.8);
  await page.getByTestId("log-editing").scrollIntoViewIfNeeded();
  await page.getByTestId("log-editing").locator("xpath=..").screenshot({ path: "test-results/v21080-shots/x3-x4-log-editing-360.png" });
  expect(errors).toEqual([]);
});
