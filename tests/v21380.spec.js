import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { get, put, E, D, weekNow } from "./fbnext-helpers.js";

// v2.138.0 — N3 (Architect 17 Dec 08:20; JC on v2.136.0: wk26, 4 weeks ahead, still showed last session's yellow notes on every
// exercise). The last session's notes box shows on the card of the session straight after it (this week's card, or next week's
// once this week is logged) and nowhere further ahead. Past weeks show their OWN week's notes. Synthetic data only.
const NOTE = "only just managed last one";
const CALF = (wk, extra = {}) => ({ name: "Standing Calf Raise", exType: "weights", status: "consolidating", current: "70kg", reps: "12x3", sets: 3,
  notes: NOTE, prog: [{ ...E(wk - 2, 67.5, 12), note: "felt strong" }, { ...E(wk - 1, 70, 12), note: NOTE }], ...extra });
const reopen = async (page) => { await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 }); await tab(page, "My Exercise"); };
async function seed(page, list) { const d = await get("dashboard:data"); d.jc.exercises[D] = list; delete d.jc.weekPlans; await put("dashboard:data", d); await reopen(page); }
const notes = (page) => page.getByTestId("ex-notes");
const next = async (page, n = 1) => { for (let i = 0; i < n; i++) await page.getByRole("button", { name: "Next week" }).click(); };
const prev = async (page, n = 1) => { for (let i = 0; i < n; i++) await page.getByRole("button", { name: "Previous week" }).click(); };
const atWeek = (page, w) => expect(page.getByText("Week " + w, { exact: true }).first()).toBeVisible();

test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 800 }); });

test("N3: last logged wk-1 → this week's card shows its notes; next week and 4 weeks ahead show none", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  await seed(page, [CALF(wk)]);
  await expect(notes(page)).toContainText(NOTE);                                              // this week = the session after wk-1
  await next(page); await atWeek(page, wk + 1);
  await expect(notes(page)).toHaveCount(0);                                                   // N+2: none
  await next(page, 3); await atWeek(page, wk + 4);
  await expect(notes(page)).toHaveCount(0);                                                   // JC's wk26 case
  await page.screenshot({ path: "test-results/v21380-shots/future-4-ahead-no-notes-360.png", clip: { x: 0, y: 0, width: 360, height: 560 } });
  expect(errors).toEqual([]);
});

test("N3: this week logged with a note → next week shows it, the week after doesn't", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  const c = CALF(wk); c.prog.push({ ...E(wk, 72.5, 12), note: "arm pain" }); c.notes = "arm pain";
  await seed(page, [c]);
  await expect(notes(page)).toContainText("arm pain");                                         // this week's own session note
  await next(page); await atWeek(page, wk + 1);
  await expect(notes(page)).toContainText("arm pain");                                         // N+1 shows it
  await page.screenshot({ path: "test-results/v21380-shots/next-week-notes-360.png", clip: { x: 0, y: 0, width: 360, height: 560 } });
  await next(page); await atWeek(page, wk + 2);
  await expect(notes(page)).toHaveCount(0);                                                   // N+2 doesn't
  expect(errors).toEqual([]);
});

test("N3: past weeks show their own week's notes (or none)", async ({ page }) => {
  const { errors } = await openApp(page); const wk = await weekNow(page);
  const c = CALF(wk); c.prog.unshift(E(wk - 3, 65, 12));                                       // wk-3 has no note
  await seed(page, [c]);
  await prev(page); await atWeek(page, wk - 1);
  await expect(notes(page)).toContainText(NOTE);
  await prev(page); await atWeek(page, wk - 2);
  await expect(notes(page)).toContainText("felt strong");
  await expect(notes(page)).not.toContainText(NOTE);
  await prev(page); await atWeek(page, wk - 3);
  await expect(notes(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});
