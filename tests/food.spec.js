import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { addSnapshots, selectionName, snapshotItems } from "../src/lib/meals.js";

// v2.6.2 food data and photos (D6, D7, D9, D10, F7).
const NS = "?ns=life-care-app-64d04-default-rtdb";
const url = (k) => "http://127.0.0.1:9000/data/" + k.replace(/[.#$/[\]]/g, "_") + ".json" + NS;
export const getKey = async (k) => { const v = await (await fetch(url(k), { headers: { Authorization: "Bearer owner" } })).json(); return v == null ? null : JSON.parse(v); };
export const setKey = (k, obj) => fetch(url(k), { method: "PUT", headers: { Authorization: "Bearer owner" }, body: JSON.stringify(JSON.stringify(obj)) });
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
export function thisWeek() {
  const base = new Date(2026, 6, 19), now = new Date();
  const ws = new Date(base); ws.setDate(ws.getDate() + Math.floor((now - base) / (7 * 864e5)) * 7);
  const key = "mealplan:" + ws.getFullYear() + "-" + String(ws.getMonth() + 1).padStart(2, "0") + "-" + String(ws.getDate()).padStart(2, "0") + ":jc";
  const sunday = ws.getFullYear() + "-" + String(ws.getMonth() + 1).padStart(2, "0") + "-" + String(ws.getDate()).padStart(2, "0");
  const dateOf = (day) => { const d = new Date(ws); d.setDate(d.getDate() + DAYS.indexOf(day)); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  return { key, today: DAYS[now.getDay()], sunday, childKey: "eat_children:jc:" + sunday, dateOf };
}
// v2.6.5 children: the selection at a weekday/slot of this week
// Tests write their data after the app's first load; drop any week the first load already migrated, then reload.
export async function freshReload(page) { await page.waitForTimeout(300); await fetch(url(thisWeek().childKey), { method: "DELETE", headers: { Authorization: "Bearer owner" } }); await page.reload(); }
export async function childOf(day, slot) { const w = thisWeek(); const doc = await getKey(w.childKey); return doc ? doc.children["c_" + w.dateOf(day) + "_" + slot] || null : null; }

// v2.52.0: Cancel in a picker Snap goes back to the picker list — close it before the next row
async function closePicker(page) { const c = page.getByRole("button", { name: "Close the list" }); if (await c.count()) await c.first().click(); }

test("D6: snapshot rules (pure)", () => {
  const item = { id: "x1", name: "Granola (300 kcal)", jcKcal: 300, beckKcal: 250, satFat: 2, rating: "GOOD" };
  const dates = { monday: new Date(2020, 0, 6), friday: new Date(2999, 0, 3) };
  const m = { monday: { b: "x1" }, friday: { b: "x1" } };
  addSnapshots(m, { x1: item }, true, dates);
  expect(m._snap["monday:b"]).toEqual({ id: "x1", name: "Granola (300 kcal)", kcal: 300, rating: "GOOD", satFat: 2 });
  item.name = "Granola (350 kcal)"; item.jcKcal = 350;
  addSnapshots(m, { x1: item }, true, dates);
  expect(m._snap["monday:b"].kcal).toBe(300);   // past day keeps its snapshot
  expect(m._snap["friday:b"].kcal).toBe(350);   // today/future follows the list
  addSnapshots(m, {}, true, dates);              // item deleted from the list
  expect(m._snap["monday:b"].name).toBe("Granola (300 kcal)");
  expect(snapshotItems(m, {})[0]).toMatchObject({ id: "x1", jcKcal: 300, _deleted: true }) // one stand-in per deleted id;
  expect(selectionName("custom_17123_abc", null, null)).toBe("Deleted item");
  expect(selectionName("x1", m._snap["monday:b"], item)).toBe("Granola (300 kcal)");
  expect(selectionName("x1", null, item)).toBe("Granola (350 kcal)");
});


// D7: Update Item really recalculates
const aiText = (obj) => ({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify(obj) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } });
async function openOatsUpdate(page, replies) {
  const cb = await getKey("custom_breakfasts");
  await setKey("custom_breakfasts", [{ id: "t_oats", name: "Test Oats 95g (387 kcal)", itemType: "ingredient", ingredients: ["95g rolled oats", "80g berries", "tsp honey"], jcKcal: 387, beckKcal: 387, protein: 18.2, fat: 9, satFat: 2, rating: "GOOD" }, ...cb]);
  const prompts = [];
  await page.route("https://api.anthropic.com/**", (r) => {
    const b = JSON.stringify(r.request().postDataJSON());
    if (!/homemade dish/.test(b)) return r.fallback();
    prompts.push(b);
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(aiText(replies[Math.min(prompts.length - 1, replies.length - 1)])) });
  });
  await page.reload();
  await tab(page, "My Eating");
  await page.getByRole("button", { name: "Update Eating Lists" }).click();
  const row = page.locator("div", { hasText: /^Test Oats 95g/ }).filter({ has: page.getByRole("button", { name: /^Open / }) }).last();
  await row.getByRole("button", { name: /^Open / }).click(); await page.getByTestId("item-view").getByRole("button", { name: "Edit", exact: true }).click();
  await page.locator("#edit-item-ingredients-t_oats").fill("95g rolled oats, 150g berries, tsp honey");
  await page.getByRole("button", { name: "✓ Confirm" }).click();
  return prompts;
}

