import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { distinctAdditives, addTotalText } from "../src/components/Additives.jsx";

// v2.77.0 (Architect 1 Dec 12:10, E2): the day / week Nutrition Overview get an "Add." column after salt — item rows show
// the additive count ("?" when not known), total rows the number of DISTINCT additives ("+?" when an item's are not
// known); the key under the table; no additives in "Daily Percentage of Recommendations" (no official guideline).
// Item-row numbers coloured as C1 (NutriNum); total and +/- rows keep their personal-target colours.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const url = (k) => "http://127.0.0.1:9000/data/" + k.replace(/[.#$/[\]]/g, "_") + ".json" + NS;
const getKey = async (k) => { const v = await (await fetch(url(k), { headers: { Authorization: "Bearer owner" } })).json(); return v == null ? null : JSON.parse(v); };
const setKey = (k, obj) => fetch(url(k), { method: "PUT", headers: { Authorization: "Bearer owner" }, body: JSON.stringify(JSON.stringify(obj)) });
function thisWeek() {
  const base = new Date(2026, 6, 19), now = new Date();
  const ws = new Date(base); ws.setDate(ws.getDate() + Math.floor((now - base) / (7 * 864e5)) * 7);
  const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  return { key: "mealplan:" + ymd(ws) + ":jc", childKey: "eat_children:jc:" + ymd(ws) };
}
const A = { id: "t_add_a", name: "Barcode Cereal", jcKcal: 650, beckKcal: 600, protein: 40, satFat: 4.4, carbs: 80, fibre: 2, salt: 1.25, grams: 100, rating: "GOOD", additives_tags: ["en:e330", "en:e250"] };
const B = { id: "t_add_b", name: "Photo Sandwich", jcKcal: 400, beckKcal: 380, protein: 20, satFat: 3, carbs: 40, fibre: 4, salt: 1, rating: "GOOD" };

test("distinct additives and the total text", () => {
  expect(distinctAdditives([["en:e330", "en:e250"], ["en:e330"], undefined])).toMatchObject({ n: 2, high: 1, unknown: true, known: true });
  expect(addTotalText([["en:e330"], ["en:e330", "en:e211"]])).toBe("2");
  expect(addTotalText([["en:e330"], null])).toBe("1 +?");
  expect(addTotalText([null, undefined])).toBe("?");
  expect(addTotalText([])).toBe("-");
});

test("day Nutrition Overview: Add. column, coloured item numbers, key; no additives in the percentages", async ({ page }) => {
  const { errors } = await openApp(page);
  const { key, childKey } = thisWeek();
  await setKey("custom_breakfasts", [A, ...((await getKey("custom_breakfasts")) || [])]);
  await setKey("custom_lunches", [B, ...((await getKey("custom_lunches")) || [])]);
  await setKey(key, { sunday: { b: A.id, l: B.id } });
  await page.waitForTimeout(300); await fetch(url(childKey), { method: "DELETE", headers: { Authorization: "Bearer owner" } }); await page.reload();
  await tab(page, "My Eating");
  await page.getByRole("button", { name: /^Sun( \d+)?$/ }).first().click();
  await page.getByRole("button", { name: "Day full breakdown" }).click();
  const t = page.locator('[data-testid="nutrition-table"][data-day="1"]');
  await expect(t.locator("thead th").last()).toHaveText("Add.");
  const rowA = t.locator("tr", { hasText: "Barcode Cereal" }), rowB = t.locator("tr", { hasText: "Photo Sandwich" });
  await expect(rowA.getByTestId("add-cell")).toHaveText("2");
  await expect(rowB.getByTestId("add-cell")).toHaveText("?");
  await expect(rowA.getByTestId("nut-satFat")).toHaveAttribute("data-level", "medium");      // 4.4 g per 100 g
  await expect(rowA.getByTestId("nut-protein")).toHaveAttribute("data-level", "good");       // 40 g × 4 / 650 kcal ≥ 20%
  await expect(t.locator("tfoot tr").first().getByTestId("add-total")).toHaveText("2 +?");
  await expect(page.getByTestId("nutri-key").first()).toContainText("Add. = additives");
  await expect(page.getByText("Daily Percentage of Recommendations").locator("..")).not.toContainText(/Add/);
  expect(errors).toEqual([]);
});
