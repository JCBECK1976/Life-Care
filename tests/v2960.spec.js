import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.96.0 (K2, Architect 3 Dec 10:45): ONE complete confirm card everywhere (list pick, Set Defaults, Snap, Upload, the Home
// overlay): Portions (½ 1 1½ 2 3 + typed) with = kcal; the Additives box; a box labelled "Enter any differences in weight or
// information"; ↻ Re-check (nutrition AND additives, F5 rules); Confirm · Re-check · Back/Cancel; and under the buttons
// "Updated information only applies to this selection. Update your lists for permanent changes."
// A Re-check on a list pick changes ONLY this meal (no "Also update in your list?"; that stays for Snap matches).
// JC (3 Dec): Set Defaults gets the full card too; a default meal remembers its portion and re-checked values, and each
// new week starts with them.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json" + NS;
const get = async (k) => { const v = await (await fetch(KEY(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(KEY(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };
const reply = (obj) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify(obj) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }) });
const NOTE = "Updated information only applies to this selection. Update your lists for permanent changes.";
const LIST_NOTE = "Updated information only applies to this selection unless you tick 'Also save to my list'.";   // v2.100.0 (K6): on a list pick
const LABEL = "Enter any differences in weight or information";
const ITEM = { id: "t_k2", name: "Porridge K2", jcKcal: 300, beckKcal: 300, protein: 10, fat: 6, satFat: 1, addedSugar: 0, carbs: 50, fibre: 5, salt: 0.1, rating: "GOOD", servingDesc: "1 bowl" };
const RECHECKED = { isFood: true, name: "Porridge K2", kcal: 360, protein: 12, fat: 8, satFat: 1.5, addedSugar: 0, carbs: 55, fibre: 6, salt: 0.1, change: "Made with whole milk", additives: [], additivesSource: "n/a" };
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
function week() {
  const base = new Date(2026, 6, 19), now = new Date(); const ws = new Date(base); ws.setDate(ws.getDate() + Math.floor((now - base) / (7 * 864e5)) * 7);
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  return { childKey: "eat_children:jc:" + iso(ws), dateOf: (day) => { const d = new Date(ws); d.setDate(d.getDate() + DAYS.indexOf(day)); return iso(d); } };
}
const childOf = async (day, slot) => { const w = week(); const doc = await get(w.childKey); return doc ? doc.children["c_" + w.dateOf(day) + "_" + slot] || null : null; };

/** Every confirm card has the complete set of parts. */
async function complete(card, qtySel, note = NOTE) {
  const p = card.getByTestId("snap-portions");
  await expect(p).toBeVisible();
  for (const c of ["½", "1", "1½", "2", "3"]) await expect(p.getByRole("button", { name: c, exact: true })).toBeVisible();
  await expect(card.getByTestId("additives-row")).toBeVisible();
  await expect(card.getByLabel(LABEL)).toBeVisible();
  await expect(card.getByRole("button", { name: "↻ Re-check" })).toBeVisible();
  await expect(card.getByTestId("card-note")).toHaveText(note);
  await p.getByRole("button", { name: "1½", exact: true }).click();
  await expect(card.locator(qtySel)).toHaveValue("1.5");
}
async function addItem(page) {
  await put("custom_breakfasts", [ITEM, ...((await get("custom_breakfasts")) || []).filter((x) => x.id !== ITEM.id)]);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
}

test("Set Defaults: the card is complete (Portions, Additives, differences box, Re-check, the note) — JC's Porridge", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  await addItem(page);
  await tab(page, "My Eating");
  await page.getByRole("button", { name: "Week", exact: true }).first().click();
  await page.getByText("Set Defaults", { exact: true }).locator("xpath=..").getByTestId("picker-trigger").first().click();
  await page.getByTestId("picker-sheet").getByRole("option", { name: /^Porridge K2/ }).dispatchEvent("mousedown");
  const card = page.getByTestId("pick-confirm-form");
  await complete(card, "#pick-qty", LIST_NOTE);
  await expect(card.getByTestId("snap-qty-total")).toHaveText("= 450 kcal");
  await card.screenshot({ path: "test-results/v2960-shots/k2-set-defaults-card.png" });
  expect(errors).toEqual([]);
});

test("every card is the same: a day-row list pick, My Eating's Snap and the Home overlay", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page);
  await page.route("https://api.anthropic.com/**", (r) => /"type":"image"/.test(r.request().postData() || "") ? r.fulfill(reply({ ...RECHECKED, name: "Snapped bowl", kcal: 300, change: "" })) : r.fallback());
  await addItem(page);
  await tab(page, "My Eating");
  await page.getByTestId("picker-trigger").filter({ hasText: /Add breakfast/ }).first().click();
  await page.getByTestId("picker-sheet").getByText("Porridge K2 (300 kcal)").first().click();
  const pick = page.getByTestId("pick-confirm-form");
  await complete(pick, "#pick-qty", LIST_NOTE);
  await pick.screenshot({ path: "test-results/v2960-shots/k2-day-pick-card.png" });
  await page.getByRole("button", { name: "Close the list" }).click();
  await tab(page, "Home");
  await page.getByTestId("home-snap-tile").click(); await page.getByTestId("wit-choose").locator("input").setInputFiles(PNG); await page.getByTestId("share-eat").click(); await page.getByTestId("wit-eat-check").click();
  const home = page.getByTestId("wit-eat-card");
  await complete(home, "#wit-qty");
  await home.screenshot({ path: "test-results/v2960-shots/k2-home-overlay-card.png" });
});