// v2.19.0: an edited ingredient list is recalculated PER PORTION through the clarifying conversation (replaces the D7 whole-recipe call)
async function openOatsClarify(page, replies) {
  const cb = await getKey("custom_breakfasts");
  await setKey("custom_breakfasts", [{ id: "t_oats", name: "Test Oats 95g (387 kcal)", itemType: "ingredient", ingredients: ["95g rolled oats", "80g berries", "tsp honey"], jcKcal: 387, beckKcal: 387, protein: 18.2, fat: 9, satFat: 2, carbs: 60, fibre: 9, salt: 0.1, rating: "GOOD", portion: { desc: "1 bowl" } }, ...(cb || [])]);
  const prompts = [];
  await page.route("https://api.anthropic.com/**", (r) => {
    const b = JSON.stringify(r.request().postDataJSON());
    if (!/CLARIFY_ITEM/.test(b)) return r.fallback();
    prompts.push(b);
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(aiText(replies[Math.min(prompts.length - 1, replies.length - 1)])) });
  });
  await page.reload();
  await tab(page, "My Eating");
  await page.getByRole("button", { name: "Update Eating Lists" }).click();
  const row = page.locator("div", { hasText: /^Test Oats 95g/ }).filter({ has: page.getByRole("button", { name: /^Open / }) }).last();
  await row.getByRole("button", { name: /^Open / }).click(); await page.getByTestId("item-view").getByRole("button", { name: "Edit", exact: true }).click();
  await page.locator("#edit-item-ingredients-t_oats").fill("95g rolled oats, 150g berries, tsp honey");
  await page.getByRole("button", { name: "✓ Confirm" }).click();
  const chat = page.getByTestId("edit-clarify");
  await expect(chat.getByLabel("Describe your item")).toHaveValue(/150g berries/);
  await chat.getByRole("button", { name: "Send" }).click();
  return prompts;
}
const OATS_ITEM = { type: "item", name: "Test Oats", portionDesc: "1 bowl", portionGrams: null, servings: 1, ingredients: ["95g rolled oats", "150g berries", "7g honey"], assumptions: "1 tsp honey = 7 g",
  perPortion: { kcal: 470, protein: 15, fat: 8, satFat: 1.5, carbs: 82, sugar: 20, addedSugar: 6, fibre: 12, salt: 0.1 } };

test("edit: changing an ingredient recalculates PER PORTION through the clarifying conversation; Save keeps it", async ({ page }) => {
  const { errors } = await openApp(page);
  const prompts = await openOatsClarify(page, [OATS_ITEM]);
  await expect(page.getByText(/Nutritional values updated per portion: 470 kcal \(1 portion = 1 bowl\)/).first()).toBeVisible();
  expect(prompts[0]).toContain("150g berries");
  expect(prompts[0]).not.toContain("387");                                  // no anchoring on the old value
  await page.getByRole("button", { name: "✓ Continue — Save" }).click();
  await expect.poll(async () => (await getKey("custom_breakfasts")).find((x) => x.id === "t_oats").jcKcal).toBe(470);
  expect((await getKey("custom_breakfasts")).find((x) => x.id === "t_oats")).toMatchObject({ kcal: 470, protein: 15, portion: { desc: "1 bowl" } });
  expect(errors).toEqual([]);
});

