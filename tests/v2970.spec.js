import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.97.0 (K1, Architect 3 Dec 10:45): editing an existing meal row uses the SAME shared confirm card, in the SAME slot
// above the list (I1), pre-filled with the row's current values (its portion and its own values). Save / Remove / Cancel
// stay. The search box and the list stay visible, so tapping a list item swaps the row to that item.
// JC's case: Change dinner → a jacket potato from Snap → Edit Item showed a separate "EDITING" page with no list.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const url = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json" + NS;
const getKey = async (k) => { const v = await (await fetch(url(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const setKey = (k, obj) => fetch(url(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(obj)) });
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
function thisWeek() { const base = new Date(2026, 6, 19), now = new Date(); const ws = new Date(base); ws.setDate(ws.getDate() + Math.floor((now - base) / (7 * 864e5)) * 7); return { key: "mealplan:" + ymd(ws) + ":jc", today: DAYS[now.getDay()], childKey: "eat_children:jc:" + ymd(ws), date: ymd(now) }; }
async function childOf(slot) { const w = thisWeek(); const doc = await getKey(w.childKey); return doc ? doc.children["c_" + w.date + "_" + slot] || null : null; }
const reply = (obj) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify(obj) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }) });
const LABEL = "Enter any differences in weight or information";
const NOTE = "Updated information only applies to this selection unless you tick 'Also save to my list'.";   // v2.100.0 (K6): a row from a list item
const POTATO = { id: "t_jacket", name: "Jacket Potato K1", jcKcal: 500, beckKcal: 450, protein: 12, fat: 8, satFat: 3, addedSugar: 0, carbs: 80, fibre: 8, salt: 0.5, rating: "GOOD" };
const FISH = { id: "t_fishk1", name: "Fish Pie K1", jcKcal: 550, beckKcal: 500, protein: 30, fat: 20, satFat: 8, addedSugar: 1, carbs: 50, fibre: 4, salt: 1.2, rating: "AMBER" };

/** Today's dinner = the jacket potato, photo-checked at 600 kcal a portion, eaten 1½ (JC's Snap case). */
async function setUp(page) {
  const { errors } = await openApp(page);
  const { key, today } = thisWeek();
  await tab(page, "My Eating"); await page.waitForTimeout(500);
  await setKey("custom_meals", [POTATO, FISH, ...((await getKey("custom_meals")) || []).filter((x) => ![POTATO.id, FISH.id].includes(x.id))]);
  await setKey(key, { [today]: { d: POTATO.id } });
  await setKey("portion_overrides:jc", { [today]: { d: { kcal: 600, protein: 14, fat: 10, satFat: 4, addedSugar: 0, carbs: 90, fibre: 9, salt: 0.6 } } });
  await page.waitForTimeout(300); await fetch(url(thisWeek().childKey), { method: "DELETE", headers: H });
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Eating");
  await expect.poll(async () => (await childOf("d"))?.portion?.values?.kcal).toBe(600);
  return errors;
}
const dinner = (page) => page.getByTestId("picker-trigger").filter({ hasText: POTATO.name }).first();
async function editItem(page) {
  await dinner(page).click();
  await page.getByTestId("act-edit").click();
  const card = page.getByTestId("pick-edit-form");
  await expect(card).toBeVisible();
  return card;
}

test("Edit Item: the same complete card, in the slot above the list, pre-filled with the row's values; the search and the list stay", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const errors = await setUp(page);
  const card = await editItem(page);
  const body = page.getByTestId("picker-body");
  await expect(body.getByTestId("pick-edit-form")).toBeVisible();                                    // in the picker body …
  const cardBox = await card.boundingBox(), listBox = await body.getByTestId("picker-results").boundingBox();
  expect(cardBox.y + cardBox.height).toBeLessThanOrEqual(listBox.y + 1);                            // … above the list
  await expect(page.getByLabel("Search items")).toBeVisible();
  await expect(page.getByTestId("picker-edit")).toHaveCount(0);                                      // no separate EDITING page
  await expect(page.getByTestId("slot-open-form")).toHaveCount(0);
  await expect(card.getByTestId("edit-values")).toContainText("600 kcal");                           // the row's own (photo) values
  await expect(card.locator("#edit-qty")).toHaveValue("1");
  await expect(card.getByTestId("snap-portions")).toBeVisible();
  await expect(card.getByTestId("additives-row")).toBeVisible();
  await expect(card.getByLabel(LABEL)).toBeVisible();
  await expect(card.getByTestId("card-note")).toHaveText(NOTE);
  for (const b of ["Save", "↻ Re-check", "Cancel"]) await expect(card.getByRole("button", { name: b, exact: true })).toBeVisible();
  await expect(card.getByRole("button", { name: /Remove/ })).toBeVisible();
  for (const b of await card.getByTestId("snap-actions").getByRole("button").all()) { const r = await b.boundingBox(); expect(r.x + r.width).toBeLessThanOrEqual(360); }
  await page.screenshot({ path: "test-results/v2970-shots/k1-edit-card-360.png" });
  expect(errors).toEqual([]);
});

