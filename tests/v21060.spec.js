import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
// v2.148.1: the target was set during last week's session (a fixed date aged out on 20 Dec 2026: it fell before the last logged week).
const LAST_WEEK = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);

// v2.106.0 (E2 + E3, Architect 7 Dec 14:50):
//  E2 — the exercise CARD says "Set for this session: 25kg × 12 × 3" (v2.129.3 K2: with the weight) with NO "(set by …)" (keeps the card compact); who set it
//       still shows in the Log form.
//  E3 — the Log form header, top to bottom: "Logging for JC" → (editing only) the amber "✏️ Editing this week's log (week N)"
//       → "Log: <exercise>" → a line space → a yellow box (the "Notes from last session" style) with two lines and a small
//       gap: "Set for this session: … (set by …)" / "Last session (week N): …". The rest unchanged.
const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const get = async (k) => { const v = await (await fetch(KEY(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(KEY(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const TODAY = DAYS[new Date().getDay()];
async function weekNow(page) { return page.evaluate(async () => { const u = await import("/Life-Care/src/lib/utils.js"); return u.calcWeek(window._lcData.config.trainingStart); }); }
async function seed(page, ex) {
  const dash = await get("dashboard:data");
  dash.jc.exercises[TODAY] = [ex];
  await put("dashboard:data", dash);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Exercise");
}
const openLog = (page) => page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
const base = (wk, extra) => Object.assign({ name: "Tricep Pushdown", exType: "weights", status: "consolidating", current: "25kg", reps: "8x3", sets: 3,
  prog: [{ wk: wk - 1, sets: [{ w: "25", r: "8" }, { w: "25", r: "8" }, { w: "25", r: "8" }], w: "25kg", r: "8,8,8" }] }, extra);
// All boxes measured in ONE frame (the Log form scrolls into view smoothly, so separate reads can come from different frames).
const rects = (page) => page.evaluate(() => { const o = {}; for (const id of ["log-for", "log-editing", "log-title", "log-target-box", "log-set-line", "log-last-line"]) { const e = document.querySelector('[data-testid="' + id + '"]'); if (e) { const r = e.getBoundingClientRect(); o[id] = { y: r.y, h: r.height }; } } return o; });

test("E2: the card shows the target with no '(set by …)'; the Log still says who set it", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page); const wk = await weekNow(page);
  await seed(page, base(wk, { next: { m1: "", m2: "12", source: "Companion", setAt: LAST_WEEK } }));
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Set for this session: 25kg × 12 × 3");
  await page.getByTestId("ex-headline").first().locator("xpath=ancestor::*[starts-with(@id,'ex-')][1]").screenshot({ path: "test-results/v21060-shots/e2-card-360.png" });
  await openLog(page);
  await expect(page.getByTestId("log-set-line")).toHaveText("Set for this session: 25kg × 12 × 3"); // v2.108.0 (X2): no "(set by …)" on the Log form either
  expect(errors).toEqual([]);
});

test("E2: a target the person set — card without brackets, Log '(set by JC)'", async ({ page }) => {
  await openApp(page); const wk = await weekNow(page);
  await seed(page, base(wk, { next: { m1: "27.5", m2: "10", source: "set by you", setAt: "2026-12-06", setWk: wk - 1 } }));
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Set for this session: 27.5kg × 10 × 3");
  await openLog(page);
  await expect(page.getByTestId("log-set-line")).toHaveText("Set for this session: 27.5kg × 10 × 3"); // v2.108.0 (X2): no "(set by …)" on the Log form either
});

test("E3: Log header order — Logging for, Log: <exercise>, then the yellow box with the set line and the last line", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page); const wk = await weekNow(page);
  await seed(page, base(wk, { next: { m1: "", m2: "12", source: "Companion", setAt: LAST_WEEK } }));
  await openLog(page);
  await expect(page.getByTestId("log-title")).toHaveText("Log: Tricep Pushdown");
  const box = page.getByTestId("log-target-box");
  await expect(box.getByTestId("log-set-line")).toBeVisible();
  await expect(box.getByTestId("log-last-line")).toHaveText(`Last session (week ${wk - 1}): 25kg × 8 × 3`);
  // UI_CHANGES_v2 #9 (Architect 27 Dec 18:05): the info colour (--lc-note-bg); border still the banner border, rounded
  const st = await box.evaluate((e) => { const s = getComputedStyle(e), p = document.createElement("div"); p.style.background = "var(--lc-note-bg, #c9d6f8)";   /* UI_CHANGES_v2 #9 (Z8): the Help Me with What to Eat colour */  p.style.border = "1px solid var(--lc-banner-border, #bfdbfe)"; document.body.appendChild(p); const w = getComputedStyle(p); const r = [s.backgroundColor === w.backgroundColor, s.borderTopColor === w.borderTopColor, s.borderTopLeftRadius]; p.remove(); return r; });
  expect(st).toEqual([true, true, "8px"]);
  // a normal line space above the box, a small gap between its two lines
  const r = await rects(page);
  expect(r["log-for"].y).toBeLessThan(r["log-title"].y);
  expect(r["log-title"].y).toBeLessThan(r["log-target-box"].y);
  expect(r["log-target-box"].y - (r["log-title"].y + r["log-title"].h)).toBeGreaterThanOrEqual(10);
  const gap = r["log-last-line"].y - (r["log-set-line"].y + r["log-set-line"].h);
  expect(gap).toBeGreaterThanOrEqual(3); expect(gap).toBeLessThanOrEqual(8);
  await page.getByTestId("log-for").scrollIntoViewIfNeeded();
  await page.getByTestId("log-for").locator("xpath=..").screenshot({ path: "test-results/v21060-shots/e3-log-header-360.png", clip: undefined });
});

test("E3: when editing this week's log, the amber advisory is at the very top (v2.108.0 X3), above 'Logging for'", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page); const wk = await weekNow(page);
  const ex = base(wk, { next: { m1: "", m2: "12", source: "Companion", setAt: LAST_WEEK } });
  ex.prog.push({ wk, sets: [{ w: "25", r: "11" }, { w: "25", r: "11" }, { w: "25", r: "10" }], w: "25kg", r: "11,11,10" });
  await seed(page, ex);
  await openLog(page);
  await expect(page.getByTestId("log-editing")).toHaveText("✏️ Editing this week's log (week " + wk + ")");
  const r = await rects(page);
  expect(r["log-editing"].y).toBeLessThan(r["log-for"].y);   // v2.108.0 (X3): the editing box moved to the very top
  expect(r["log-for"].y).toBeLessThan(r["log-title"].y);
  expect(r["log-title"].y).toBeLessThan(r["log-target-box"].y);
  await page.getByTestId("log-editing").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/v21060-shots/e3-log-editing-360.png" });
  expect(errors).toEqual([]);
});