test("edit: implausible replies are retried, then a friendly question — nothing changed, never 'could not be read'", async ({ page }) => {
  const { errors } = await openApp(page);
  const bad = { ...OATS_ITEM, perPortion: { ...OATS_ITEM.perPortion, kcal: 1247 } };   // doesn't match its macros
  const prompts = await openOatsClarify(page, [bad, bad, bad]);
  await expect(page.getByTestId("edit-clarify").getByTestId("clarify-question")).toContainText("could you tell me roughly how much of each ingredient");
  expect(prompts.length).toBe(3);
  await expect(page.getByText(/Nutritional values updated/)).toHaveCount(0);
  await expect(page.getByText(/could not be read|did not return values/)).toHaveCount(0);
  expect((await getKey("custom_breakfasts")).find((x) => x.id === "t_oats").jcKcal).toBe(387);
  expect(errors).toEqual([]);
});

// D9: generator order — keep selections → defaults → generate only into empty slots from that slot's list

// D10 + F7: portion photo
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
async function portionSetup(page, reply, desc, plan) {
  const { key, today } = thisWeek();
  const a = { id: "t_oatbar", name: "Test Oat Bar", jcKcal: 200, beckKcal: 200, protein: 5, satFat: 1, rating: "GOOD" };
  await setKey("custom_breakfasts", [a, ...((await getKey("custom_breakfasts")) || [])]);
  await setKey(key, plan === undefined ? { [today]: { b: a.id } } : plan(today));
  const prompts = [];
  await page.route("https://api.anthropic.com/**", (r) => {
    const b = r.request().postData() || "";
    if (!/Analyze this food portion|Re-check deep dive|Re-check: a careful second look/.test(b)) return r.fallback();   // v2.80.6 (F5): the Re-check prompt
    prompts.push(b);
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(aiText(typeof reply === "function" ? reply(b) : reply)) });
  });
  await freshReload(page);
  await tab(page, "My Eating");
  await snap(page, desc);
  return { key, today, a, prompts };
}
// v2.6.5: 📷 Snap → optional description → 📷 Take photo
async function snap(page, desc, nth = 0) {
  await closePicker(page); await page.getByTestId("picker-trigger").nth(nth).click(); await page.getByTestId("act-snap").click();   // v2.50.0: Snap is in the picker
  if (desc) await page.getByLabel("Photo description").fill(desc);
  await page.getByTestId("snap-take").locator("input[type=file]").setInputFiles({ name: "p.png", mimeType: "image/png", buffer: PNG });
}



test("F7: Shop Food Checker sends the description with the photo and shows the assumed size", async ({ page }) => {
  const { errors } = await openApp(page);
  const prompts = [];
  await page.route("https://api.anthropic.com/**", (r) => {
    const b = r.request().postData() || "";
    if (!/Identify this food or product/.test(b)) return r.fallback();
    prompts.push(b);
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(aiText({ name: "Peanut Brunch Bar", assumed: "28g bar", kcal: 125, protein: 3, fat: 7, satFat: 2, rating: "AMBER", itemType: "packaged" })) });
  });
  await tab(page, "My Shop");
  await page.getByLabel("Food description").fill("28g bar");
  await page.locator("label", { hasText: "📷" }).filter({ has: page.locator("input[type=file]") }).first().locator("input[type=file]").setInputFiles({ name: "p.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByTestId("checker-assumed")).toHaveText("Assumed: 28g bar — 125 kcal");
  expect(prompts[0]).toContain("28g bar");
  expect(prompts[0]).toContain("PREFER the user's description");
  expect(errors).toEqual([]);
});

