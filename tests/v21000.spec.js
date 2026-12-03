import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.100.0 (K6, Architect 3 Dec 15:05; portion model: every list item = 1 portion, Portions is the only multiplier, and
// anything saved back to a list is stored PER 1 PORTION = the value ÷ the Portions chosen):
//  (a) an Additives count typed on a list pick SAVES TO THE LIST ITEM (source "user") — reverses K2 for additives only;
//  (b) after a Re-check, a tick "Also save to my list (per 1 portion)", unticked by default; ticked → Confirm also updates
//      the list item with the re-checked nutrition (and additives) ÷ Portions; no tick → the list is unchanged;
//      days already planned are never changed;
//  under the buttons: "Updated information only applies to this selection unless you tick 'Also save to my list'."
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const url = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json" + NS;
const get = async (k) => { const v = await (await fetch(url(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(url(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
function week() { const base = new Date(2026, 6, 19), now = new Date(); const ws = new Date(base); ws.setDate(ws.getDate() + Math.floor((now - base) / (7 * 864e5)) * 7);
  return { ws, key: "mealplan:" + ymd(ws) + ":jc", today: DAYS[now.getDay()], childKey: "eat_children:jc:" + ymd(ws), dateOf: (day) => { const d = new Date(ws); d.setDate(d.getDate() + DAYS.indexOf(day)); return ymd(d); } }; }
const childOf = async (day, slot) => { const w = week(); const doc = await get(w.childKey); return doc ? doc.children["c_" + w.dateOf(day) + "_" + slot] || null : null; };
const reply = (obj) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify(obj) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }) });
const NOTE = "Updated information only applies to this selection unless you tick 'Also save to my list'.";
const TICK = "Also save to my list (per 1 portion)";
const ITEM = { id: "t_k6", name: "Flapjack K6", jcKcal: 300, beckKcal: 300, protein: 4, fat: 14, satFat: 6, addedSugar: 18, carbs: 40, fibre: 3, salt: 0.2, rating: "AMBER" };
const RECHECKED = { isFood: true, name: "Flapjack K6", kcal: 360, protein: 5, fat: 17, satFat: 7, addedSugar: 22, carbs: 46, fibre: 3, salt: 0.3, change: "Bigger bar (90 g)", additives: ["E322"], additivesSource: "estimate" };
const item = async () => ((await get("custom_snacks")) || []).find((x) => x.id === ITEM.id);

async function setUp(page, otherDay) {
  const { errors } = await openApp(page);
  const w = week();
  await tab(page, "My Eating"); await page.waitForTimeout(500);
  await put("custom_snacks", [ITEM, ...((await get("custom_snacks")) || []).filter((x) => x.id !== ITEM.id)]);
  await put(w.key, otherDay ? { [otherDay]: { o1: ITEM.id } } : {});
  await page.waitForTimeout(300); await fetch(url(w.childKey), { method: "DELETE", headers: H });
  await page.route("https://api.anthropic.com/**", (r) => /from the person's list \(no photo\)/.test(r.request().postData() || "") ? r.fulfill(reply(RECHECKED)) : r.fallback());
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Eating");
  return errors;
}
async function pickCard(page) {
  await page.getByTestId("picker-trigger").filter({ hasText: /Add snack/ }).first().click();
  await page.getByTestId("picker-sheet").getByText("Flapjack K6 (300 kcal)").first().click();
  return page.getByTestId("pick-confirm-form");
}

test("(a) an Additives count typed on a list pick is saved to the list item (yours), and to this meal", async ({ page }) => {
  const errors = await setUp(page);
  const f = await pickCard(page);
  await f.getByTestId("add-box").fill("3");
  await expect(f.getByTestId("additives")).toHaveText("Add. 3 (yours)");
  await f.getByTestId("pick-confirm").click();
  await expect.poll(async () => (await item())?.additivesCount).toBe(3);
  expect((await item()).additivesSource).toBe("user");
  expect((await item()).jcKcal).toBe(300);                                                          // nothing else changed
  await expect.poll(async () => (await childOf(week().today, "o1"))?.snapshot?.additivesCount).toBe(3);
  expect(errors).toEqual([]);
});

test("(b) the tick appears only after a Re-check, unticked; the note says so; Portions 2 + tick → the list stores ONE portion (half)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const errors = await setUp(page);
  const f = await pickCard(page);
  await expect(f.getByTestId("card-note")).toHaveText(NOTE);
  await expect(f.getByLabel(TICK)).toHaveCount(0);                                                    // not before a Re-check
  await f.getByRole("button", { name: "↻ Re-check" }).click();
  await expect(f.getByTestId("pick-values")).toContainText("360 kcal");
  await expect(f.getByLabel(TICK)).not.toBeChecked();
  await f.getByTestId("snap-portions").getByRole("button", { name: "2", exact: true }).click();
  await expect(f.getByTestId("snap-qty-total")).toHaveText("= 720 kcal");
  await f.getByLabel(TICK).check();
  await f.screenshot({ path: "test-results/v21000-shots/k6-tick-360.png" });
  await f.getByTestId("pick-confirm").click();
  await expect.poll(async () => (await item())?.jcKcal).toBe(360);                                   // 720 ÷ 2
  expect(await item()).toMatchObject({ jcKcal: 360, beckKcal: 360, protein: 5, satFat: 7, addedSugar: 22, additivesSource: "estimate" });
  await expect.poll(async () => (await childOf(week().today, "o1"))?.nutrition?.kcal).toBe(720);     // this meal: 2 portions
  expect((await childOf(week().today, "o1")).parentId).toBe(ITEM.id);                                // still from the list
  expect(errors).toEqual([]);
});

test("(b) no tick → the list item is unchanged (this meal only)", async ({ page }) => {
  await setUp(page);
  const f = await pickCard(page);
  await f.getByRole("button", { name: "↻ Re-check" }).click();
  await expect(f.getByTestId("pick-values")).toContainText("360 kcal");
  await f.getByTestId("pick-confirm").click();
  await expect.poll(async () => (await childOf(week().today, "o1"))?.nutrition?.kcal).toBe(360);
  expect(await item()).toMatchObject(ITEM);
});

test("(b) past days are unchanged when the tick saves to the list", async ({ page }) => {
  const other = week().today === "monday" ? "tuesday" : "monday";
  await setUp(page, other);
  await expect.poll(async () => (await childOf(other, "o1"))?.nutrition?.kcal).toBe(300);
  const f = await pickCard(page);
  await f.getByRole("button", { name: "↻ Re-check" }).click();
  await f.getByLabel(TICK).check();
  await f.getByTestId("pick-confirm").click();
  await expect.poll(async () => (await item())?.jcKcal).toBe(360);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Eating"); await page.waitForTimeout(1000);
  expect((await childOf(other, "o1")).nutrition.kcal).toBe(300);                                     // the day already planned keeps its values
});

test("(b) Edit Item on a list row: Re-check → the same tick; ticked Save updates the list per 1 portion", async ({ page }) => {
  await setUp(page);
  let f = await pickCard(page);
  await f.getByTestId("pick-confirm").click();
  await page.getByTestId("picker-trigger").filter({ hasText: ITEM.name }).first().click();
  await page.getByTestId("act-edit").click();
  f = page.getByTestId("pick-edit-form");
  await expect(f.getByTestId("card-note")).toHaveText(NOTE);
  await f.getByRole("button", { name: "↻ Re-check" }).click();
  await f.getByTestId("snap-portions").getByRole("button", { name: "2", exact: true }).click();
  await f.getByLabel(TICK).check();
  await f.getByRole("button", { name: "Save", exact: true }).click();
  await expect.poll(async () => (await item())?.jcKcal).toBe(360);
  await expect.poll(async () => (await childOf(week().today, "o1"))?.nutrition?.kcal).toBe(720);
});
