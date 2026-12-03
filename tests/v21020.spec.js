import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.102.0 (L1, Architect 3 Dec 18:05): open straight into the card. Tapping a FILLED meal row (e.g. "Change dinner")
// opens the picker with the card for the CURRENT item already shown, between the action buttons / search and the list —
// no extra tap on Edit Item. Tapping another list item swaps it. Empty rows ("Add …") open with no card until an item is
// tapped. Set Defaults: a filled row opens with the current default's card.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const url = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json" + NS;
const get = async (k) => { const v = await (await fetch(url(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(url(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
function week() { const base = new Date(2026, 6, 19), now = new Date(); const ws = new Date(base); ws.setDate(ws.getDate() + Math.floor((now - base) / (7 * 864e5)) * 7); return { key: "mealplan:" + ymd(ws) + ":jc", today: DAYS[now.getDay()], childKey: "eat_children:jc:" + ymd(ws) }; }
const POTATO = { id: "t_jacket_l1", name: "Jacket Potato L1", jcKcal: 500, beckKcal: 450, protein: 12, fat: 8, satFat: 3, addedSugar: 0, carbs: 80, fibre: 8, salt: 0.5, rating: "GOOD" };
const FISH = { id: "t_fish_l1", name: "Fish Pie L1", jcKcal: 550, beckKcal: 500, protein: 30, fat: 20, satFat: 8, addedSugar: 1, carbs: 50, fibre: 4, salt: 1.2, rating: "AMBER" };

async function setUp(page) {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  const w = week();
  await tab(page, "My Eating"); await page.waitForTimeout(500);
  await put("custom_meals", [POTATO, FISH, ...((await get("custom_meals")) || []).filter((x) => ![POTATO.id, FISH.id].includes(x.id))]);
  await put(w.key, { [w.today]: { d: POTATO.id } });
  await page.waitForTimeout(300); await fetch(url(w.childKey), { method: "DELETE", headers: H });
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Eating");
  return errors;
}
const inView = async (page, loc) => { const b = await loc.boundingBox(); expect(b).not.toBeNull(); expect(b.y).toBeGreaterThanOrEqual(0); expect(b.y).toBeLessThan(800); };

test("a filled row opens with its card already shown (360 px), between the buttons/search and the list — no Edit Item tap", async ({ page }) => {
  const errors = await setUp(page);
  await page.getByTestId("picker-trigger").filter({ hasText: POTATO.name }).first().click();
  const card = page.getByTestId("pick-edit-form");
  await expect(card).toBeVisible();
  await inView(page, card.getByTestId("edit-values"));
  await expect(card.getByTestId("edit-values")).toContainText("500 kcal");
  await expect(card.locator("#edit-qty")).toHaveValue("1");
  const search = await page.getByLabel("Search items").boundingBox(), c = await card.boundingBox(), list = await page.getByTestId("picker-results").boundingBox();
  expect(search.y + search.height).toBeLessThanOrEqual(c.y + 1);                                     // below the buttons / search …
  expect(c.y + c.height).toBeLessThanOrEqual(list.y + 1);                                            // … above the list
  await page.screenshot({ path: "test-results/v21020-shots/l1-filled-row-360.png" });
  expect(errors).toEqual([]);
});

test("tapping another list item swaps the card; Confirm swaps the row", async ({ page }) => {
  await setUp(page);
  await page.getByTestId("picker-trigger").filter({ hasText: POTATO.name }).first().click();
  await expect(page.getByTestId("pick-edit-form")).toBeVisible();
  await page.getByTestId("picker-results").getByRole("option", { name: new RegExp("^" + FISH.name) }).dispatchEvent("mousedown");
  await expect(page.getByTestId("pick-edit-form")).toHaveCount(0);
  await expect(page.getByTestId("pick-confirm-form")).toContainText(FISH.name);
  await page.getByTestId("pick-confirm").click();
  await expect(page.getByTestId("picker-trigger").filter({ hasText: FISH.name })).toHaveCount(1);
});

test("an empty row ('Add …') opens with no card until an item is tapped", async ({ page }) => {
  await setUp(page);
  await page.getByTestId("picker-trigger").filter({ hasText: /Add breakfast/ }).first().click();
  await expect(page.getByTestId("picker-results")).toBeVisible();
  await expect(page.getByTestId("pick-edit-form")).toHaveCount(0);
  await expect(page.getByTestId("pick-confirm-form")).toHaveCount(0);
  await page.screenshot({ path: "test-results/v21020-shots/l1-empty-row-360.png" });
});

test("Set Defaults: a filled row opens with the current default's card shown", async ({ page }) => {
  await setUp(page);
  await page.getByRole("button", { name: "Week", exact: true }).first().click();
  const trig = page.getByText("Set Defaults", { exact: true }).locator("xpath=..").getByTestId("picker-trigger");
  await trig.first().click();
  await page.getByTestId("picker-sheet").getByRole("option").first().dispatchEvent("mousedown");
  await page.getByTestId("pick-confirm").click();
  await expect(page.getByTestId("picker-sheet")).toHaveCount(0);
  await trig.first().click();
  const card = page.getByTestId("pick-confirm-form");
  await expect(card).toBeVisible();
  await inView(page, card.getByTestId("pick-values"));
});

test("a filled row opened into its card: 📷 Snap swaps the card for the camera (not the card again)", async ({ page }) => {
  await setUp(page);
  await page.getByTestId("picker-trigger").filter({ hasText: POTATO.name }).first().click();
  await expect(page.getByTestId("pick-edit-form")).toBeVisible();
  await page.getByTestId("act-snap").click();
  await expect(page.getByTestId("pick-edit-form")).toHaveCount(0);
  await expect(page.getByTestId("picker-snap")).toBeVisible();
  await expect(page.getByTestId("snap-take")).toBeVisible();
});
