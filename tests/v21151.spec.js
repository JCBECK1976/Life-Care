import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.115.1 (F3, JC / Architect 10 Dec 13:10): building a meal, the screen jumped after each add (the added row was scrolled
// to the middle). Now the row you added from stays where it was on the screen, so the next empty row is right below it.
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
const ITEM = { id: "t_f3", name: "Flapjack F3", jcKcal: 300, beckKcal: 300, protein: 4, fat: 14, satFat: 6, addedSugar: 18, carbs: 40, fibre: 3, salt: 0.2, rating: "AMBER" };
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
  await page.getByTestId("picker-sheet").getByText("Flapjack F3 (300 kcal)").first().click();
  return page.getByTestId("pick-confirm-form");
}


test("4 adds in a row on a phone: each added row stays at the same place on the screen (no jump)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const errors = await setUp(page);
  const moved = [];
  for (let i = 0; i < 4; i++) {
    const t = page.getByTestId("picker-trigger").filter({ hasText: /Add snack/ }).first();
    await t.scrollIntoViewIfNeeded();
    // as a person would: the row where they happen to see it, near the top of the screen (not already centred)
    await t.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 150));
    const idx = await t.evaluate((el) => [...document.querySelectorAll('[data-testid="picker-trigger"]')].indexOf(el));
    const before = await t.evaluate((el) => el.getBoundingClientRect().top);
    await t.click();
    await page.getByTestId("picker-sheet").getByText("Flapjack F3 (300 kcal)").first().click();
    await page.getByTestId("pick-confirm-form").getByTestId("pick-confirm").click();
    await expect(page.getByTestId("picker-sheet")).toHaveCount(0);
    await page.waitForTimeout(700);                                                                  // the after-add scroll runs at 250 ms
    const after = await page.getByTestId("picker-trigger").nth(idx).evaluate((el) => el.getBoundingClientRect().top);
    moved.push(Math.round(after - before));
  }
  expect(moved.every((d) => Math.abs(d) <= 2), "screen position change per add: " + moved.join(", ")).toBe(true);
  await page.screenshot({ path: "test-results/v21151-shots/after-4-adds-360.png" });
  expect(errors).toEqual([]);
});