test("Edit Item → tap another list item: the card swaps to that item; Confirm swaps the row", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await setUp(page);
  await editItem(page);
  await page.getByTestId("picker-results").getByRole("option", { name: new RegExp("^" + FISH.name) }).dispatchEvent("mousedown");
  await expect(page.getByTestId("pick-edit-form")).toHaveCount(0);
  const pick = page.getByTestId("pick-confirm-form");
  await expect(pick).toContainText(FISH.name);
  await page.screenshot({ path: "test-results/v2970-shots/k1-swap-360.png" });
  await pick.getByTestId("pick-confirm").click();
  await expect(page.getByTestId("picker-trigger").filter({ hasText: FISH.name })).toHaveCount(1);
  await expect.poll(async () => (await childOf("d"))?.parentId).toBe(FISH.id);
});

test("Save: portion 1½ scales the row's own (photo) values, this meal only; back to the list; then ½ from the photo again", async ({ page }) => {
  const errors = await setUp(page);
  let card = await editItem(page);
  await card.getByTestId("snap-portions").getByRole("button", { name: "1½", exact: true }).click();
  await expect(card.getByTestId("snap-qty-total")).toHaveText("= 900 kcal");
  await card.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByTestId("pick-toast")).toContainText("✓ Saved for this meal only");
  await expect(page.getByTestId("pick-edit-form")).toHaveCount(0);
  await expect(page.getByTestId("picker-results")).toBeVisible();                                    // still the picker, list showing
  await expect.poll(async () => (await childOf("d"))?.nutrition?.kcal).toBe(900);                    // 600 × 1.5, not 500 × 1.5
  expect((await childOf("d")).portion).toMatchObject({ factor: 1.5, photoValues: { kcal: 600 }, values: { kcal: 900, satFat: 6 } });
  card = await (async () => { await page.getByTestId("act-edit").click(); return page.getByTestId("pick-edit-form"); })();
  await expect(card.locator("#edit-qty")).toHaveValue("1.5");                                        // pre-filled with the saved portion
  await expect(card.getByTestId("edit-values")).toContainText("600 kcal");                           // per portion
  await card.getByTestId("snap-portions").getByRole("button", { name: "½", exact: true }).click();
  await card.getByRole("button", { name: "Save", exact: true }).click();
  await expect.poll(async () => (await childOf("d"))?.nutrition?.kcal).toBe(300);                    // from the photo, not from 900
  expect((await getKey("custom_meals")).find((x) => x.id === POTATO.id)).toMatchObject(POTATO);      // the list item is unchanged
  expect(errors).toEqual([]);
});

test("Re-check in the edit card uses the differences box; Save keeps it for this meal only; the list item is unchanged", async ({ page }) => {
  await setUp(page);
  const bodies = [];
  await page.route("https://api.anthropic.com/**", (r) => { const t = r.request().postData() || ""; if (!/from the person's list \(no photo\)/.test(t)) return r.fallback(); bodies.push(t);
    return r.fulfill(reply({ isFood: true, name: POTATO.name, kcal: 700, protein: 16, fat: 18, satFat: 9, addedSugar: 0, carbs: 90, fibre: 9, salt: 1, change: "With butter and cheese", additives: [], additivesSource: "n/a" })); });
  const dialogs = []; page.on("dialog", (d) => { dialogs.push(d.message()); d.accept(); });
  const card = await editItem(page);
  await card.getByLabel(LABEL).fill("with butter and cheese");
  await card.getByRole("button", { name: "↻ Re-check" }).click();
  await expect(card.getByTestId("edit-values")).toContainText("700 kcal");
  expect(bodies[0]).toContain("with butter and cheese");
  await card.getByTestId("snap-portions").getByRole("button", { name: "2", exact: true }).click();
  await card.getByRole("button", { name: "Save", exact: true }).click();
  await expect.poll(async () => (await childOf("d"))?.nutrition?.kcal).toBe(1400);
  expect((await childOf("d")).portion).toMatchObject({ factor: 2, source: "recheck", photoValues: { kcal: 700 } });
  expect(dialogs).toEqual([]);
  expect((await getKey("custom_meals")).find((x) => x.id === POTATO.id)).toMatchObject(POTATO);
});

test("Remove empties the row (the list is not changed) and the picker stays open; Cancel keeps the item", async ({ page }) => {
  const dialogs = []; page.on("dialog", (d) => { dialogs.push(d.message()); d.accept(); });
  await setUp(page);
  let card = await editItem(page);
  await card.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByTestId("pick-edit-form")).toHaveCount(0);
  await expect(page.getByTestId("picker-results")).toBeVisible();
  await page.getByRole("button", { name: "Close the list" }).click();
  await expect(dinner(page)).toBeVisible();
  card = await editItem(page);
  await card.getByRole("button", { name: /Remove/ }).click();
  expect(dialogs[0]).toMatch(/Remove Jacket Potato K1 from this meal\? Your list is not changed\./);
  await expect.poll(async () => await childOf("d")).toBeNull();
  await expect(page.getByTestId("picker-results")).toBeVisible();                                    // the picker stays open to choose again
  expect((await getKey("custom_meals")).find((x) => x.id === POTATO.id)).toMatchObject(POTATO);
});