// v2.6.5 Snap on an EMPTY slot
const emptyPlan = (today) => ({ [today]: { b: "__empty__" } });


// JC phone test: one row [Confirm][Re-check][Cancel], equal height, on every kind of result
test("Snap result: Confirm, Re-check and Cancel sit in one row of equal-height buttons, in all three cases", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const { errors } = await openApp(page);
  const cases = [{ name: "Test Oat Bar", matchesPlanned: true, kcal: 180 }, { name: "Peanut Brunch Bar", matchesPlanned: false, kcal: 125 }];
  let reply = cases[0];
  const { key, today } = thisWeek();
  const a = { id: "t_oatbar", name: "Test Oat Bar", jcKcal: 200, beckKcal: 200, rating: "GOOD" };
  await setKey("custom_breakfasts", [a, ...((await getKey("custom_breakfasts")) || [])]);
  await setKey(key, { [today]: { b: a.id, l: "__empty__" } });
  await page.route("https://api.anthropic.com/**", (r) => /Analyze this food portion|Re-check deep dive/.test(r.request().postData() || "") ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(aiText(reply)) }) : r.fallback());
  await freshReload(page);
  await tab(page, "My Eating");
  for (const [slot, rep] of [[0, cases[0]], [0, cases[1]], [1, { name: "Soup", kcal: 200 }]]) {          // same food · different food · empty slot
    reply = rep;
    await snap(page, "", slot);
    const row = page.getByTestId("snap-actions"), row2 = page.getByTestId("snap-actions-2");   // Z7 C6: row 1 Confirm (+ Favourites), row 2 Re-check + Cancel/Back
    await expect(row).toBeVisible();
    await expect(row.getByRole("button", { name: "Confirm", exact: true })).toBeVisible();
    const measure = () => Promise.all(["↻ Re-check", "Cancel"].map((n) => row2.getByRole("button", { name: n, exact: true }).boundingBox()));
    await expect.poll(async () => { const b = await measure(); return b.every((x) => x && Math.abs(x.y - b[0].y) < 1 && Math.abs(x.height - b[0].height) < 1); }).toBe(true);   // v2.52.0: measured once settled (the picker slides in)
    const boxes = await measure(), top = await row.getByRole("button", { name: "Confirm", exact: true }).boundingBox();
    expect(boxes[0].x < boxes[1].x && top.y < boxes[0].y).toBe(true);                                // Re-check left of Cancel, below Confirm
    await row2.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(row).toHaveCount(0);
  }
  expect((await childOf(today, "b")).portion).toEqual({ factor: 1 });                                     // Cancel saved nothing
  expect(await childOf(today, "l")).toBeNull();
  expect(errors).toEqual([]);
});

// ═══ v2.6.5 parent list items + child selections (HANDOVER 10 Nov 14:35) ═══
test("children: an old plan is migrated once into dated children (current week portions + ticks), old day-name keys removed", async ({ page }) => {
  const { errors } = await openApp(page);
  const { key, today, childKey } = thisWeek();
  await tab(page, "My Eating"); await page.waitForTimeout(800);                         // let the first load finish
  const a = { id: "t_oatbar", name: "Test Oat Bar", jcKcal: 200, beckKcal: 200, protein: 5, satFat: 1, rating: "GOOD" };
  await setKey("custom_breakfasts", [a, ...((await getKey("custom_breakfasts")) || [])]);
  await setKey(key, { [today]: { b: a.id, b2: "custom_gone_1" } });
  await setKey("portion_overrides:jc", { [today]: { b: { kcal: 260, protein: 6, satFat: 2 } } });
  await setKey("meal_tracking:jc", { [today + ":b"]: "eaten", "someday:x": "skipped" });
  await page.reload();
  await tab(page, "My Eating");
  await expect.poll(async () => !!(await getKey(childKey))).toBe(true);
  const c = await childOf(today, "b");
  expect(c).toMatchObject({ parentId: a.id, source: "migrated", tracked: "eaten", portion: { source: "photo", values: { kcal: 260 } }, nutrition: { kcal: 260 } });
  expect(await childOf(today, "b2")).toBeNull();                                         // unknown id: not carried over
  expect(await getKey("portion_overrides:jc")).toBeNull();                                // legacy day-name keys deleted
  expect(await getKey("meal_tracking:jc")).toBeNull();
  const once = JSON.stringify(await getKey(childKey));
  await page.reload(); await tab(page, "My Eating");
  await expect(page.getByText("Test Oat Bar").first()).toBeVisible();
  expect(JSON.stringify(await getKey(childKey))).toBe(once);                             // idempotent
  expect(errors).toEqual([]);
});