test("Re-check on a list pick: nutrition AND additives re-checked with the box's text; no 'Also update' prompt; this meal only; the list item unchanged", async ({ page }) => {
  await openApp(page);
  const dialogs = []; page.on("dialog", (d) => { dialogs.push(d.message()); d.accept(); });
  const bodies = [];
  await page.route("https://api.anthropic.com/**", (r) => { const t = r.request().postData() || ""; if (!/from the person's list \(no photo\)/.test(t)) return r.fallback(); bodies.push(t); return r.fulfill(reply(RECHECKED)); });
  await addItem(page);
  await tab(page, "My Eating");
  await page.getByTestId("picker-trigger").filter({ hasText: /Add breakfast/ }).first().click();
  await page.getByTestId("picker-sheet").getByText("Porridge K2 (300 kcal)").first().click();
  const f = page.getByTestId("pick-confirm-form");
  await f.getByLabel(LABEL).fill("made with whole milk");
  await f.getByRole("button", { name: "↻ Re-check" }).click();
  await expect(f.getByTestId("pick-values")).toContainText("360 kcal");
  expect(bodies[0]).toContain("made with whole milk");
  expect(bodies[0]).toMatch(/additives/i);                                                   // the additives are asked for in the same call
  await f.getByTestId("pick-confirm").click();
  await expect(page.getByText(/for this meal only/).first()).toBeVisible();
  expect(dialogs).toEqual([]);                                                               // B6 is gone for list picks
  expect(((await get("custom_breakfasts")) || []).find((x) => x.id === ITEM.id).jcKcal).toBe(300);   // the list item is unchanged
});

test("Set Defaults remembers the portion and the re-checked values; the week planned from the defaults starts with them", async ({ page }) => {
  await openApp(page);
  await page.route("https://api.anthropic.com/**", (r) => { const t = r.request().postData() || "";
    if (/from the person's list \(no photo\)/.test(t)) return r.fulfill(reply(RECHECKED));
    if (/Generate a week of meals/.test(t)) return r.fulfill(reply(Object.fromEntries(DAYS.map((d) => [d, {}]))));
    return r.fallback(); });
  await put(week().childKey, null);
  await addItem(page);
  await tab(page, "My Eating");
  await page.getByRole("button", { name: "Week", exact: true }).first().click();
  await page.getByText("Set Defaults", { exact: true }).locator("xpath=..").getByTestId("picker-trigger").first().click();
  await page.getByTestId("picker-sheet").getByRole("option", { name: /^Porridge K2/ }).dispatchEvent("mousedown");
  const card = page.getByTestId("pick-confirm-form");
  await card.locator("#pick-qty").fill("2");
  await card.getByRole("button", { name: "↻ Re-check" }).click();
  await expect(card.getByTestId("pick-values")).toContainText("360 kcal");
  await card.getByTestId("pick-confirm").click();
  await expect.poll(async () => ((await get("meal_defaults")) || {}).jc?.b).toBe(ITEM.id);
  await page.getByRole("button", { name: "My Companion Meals Generator" }).click();
  await expect.poll(async () => (await childOf("monday", "b"))?.nutrition?.kcal, { timeout: 20000 }).toBe(720);   // 2 × the re-checked 360
  const c = await childOf("monday", "b");
  expect(c).toMatchObject({ parentId: ITEM.id, source: "default", portion: { factor: 2 } });
  expect(((await get("custom_breakfasts")) || []).find((x) => x.id === ITEM.id).jcKcal).toBe(300);   // the list item is unchanged
});
