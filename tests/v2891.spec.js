import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.89.0 (H1, JC 2 Dec, Architect 16:15): ONE confirm card for every way of choosing food. A list pick used to show a bare
// "How many portions?" panel; it now shows the same card as Snap / Upload / the Home overlay, and Re-check re-checks the
// list item's nutrition (F5 rules). v2.96.0 (K2): a changed Re-check on a list pick is for this meal only (no B6 prompt).
const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const get = async (k) => { const v = await (await fetch(KEY(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(KEY(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };
const reply = (obj) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify(obj) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }) });
const ITEM = { id: "t_hash", name: "2 Hash Browns & 2 Brown Toast", jcKcal: 420, beckKcal: 420, protein: 10, fat: 18, satFat: 3, addedSugar: 2, carbs: 52, fibre: 6, salt: 1.4, rating: "AMBER", servingDesc: "2 hash browns + 2 slices" };
const PARTS = ["food-card", "snap-portions", "snap-qty-total", "snap-rating", "additives-row", "snap-recheck-hint", "snap-actions"];

async function pickItem(page) {
  await put("custom_breakfasts", [ITEM, ...((await get("custom_breakfasts")) || [])]);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Eating");
  await page.getByTestId("picker-trigger").filter({ hasText: /Add breakfast/ }).first().click();
  await page.getByText("2 Hash Browns & 2 Brown Toast (420 kcal)").first().click();
  return page.getByTestId("pick-confirm-form");
}

test("a list pick shows the SAME confirm card (values, Add., Portions = kcal, rating, key, Re-check box, Confirm/Re-check/Back)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  const f = await pickItem(page);
  for (const id of PARTS) await expect(f.getByTestId(id === "food-card" ? "pick-card" : id)).toBeVisible();
  await expect(f.getByTestId("pick-values")).toContainText("420 kcal");
  await f.locator("#pick-qty").fill("2");
  await expect(f.getByTestId("snap-qty-total")).toHaveText("= 840 kcal");
  await expect(f.getByRole("button", { name: "↻ Re-check" })).toBeVisible();
  await f.screenshot({ path: "test-results/v2891-shots/h1-list-pick-card.png" });
  await f.getByTestId("pick-confirm").click();
  await expect(page.getByTestId("picker-trigger").filter({ hasText: "2 Hash Browns" }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("Re-check on a list item: starts from the saved values; changed values → this meal only, no 'Also update' prompt (v2.96.0, K2)", async ({ page }) => {
  await openApp(page);
  const bodies = [];
  await page.route("https://api.anthropic.com/**", (r) => { const t = r.request().postData() || ""; if (!/from the person's list \(no photo\)/.test(t)) return r.fallback(); bodies.push(JSON.parse(t)); return r.fulfill(reply({ isFood: true, name: ITEM.name, kcal: 480, protein: 11, fat: 21, satFat: 3.5, addedSugar: 2, carbs: 58, fibre: 6, salt: 1.6, basis: "item", portionsOf: 1, change: "Hash browns are usually 2 × 120 kcal when oven-baked" })); });
  const f = await pickItem(page);
  await f.getByLabel("Enter any differences in weight or information").fill("oven baked");
  await f.getByRole("button", { name: "↻ Re-check" }).click();
  await expect(f.getByTestId("snap-change")).toHaveText("Re-check: Hash browns are usually 2 × 120 kcal when oven-baked");
  await expect(f.getByTestId("pick-values")).toContainText("480 kcal");
  expect(bodies[0].temperature).toBe(0);
  expect(bodies[0].messages[0].content).toContain('"kcal":420');                 // started from the saved values
  expect(bodies[0].messages[0].content).toContain("oven baked");
  const dialogs = []; page.on("dialog", (d) => { dialogs.push(d.message()); d.accept(); });
  await f.getByTestId("pick-confirm").click();
  await expect(page.getByText(/Added for this meal only/)).toBeVisible();
  expect(dialogs).toEqual([]);                                                                  // K2: no "Also update in your list?" for list picks
  expect(((await get("custom_breakfasts")) || []).find((x) => x.id === "t_hash").jcKcal).toBe(420);   // the list item is unchanged
});

test("Re-check changed: logged for this meal only with the re-checked values; the list item unchanged", async ({ page }) => {
  await openApp(page);
  await page.route("https://api.anthropic.com/**", (r) => { const t = r.request().postData() || ""; if (!/from the person's list \(no photo\)/.test(t)) return r.fallback(); return r.fulfill(reply({ isFood: true, name: ITEM.name, kcal: 480, protein: 11, fat: 21, satFat: 3.5, addedSugar: 2, carbs: 58, fibre: 6, salt: 1.6, change: "bigger slices" })); });
  const f = await pickItem(page);
  await f.getByRole("button", { name: "↻ Re-check" }).click();
  await expect(f.getByTestId("snap-change")).toBeVisible();
  page.once("dialog", (d) => d.dismiss());
  await f.getByTestId("pick-confirm").click();
  await expect(page.getByText(/Added for this meal only/)).toBeVisible();
  expect(((await get("custom_breakfasts")) || []).find((x) => x.id === "t_hash").jcKcal).toBe(420);
});

test("the Home overlay and My Eating's Snap use the same card", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page);
  await page.getByTestId("home-snap-tile").click();
  await page.getByTestId("wit-choose").locator("input").setInputFiles(PNG);
  await page.getByTestId("share-eat").click(); await page.getByTestId("wit-eat-check").click();
  for (const id of PARTS) await expect(page.getByTestId(id === "food-card" ? "wit-eat-card" : id).first()).toBeVisible();
  await page.getByTestId("wit-eat-card").getByRole("button", { name: "Cancel", exact: true }).click();
  await tab(page, "My Eating");
  await page.getByTestId("picker-trigger").first().click(); await page.getByTestId("act-snap").click();
  const box = page.getByTestId("picker-sheet").getByTestId("picker-snap");
  await box.getByTestId("snap-take").locator("input[type=file]").setInputFiles(PNG);
  for (const id of PARTS) await expect(box.getByTestId(id === "food-card" ? "snap-card" : id)).toBeVisible();
});