test("children: editing or deleting a parent list item never changes the child; a manual pick creates a child", async ({ page }) => {
  const { errors } = await openApp(page);
  const { key, today } = thisWeek();
  const a = { id: "t_oatbar", name: "Test Oat Bar", jcKcal: 200, beckKcal: 200, satFat: 1, rating: "GOOD" };
  const b = { id: "t_toast", name: "Test Toast", jcKcal: 150, beckKcal: 150, satFat: 1, rating: "GOOD" };
  await setKey("custom_breakfasts", [a, b, ...((await getKey("custom_breakfasts")) || [])]);
  await setKey(key, { [today]: { b: a.id, b2: "__empty__" } });
  await freshReload(page); await tab(page, "My Eating");
  await expect.poll(async () => (await childOf(today, "b"))?.snapshot.name).toBe("Test Oat Bar");
  // the parent is edited and then deleted from the list (as Update Lists would)
  await setKey("custom_breakfasts", [{ ...a, name: "Test Oat Bar XL", jcKcal: 900 }, b]);
  await page.reload(); await tab(page, "My Eating");
  await setKey("custom_breakfasts", [b]);
  await page.reload(); await tab(page, "My Eating");
  const c = await childOf(today, "b");
  expect(c.snapshot).toMatchObject({ name: "Test Oat Bar", kcal: 200 });
  await expect(page.getByText("Test Oat Bar", { exact: true }).first()).toBeVisible();   // still shown from the child
  // manual pick in the empty row → a child from the parent
  await page.getByText("Add breakfast…").first().click();
  await page.getByPlaceholder("Type to search...").fill("Test Toast");
  await page.getByText("Test Toast", { exact: false }).first().click();
  await page.getByTestId("pick-confirm").click();                                                   // v2.50.0: confirm the pick
  await expect.poll(async () => (await childOf(today, "b2"))?.parentId).toBe(b.id);
  expect(await childOf(today, "b2")).toMatchObject({ source: "manual", snapshot: { name: "Test Toast", kcal: 150 } });
  expect(errors).toEqual([]);
});

