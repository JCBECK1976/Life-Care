import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { currentWeek } from "../scripts/make-fixture.mjs";
import { skipEntry } from "../src/lib/exerciseWhy.js";

// v2.129.1 (Architect 13 Dec 22:00, K5): "Skipped this session" is saved exactly as shown on ANY Save/Update — a new log,
// an edit (tick → Update), an edit (untick → Update), and per person on the Log form's person tabs. The form shows what
// is stored when it opens. Each case is read back after a reload. Synthetic data only.
const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const get = async (k) => { const v = await (await fetch(KEY(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(KEY(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const CW = currentWeek();
const D = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][new Date().getDay()];
const PRESS = (prog) => ({ name: "Chest Press", exType: "weights", status: "consolidating", current: "29kg", reps: "10x3", sets: 3,
  prog: prog || [{ wk: CW - 2, w: "27kg", r: "15x3", goodForm: "good", fullRange: "good" }, { wk: CW - 1, w: "29kg", r: "10x3", goodForm: "good", fullRange: "good" }] });
const LOGGED = { wk: CW, w: "29kg", r: "11x3", sets: [{ w: "29", r: "11" }, { w: "29", r: "11" }, { w: "29", r: "11" }], goodForm: "good", fullRange: "good" };
async function seed(page, jc, becks) {
  const dash = await get("dashboard:data"); dash.jc.exercises[D] = [jc]; if (becks) dash.becks.exercises[D] = [becks]; await put("dashboard:data", dash);
  await reopen(page);
}
async function reopen(page) {
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Exercise");
}
const entry = async (who, wk) => (await get("dashboard:data"))[who].exercises[D][0].prog.find((e) => e.wk === wk);
const openLog = (page) => page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
const box = (page) => page.getByTestId("log-skipped").locator("input");
const good = async (page) => { for (const b of await page.getByRole("button", { name: "Good", exact: true }).all()) await b.click(); };
const shot = (page, n) => page.screenshot({ path: "test-results/v21291-shots/" + n + ".png" });

test.beforeEach(async ({ page }) => { page.on("dialog", (d) => d.accept()); await page.setViewportSize({ width: 360, height: 800 }); });

test("new log ticked Skipped → Save: stored skipped; after a reload the card says Skipped and the form opens ticked", async ({ page }) => {
  await openApp(page); await seed(page, PRESS());
  await openLog(page); await box(page).check();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect.poll(() => entry("jc", CW)).toMatchObject({ skipped: true });
  await reopen(page);
  await expect(page.getByTestId("ex-skipped-pill").first()).toBeVisible();
  await openLog(page);
  await expect(box(page)).toBeChecked();
  await page.getByTestId("log-skipped").scrollIntoViewIfNeeded(); await shot(page, "reopened-ticked");
});

test("edit a logged week → tick Skipped → Update: stored skipped, still ticked after a reload", async ({ page }) => {
  await openApp(page); await seed(page, PRESS([...PRESS().prog, LOGGED]));
  await openLog(page);
  await expect(page.getByRole("button", { name: "Update", exact: true })).toBeVisible();
  await box(page).check();
  await page.getByRole("button", { name: "Update", exact: true }).click();
  await expect.poll(() => entry("jc", CW)).toMatchObject({ skipped: true });
  await reopen(page);
  await expect(page.getByTestId("ex-skipped-pill").first()).toBeVisible();
  await openLog(page);
  await expect(box(page)).toBeChecked();
});

test("edit a skipped week → untick → Save: the week is logged and no longer skipped, after a reload too", async ({ page }) => {
  await openApp(page); await seed(page, PRESS([...PRESS().prog, skipEntry({ sets: 3 }, CW, "tired")]));
  await openLog(page);
  await expect(box(page)).toBeChecked();
  await box(page).uncheck();
  await page.locator('input[placeholder="Weight"]').first().fill("29");
  await good(page);
  await page.getByTestId("log-actions").getByRole("button").first().click();
  await expect.poll(async () => { const e = await entry("jc", CW); return e && !e.skipped && e.w; }).toBe("29kg");
  await reopen(page);
  await expect(page.getByTestId("ex-skipped-pill")).toHaveCount(0);
  await openLog(page);
  await expect(box(page)).not.toBeChecked();
  await shot(page, "unticked-logged");
});

test("Edit Previous Entry → tick Skipped → Update: that previous week is stored skipped (not the current week)", async ({ page }) => {
  await openApp(page);
  // previous logged week CW-1, then tick Skipped on it via Edit Previous Entry
  await seed(page, PRESS());
  await openLog(page);
  await page.getByRole("button", { name: "Edit Previous Entry" }).click();
  await expect(box(page)).not.toBeChecked();
  await box(page).check();
  await page.getByRole("button", { name: "Update", exact: true }).click();
  await expect.poll(() => entry("jc", CW - 1)).toMatchObject({ skipped: true });
  expect(await entry("jc", CW)).toBeUndefined();
});

test("person tabs on the Log form: each person's Skipped box is their own and is saved for them", async ({ page }) => {
  await openApp(page); await seed(page, PRESS(), PRESS());
  await openLog(page);
  const tabs = page.getByTestId("log-person-tabs");
  await tabs.getByRole("button", { name: "Becks", exact: true }).click();
  await expect(box(page)).not.toBeChecked();
  await box(page).check();
  await tabs.getByRole("button", { name: "JC", exact: true }).click();
  await expect(box(page)).not.toBeChecked();   // JC's own box
  await good(page);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect.poll(() => entry("becks", CW)).toMatchObject({ skipped: true });
  const jc = await entry("jc", CW);
  expect(jc && !jc.skipped && jc.goodForm).toBe("good");
});
