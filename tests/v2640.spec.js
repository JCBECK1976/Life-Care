import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.64.0 (Architect 30 Nov, B6): (1) PROOF that a day's entry keeps its OWN copy: editing the list item later never
// changes a past day. (2) Snap shows "✓ Matched: [item]" when the food it sees is in your list for that meal.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const url = (k) => "http://127.0.0.1:9000/data/" + k.replace(/[.#$/[\]]/g, "_") + ".json" + NS;
const getKey = async (k) => { const v = await (await fetch(url(k), { headers: { Authorization: "Bearer owner" } })).json(); return v == null ? null : JSON.parse(v); };
const setKey = (k, obj) => fetch(url(k), { method: "PUT", headers: { Authorization: "Bearer owner" }, body: JSON.stringify(JSON.stringify(obj)) });
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const ITEM = { id: "t_copy", name: "Test Copy Granola", jcKcal: 300, beckKcal: 280, protein: 8, satFat: 2, addedSugar: 6, rating: "GOOD" };
const sun = (page) => page.getByRole("button", { name: /^Sun( \d+)?$/ }).first();

test("editing a list item later never changes a day it was already eaten on (the day keeps its own copy)", async ({ page }) => {
  await openApp(page);
  await setKey("custom_breakfasts", [ITEM, ...((await getKey("custom_breakfasts")) || [])]);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Eating"); await sun(page).click();
  await page.getByTestId("picker-trigger").first().click();
  await page.getByTestId("picker-sheet").getByRole("option", { name: /^Test Copy Granola/ }).dispatchEvent("mousedown");
  await page.getByTestId("pick-confirm").click();
  await expect(page.getByTestId("day-summary").getByTestId("sum-day")).toHaveText("Day Calories: 300");
  const list = await getKey("custom_breakfasts"); list.find((x) => x.id === ITEM.id).jcKcal = 900; list.find((x) => x.id === ITEM.id).name = "Renamed Granola";
  await setKey("custom_breakfasts", list);                                                            // the list item is edited
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Eating"); await sun(page).click();
  await expect(page.getByTestId("day-summary").getByTestId("sum-day")).toHaveText("Day Calories: 300");   // unchanged
  await expect(page.getByTestId("picker-trigger").first()).toContainText("Test Copy Granola");          // its own name too
});

test("Snap: '✓ Matched: [item]' when the food is in your list for that meal; nothing when it isn't", async ({ page }) => {
  await openApp(page);
  await setKey("custom_breakfasts", [ITEM, ...((await getKey("custom_breakfasts")) || [])]);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  let name = "Test Copy Granola";
  await page.route("https://api.anthropic.com/**", (r) => /Analyze this food portion/.test(r.request().postData() || "") ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ content: [{ type: "text", text: JSON.stringify({ isFood: true, name, kcal: 310, protein: 8, satFat: 2, countSeen: 1 }) }] }) }) : r.fallback());
  await tab(page, "My Eating"); await sun(page).click();
  for (const [n, matched] of [["Test Copy Granola", true], ["Something Else", false]]) {
    name = n;
    await page.getByTestId("picker-trigger").first().click(); await page.getByTestId("act-snap").click();
    const box = page.getByTestId("picker-snap");
    await box.locator("label", { hasText: "📷 Take photo" }).locator("input").setInputFiles({ name: "p.png", mimeType: "image/png", buffer: PNG });
    await expect(box.getByTestId("snap-values")).toBeVisible();
    if (matched) await expect(box.getByTestId("snap-matched")).toHaveText("✓ Matched: Test Copy Granola");
    else await expect(box.getByTestId("snap-matched")).toHaveCount(0);
    await box.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.getByTestId("picker-sheet").getByRole("button", { name: "Close the list" }).click();
  }
});
