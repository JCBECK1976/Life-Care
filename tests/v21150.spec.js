import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.115.0 (F2, JC / Architect 10 Dec 13:10): on the card where you choose Portions and Confirm, a heart toggle
// "♡ Add to Favourites" / "♥ In Favourites" saves the LIST item as a favourite at once (1 portion), for Add and for Edit,
// with no trip into Update Eating Lists. Favourites stay per person (favourites:<person>).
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
const ITEM = { id: "t_f2", name: "Flapjack F2", jcKcal: 300, beckKcal: 300, protein: 4, fat: 14, satFat: 6, addedSugar: 18, carbs: 40, fibre: 3, salt: 0.2, rating: "AMBER" };
const RECHECKED = { isFood: true, name: "Flapjack F2", kcal: 360, protein: 5, fat: 17, satFat: 7, addedSugar: 22, carbs: 46, fibre: 3, salt: 0.3, change: "Bigger bar (90 g)", additives: ["E322"], additivesSource: "estimate" };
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
  await page.getByTestId("picker-sheet").getByText("Flapjack F2 (300 kcal)").first().click();
  return page.getByTestId("pick-confirm-form");
}

const favs = async () => (await get("favourites:jc")) || [];

test("Add: the card's ♡ Add to Favourites saves the list item at once; tapping again removes it; the picker shows the ♥", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const errors = await setUp(page);
  await put("favourites:jc", (await favs()).filter((x) => x !== ITEM.id));
  const f = await pickCard(page);
  const h = f.getByTestId("card-fav");
  await expect(h).toHaveText("Add♡"); await expect(h).toHaveAttribute("aria-pressed", "false");
  await h.click();
  await expect(h).toHaveText("Added♥"); await expect(h).toHaveAttribute("aria-pressed", "true");
  await expect.poll(favs).toContain(ITEM.id);
  await h.scrollIntoViewIfNeeded(); await f.screenshot({ path: "test-results/v21150-shots/add-card-fav-360.png" });
  await page.waitForTimeout(350);   // Z9-6: the button text now starts "Add", so the double-tap guard (tapGuard.js, 300 ms) applies; a second, separate tap
  await h.click();
  await expect(h).toHaveText("Add♡");
  await expect.poll(favs).not.toContain(ITEM.id);
  await page.waitForTimeout(350); await h.click(); await expect.poll(favs).toContain(ITEM.id);   // a separate tap (tapGuard)
  await f.getByTestId("pick-confirm").click();                                                        // still logs the meal
  await expect.poll(async () => (await childOf(week().today, "o1"))?.parentId).toBe(ITEM.id);
  expect(errors).toEqual([]);
});

test("Edit: the same heart on Edit Item shows the item's state and toggles it", async ({ page }) => {
  const w = week();
  await setUp(page, w.today);
  await put("favourites:jc", (await favs()).filter((x) => x !== ITEM.id));
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 }); await tab(page, "My Eating");
  await page.locator('[data-testid=picker-trigger]:has([data-testid=row-icon]:text-is("✎"))').first().click(); await page.getByTestId("act-edit").click();
  const f = page.getByTestId("pick-edit-form");
  await expect(f.getByTestId("card-fav")).toHaveText("Add♡"); await expect(f.getByTestId("card-fav")).toHaveAttribute("aria-label", "Add to Favourites");   // Z9-6
  await f.getByTestId("card-fav").click();
  await expect(f.getByTestId("card-fav")).toHaveText("Added♥"); await expect(f.getByTestId("card-fav")).toHaveAttribute("aria-label", "Added to Favourites");
  await expect.poll(favs).toContain(ITEM.id);
});