test("D13: a portion logged this Monday is not shown next Monday (children are dated)", async ({ page }) => {
  const { errors } = await openApp(page);
  const { today } = await portionSetup(page, { name: "Test Oat Bar", matchesPlanned: true, assumed: "40g bar", kcal: 180, protein: 4, satFat: 1 });
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect.poll(async () => (await childOf(today, "b"))?.portion?.values?.kcal).toBe(180);
  await expect(page.getByText("Test Oat Bar", { exact: true }).first()).toBeVisible();   // v2.50.0: no ✓ beside the row any more
  await page.locator("button", { hasText: "›" }).first().click();                         // next week
  await expect(page.getByText(/Week \d+/).first()).toBeVisible();
  await expect(page.getByText("Test Oat Bar", { exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("D9: generator writes children — defaults and generated picks from parents, existing selection kept", async ({ page }) => {
  const { errors } = await openApp(page);
  const { key } = thisWeek();
  const mk = (id) => ({ id, name: "Test " + id, jcKcal: 400, beckKcal: 350, protein: 20, satFat: 1, rating: "GREAT" });
  const [bA, bB, lA, lB, dA] = ["t_bA", "t_bB", "t_lA", "t_lB", "t_dA"].map(mk);
  for (const [k, items] of [["custom_breakfasts", [bA, bB]], ["custom_lunches", [lA, lB]], ["custom_meals", [dA]]]) await setKey(k, [...items, ...((await getKey(k)) || [])]);
  const defs = (await getKey("meal_defaults")) || {}; defs.jc = { b: bA.id }; await setKey("meal_defaults", defs);
  await setKey(key, { monday: { l: lA.id } });
  const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const gen = Object.fromEntries(days.map((d) => [d, { b: bB.id, l: lB.id, d: d === "friday" ? "invented_id" : dA.id }]));
  await page.route("https://api.anthropic.com/**", (r) => /Generate a week of meals/.test(r.request().postData() || "") ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(aiText(gen)) }) : r.fallback());
  await freshReload(page);
  await tab(page, "My Eating");
  await page.getByText("Week", { exact: true }).first().click();
  await page.getByRole("button", { name: "My Companion Meals Generator" }).click();
  await expect(page.getByText(/Week meals generated — Breakfast: your default · Lunch: 1 kept, 6 generated · Dinner: 6 generated · 1 slot left empty/)).toBeVisible();
  for (const d of days) expect(await childOf(d, "b")).toMatchObject({ parentId: bA.id, source: "default" });
  expect(await childOf("monday", "l")).toMatchObject({ parentId: lA.id, source: "migrated" });
  expect(await childOf("tuesday", "l")).toMatchObject({ parentId: lB.id, source: "generator", snapshot: { name: "Test t_lB" } });
  expect(await childOf("friday", "d")).toBeNull();
  expect(errors).toEqual([]);
});

test("Snap, filled slot, different food NOT in the list — Yes: saved to the list and linked; Undo restores the original child", async ({ page }) => {
  const { errors } = await openApp(page);
  const dialogs = []; page.on("dialog", (d) => { dialogs.push(d.message()); d.accept(); });
  const { today, a } = await portionSetup(page, { name: "Peanut Brunch Bar", matchesPlanned: false, assumed: "28g bar", kcal: 125, protein: 3, fat: 7, satFat: 2, addedSugar: 9 });
  await expect(page.getByTestId("snap-update-to")).toHaveText("Update to Peanut Brunch Bar");
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  // v2.116.0 (F4): an in-app Yes / No (was the browser's OK / Cancel)
  await expect(page.getByTestId("yesno-q")).toHaveText("Save this to your list so you can pick it next time?");
  await expect(page.getByTestId("yesno-detail")).toContainText("\u201cPeanut Brunch Bar\u201d \u2192 your Breakfast list");
  await page.getByTestId("yesno-yes").click();
  await expect(page.getByTestId("portion-replaced")).toContainText("Looks like Peanut Brunch Bar, not Test Oat Bar — updated");
  expect(dialogs).toEqual([]);
  const list = await getKey("custom_breakfasts");
  const added = list.find((x) => x.name === "Peanut Brunch Bar");
  expect(list.find((x) => x.id === a.id)).toMatchObject(a);                                         // parent untouched
  expect(await childOf(today, "b")).toMatchObject({ parentId: added.id, source: "snap", nutrition: { kcal: 125 }, portion: { assumed: "28g bar" } });
  await page.getByRole("button", { name: "Undo" }).click();
  await expect.poll(async () => (await childOf(today, "b"))?.parentId).toBe(a.id);
  expect(errors).toEqual([]);
});

test("Snap, empty slot, food NOT in the list — No: an ad hoc child (parentId null), the list is unchanged; no other popups", async ({ page }) => {
  const { errors } = await openApp(page);
  const dialogs = []; page.on("dialog", (d) => { dialogs.push(d.message()); d.dismiss(); });
  const { today } = await portionSetup(page, { name: "Banana Bread Slice", assumed: "1 slice (80g)", kcal: 260, protein: 4, satFat: 3, addedSugar: 14 }, "", (t) => ({ [t]: { b: "__empty__" } }));
  expect(await childOf(today, "b")).toBeNull();                                                 // nothing before Confirm
  const before = JSON.stringify(await getKey("custom_breakfasts"));
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.getByTestId("yesno-q")).toHaveText("Save this to your list so you can pick it next time?");                       // v2.116.0 (F4)
  await page.getByTestId("yesno").screenshot({ path: "test-results/v21160-shots/save-yes-no.png" });
  await page.getByTestId("yesno-no").click();
  await expect(page.getByTestId("yesno")).toHaveCount(0);
  await expect.poll(async () => (await childOf(today, "b"))?.source).toBe("adhoc");                // No: still logged, this meal only
  expect(dialogs).toEqual([]);
  const c = await childOf(today, "b");
  expect(c).toMatchObject({ parentId: null, snapshot: { name: "Banana Bread Slice" }, nutrition: { kcal: 260, addedSugar: 14 }, rating: "RED", ragFreq: "weekly" });
  expect(JSON.stringify(await getKey("custom_breakfasts"))).toBe(before);
  await expect(page.getByText("Banana Bread Slice", { exact: true }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("Snap, empty slot, food IN the list — linked to the parent with no question; same food on a filled slot updates the portion only", async ({ page }) => {
  const { errors } = await openApp(page);
  const dialogs = []; page.on("dialog", (d) => { dialogs.push(d.message()); d.accept(); });
  const { today, a, prompts } = await portionSetup(page, { name: "Test Oat Bar", assumed: "1 bar (45g)", kcal: 190, protein: 5, satFat: 1, addedSugar: 6 }, "45g bar", (t) => ({ [t]: { b: "__empty__" } }));
  await expect(page.getByTestId("snap-actions")).toBeVisible();
  expect(prompts[0]).toContain("45g bar");
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect.poll(async () => (await childOf(today, "b"))?.parentId).toBe(a.id);
  expect(dialogs).toEqual([]);
  expect(await childOf(today, "b")).toMatchObject({ source: "snap", nutrition: { kcal: 190 }, notes: "45g bar" });
  expect((await getKey("custom_breakfasts")).find((x) => x.id === a.id)).toMatchObject(a);
  expect(errors).toEqual([]);
});

test("child RAG: recalculated from the child's own nutrition; shown when it differs from the parent", async ({ page }) => {
  const { errors } = await openApp(page);
  const { today } = await portionSetup(page, { name: "Test Oat Bar", matchesPlanned: true, assumed: "3 bars", kcal: 600, protein: 15, satFat: 13, addedSugar: 20 });
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect.poll(async () => (await childOf(today, "b"))?.ragFreq).toBe("monthly");          // v2.18.2: against JC's own limits (sugar 24.6 g): 20 g = 81%
  expect((await childOf(today, "b")).rating).toBe("RED");
  await expect(page.getByTestId("selected-item").filter({ hasText: "Test Oat Bar" }).first()).toHaveAttribute("data-rag", "RED"); // D14: shown by colour
  expect(errors).toEqual([]);
});

// ═══ JC phone test 10 Nov 20:15 — D14 / D15 / D16 ═══
test("D14: no inline RAG note; the selected item's text is coloured by the CHILD's RAG", async ({ page }) => {
  const { errors } = await openApp(page);
  const { today } = await portionSetup(page, { name: "Test Oat Bar", matchesPlanned: true, portionSize: "large", components: [{ name: "oat bar", grams: 135 }], kcal: 600, protein: 15, satFat: 13, addedSugar: 20 });
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect.poll(async () => (await childOf(today, "b"))?.rating).toBe("RED");                 // parent is GOOD
  await expect(page.getByTestId("child-rag-note")).toHaveCount(0);
  await expect(page.getByText(/today —/)).toHaveCount(0);
  const sel = page.getByTestId("selected-item").filter({ hasText: "Test Oat Bar" }).first();
  await expect(sel).toHaveAttribute("data-rag", "RED");
  await expect(sel).toHaveCSS("color", "rgb(185, 28, 28)");
  const row = sel.locator("xpath=ancestor::div[contains(@style,'display: flex')][1]");
  expect((await row.boundingBox()).height).toBeLessThan(50);                                        // one tidy row
  expect(errors).toEqual([]);
});

test("D15 → v2.80.6 (F5): first check AND Re-check at temperature 0; Re-check starts from the first result and changes it only with a stated reason; comparison; Confirm uses it", async ({ page }) => {
  const { errors } = await openApp(page);
  const first = { name: "Frankfurters, rice and beans", matchesPlanned: false, portionSize: "large", components: [{ name: "rice", grams: 200 }, { name: "frankfurters", grams: 120 }, { name: "beans", grams: 130 }], totalGrams: 450, kcal: 780, protein: 30, satFat: 14, addedSugar: 6 };
  const deep = { name: "Frankfurters, rice and beans", matchesPlanned: false, portionSize: "medium", components: [{ name: "rice", grams: 150 }, { name: "frankfurters", grams: 80 }, { name: "beans", grams: 100 }], totalGrams: 330, kcal: 520, protein: 18, satFat: 4, addedSugar: 3 , change: "Smaller than first estimated: 150 g rice, 80 g frankfurters" };
  const bodies = [];
  const { today } = await portionSetup(page, (raw) => { bodies.push(JSON.parse(raw)); return /Re-check: a careful second look/.test(raw) ? deep : first; }, "large plate, 2 frankfurters", (t) => ({ [t]: { b: "__empty__" } }));
  await expect(page.getByTestId("portion-assumed")).toHaveText("Assumed: ~450g — rice 200g, frankfurters 120g, beans 130g — 780 kcal");
  await page.getByRole("button", { name: "↻ Re-check" }).click();
  await expect(page.getByText("🔎 Re-check deep dive — re-assessed outcome")).toBeVisible();
  await expect(page.getByTestId("deep-compare")).toHaveText("First check: large · AMBER → Deep dive: medium · GOOD");
  await expect(page.getByTestId("portion-assumed")).toHaveText("Assumed: ~330g — rice 150g, frankfurters 80g, beans 100g — 520 kcal");
  const [b1, b2] = bodies.slice(-2);
  expect(b1.temperature).toBe(0);
  expect(b2.temperature).toBe(0);                                                                   // v2.80.6 (F5): Re-check too
  const p2 = b2.messages[0].content[1].text;
  expect(p2).toMatch(/^Re-check: a careful second look/);
  expect(p2).toContain("large plate, 2 frankfurters");                                              // description prioritised
  expect(p2).toContain("The previous result was:"); expect(p2).toContain('"kcal":780');            // starts FROM the first result (F5)
  await expect(page.getByTestId("snap-change")).toHaveText("Re-check: Smaller than first estimated: 150 g rice, 80 g frankfurters");
  page.on("dialog", (d) => d.dismiss());
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await page.getByTestId("yesno-no").click();                                                       // v2.116.0 (F4): in-app Yes/No, not a browser pop-up
  await expect.poll(async () => (await childOf(today, "b"))?.nutrition?.kcal).toBe(520);           // the latest shown result
  expect((await childOf(today, "b")).portion).toMatchObject({ assumed: "~330g — rice 150g, frankfurters 80g, beans 100g", grams: 330, check: "deep dive" });
  expect(errors).toEqual([]);
});

test("D16: on a phone the picker is a sheet sized to the visible viewport — results stay visible with the keyboard open", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  const { errors } = await openApp(page);
  await tab(page, "My Eating");
  await page.getByText("Add breakfast…").first().click();
  const sheet = page.getByTestId("picker-sheet");
  await expect(sheet).toBeVisible();
  await expect(page.getByLabel("Search items")).toBeFocused();
  await page.setViewportSize({ width: 412, height: 420 });                                         // keyboard open: visible area shrinks
  await page.getByLabel("Search items").fill("o");
  await expect.poll(async () => (await sheet.boundingBox()).height).toBeLessThanOrEqual(420);
  const input = await page.getByLabel("Search items").boundingBox();
  const firstRow = await page.locator("[data-testid=picker-results] div, [data-testid=not-in-list]").first().boundingBox();   // Z6: "+ Not in my list?" now sits just after the listbox (axe)
  expect(input.y).toBeLessThan(170);                                                                // search at the top, under the title and the action bar (v2.50.0)
  expect(firstRow.y).toBeGreaterThan(input.y);
  expect(firstRow.y + firstRow.height).toBeLessThanOrEqual(420);                                   // results directly under it, above the keyboard
  await page.getByRole("button", { name: "Close the list" }).click();
  await expect(sheet).toHaveCount(0);
  expect(errors).toEqual([]);
});
