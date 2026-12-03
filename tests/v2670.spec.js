import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.67.0 (Architect 30 Nov 19:00, B6): Snap matched a list item AND its per-portion values differ → Confirm asks
// "Also update [item] in your list for next time?" with the values side by side. Yes → the list item takes the Snap's
// PER-PORTION values (never × Portions) in the same save; No → today only. Past days never change.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const url = (k) => "http://127.0.0.1:9000/data/" + k.replace(/[.#$/[\]]/g, "_") + ".json" + NS;
const getKey = async (k) => { const v = await (await fetch(url(k), { headers: { Authorization: "Bearer owner" } })).json(); return v == null ? null : JSON.parse(v); };
const setKey = (k, obj) => fetch(url(k), { method: "PUT", headers: { Authorization: "Bearer owner" }, body: JSON.stringify(JSON.stringify(obj)) });
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };
const ITEM = { id: "t_b6", name: "Test B6 Granola", jcKcal: 300, beckKcal: 300, protein: 8, satFat: 2, addedSugar: 6, salt: 0.2, rating: "GOOD" };
const day = (page, d) => page.getByRole("button", { name: new RegExp("^" + d + "( \\d+)?$") }).first();
const item = async () => (await getKey("custom_breakfasts")).find((x) => x.id === ITEM.id);

async function snapRow(page, d, kcal, qty) {
  await day(page, d).click();
  await page.getByTestId("picker-trigger").first().click(); await page.getByTestId("act-snap").click();
  const box = page.getByTestId("picker-snap");
  await box.getByTestId("snap-take").locator("input").setInputFiles(PNG);
  await expect(box.getByTestId("snap-matched")).toHaveText("✓ Matched: Test B6 Granola");
  if (qty) await box.getByTestId("snap-qty").fill(qty);
  return box;
}

test.beforeEach(async ({ page }) => {
  await openApp(page);
  await setKey("custom_breakfasts", [ITEM, ...((await getKey("custom_breakfasts")) || [])]);
  await page.route("https://api.anthropic.com/**", (r) => /Analyze this food portion/.test(r.request().postData() || "")
    ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ content: [{ type: "text", text: JSON.stringify({ isFood: true, name: "Test B6 Granola", kcal: page._kcal || 380, protein: 8, satFat: 2, addedSugar: 6, salt: 0.2, countSeen: 1 }) }] }) })
    : r.fallback());
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Eating");
  // a past day already has it (its own copy, 300 kcal)
  await day(page, "Sun").click();
  await page.getByTestId("picker-trigger").first().click();
  await page.getByTestId("picker-sheet").getByRole("option", { name: /^Test B6 Granola/ }).dispatchEvent("mousedown");
  await page.getByTestId("pick-confirm").click();
  await expect(page.getByTestId("day-summary").getByTestId("sum-day")).toHaveText("Day Calories: 300");
});

test("values differ → Yes: the list item takes the PER-PORTION values; the past day keeps its copy", async ({ page }) => {
  const box = await snapRow(page, "Mon", 380, "2");
  let msg = ""; page.once("dialog", (d) => { msg = d.message(); d.accept(); });
  await box.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect.poll(() => msg).toContain("Also update “Test B6 Granola” in your list for next time?");
  expect(msg).toContain("Your list: 300 kcal · Snap: 380 kcal");
  await expect.poll(async () => (await item()).jcKcal).toBe(380);                // per portion, not × 2
  await day(page, "Sun").click();
  await expect(page.getByTestId("day-summary").getByTestId("sum-day")).toHaveText("Day Calories: 300");   // past day unchanged
});

test("values differ → No: today only, the list item unchanged", async ({ page }) => {
  const box = await snapRow(page, "Mon", 380);
  page.once("dialog", (d) => d.dismiss());
  await box.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.getByTestId("picker-snap")).toHaveCount(0);
  expect((await item()).jcKcal).toBe(300);
});

test("values within tolerance (305 vs 300 kcal) → no question", async ({ page }) => {
  page._kcal = 305;
  const box = await snapRow(page, "Mon", 305);
  let asked = false; page.on("dialog", (d) => { asked = true; d.dismiss(); });
  await box.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.getByTestId("picker-snap")).toHaveCount(0);
  expect(asked).toBe(false);
  expect((await item()).jcKcal).toBe(300);
});
