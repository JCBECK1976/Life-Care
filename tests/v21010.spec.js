import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.101.0 (K7, Architect 3 Dec 15:05; JC 3 Dec): building a combination in Update Lists → Build a meal. Every item in a
// selection list is 1 portion, whatever it's made of. Each food has its own QUANTITY box (× 2), default 1; the item's
// totals = Σ food × quantity; "How many portions does this make?" now starts at 1 (JC: still changeable, e.g. a bake that
// serves 4), so "2 eggs + 2 toast" is saved as 1 portion with the summed values. The quantities show when the item is
// opened (viewing and editing). Existing list items are untouched (no migration).
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const url = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json" + NS;
const get = async (k) => { const v = await (await fetch(url(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(url(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
function week() { const base = new Date(2026, 6, 19), now = new Date(); const ws = new Date(base); ws.setDate(ws.getDate() + Math.floor((now - base) / (7 * 864e5)) * 7); return { today: DAYS[now.getDay()], childKey: "eat_children:jc:" + ymd(ws), date: ymd(now) }; }
const EGG = { id: "t_egg7", name: "Egg K7", jcKcal: 70, beckKcal: 70, protein: 6, fat: 5, satFat: 1.5, addedSugar: 0, carbs: 0, fibre: 0, salt: 0.2, rating: "GOOD" };
const TOAST = { id: "t_toast7", name: "Toast K7", jcKcal: 90, beckKcal: 90, protein: 3, fat: 1, satFat: 0.2, addedSugar: 1, carbs: 16, fibre: 2, salt: 0.4, rating: "GOOD" };
const KEEP = { id: "t_keep7", name: "Old combo K7", jcKcal: 500, beckKcal: 500, protein: 20, satFat: 5, addedSugar: 3, rating: "AMBER", ingredients: ["2 eggs", "2 toast"] };
const saved = async () => ((await get("custom_breakfasts")) || []).find((x) => x.name === "Eggs on toast K7");

async function setUp(page) {
  const { errors } = await openApp(page);
  const others = ((await get("custom_breakfasts")) || []).filter((x) => ![EGG.id, TOAST.id, KEEP.id].includes(x.id) && x.name !== "Eggs on toast K7");
  await put("custom_breakfasts", [EGG, TOAST, KEEP, ...others]);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Eating"); await page.getByRole("button", { name: "Update Eating Lists" }).click();
  const ul = page.getByTestId("update-lists"); await ul.getByRole("tab", { name: "Build a meal" }).click();
  return { errors, ul, mb: ul.getByTestId("meal-builder") };
}
async function add(mb, name) { const s = mb.getByLabel("Search available items"); await s.fill(name); await mb.getByTestId("avail-own").filter({ hasText: name }).first().click(); }

test("build '2 eggs + 2 toast': each food has a × quantity box (default 1); portions-it-makes starts at 1; saved = 1 portion with the summed values", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors, ul, mb } = await setUp(page);
  await add(mb, "Egg K7"); await add(mb, "Toast K7");
  for (const n of ["Egg K7", "Toast K7"]) {
    const card = mb.getByTestId("meal-comp").filter({ hasText: n });
    await expect(card.getByTestId("meal-comp-times")).toHaveText("×");                                  // a quantity, shown as ×
    await expect(card.getByLabel("Quantity of " + n)).toHaveValue("1");                                  // default 1
  }
  await mb.getByLabel("Quantity of Egg K7").fill("2"); await mb.getByLabel("Quantity of Toast K7").fill("2");
  await mb.getByLabel("Meal name").fill("Eggs on toast K7");
  await expect(mb.getByLabel(/How many portions/)).toHaveValue("1");                                     // JC: starts at 1, still changeable
  await expect(mb.getByTestId("meal-per-portion")).toContainText("320 kcal");                           // 2 × 70 + 2 × 90
  await mb.screenshot({ path: "test-results/v21010-shots/k7-build-360.png" });
  await mb.getByRole("button", { name: "Next" }).click();
  await ul.getByRole("button", { name: "Save", exact: true }).click();
  await expect.poll(async () => (await saved())?.jcKcal).toBe(320);
  const it = await saved();
  expect(it).toMatchObject({ jcKcal: 320, beckKcal: 320, protein: 18, meal: { serves: 1 } });
  expect(it.meal.components.map((c) => [c.name, Number(c.amount), c.unit])).toEqual([["Egg K7", 2, "portion"], ["Toast K7", 2, "portion"]]);
  const old = ((await get("custom_breakfasts")) || []).find((x) => x.id === KEEP.id);                    // existing items untouched (no migration;
  expect(old).toMatchObject(KEEP); expect(old.meal).toBeUndefined();                                       //  the app's older load-time "portion" label aside)
  expect(errors).toEqual([]);
});

test("opening the combination shows the quantities (viewing and editing)", async ({ page }) => {
  const { mb, ul } = await setUp(page);
  await add(mb, "Egg K7"); await add(mb, "Toast K7");
  await mb.getByLabel("Quantity of Egg K7").fill("2"); await mb.getByLabel("Quantity of Toast K7").fill("2");
  await mb.getByLabel("Meal name").fill("Eggs on toast K7");
  await mb.getByRole("button", { name: "Next" }).click();
  await ul.getByRole("button", { name: "Save", exact: true }).click();
  await expect.poll(async () => (await saved())?.jcKcal).toBe(320);
  await ul.getByRole("tab", { name: "Single item" }).click().catch(() => {});
  const row = page.getByTestId("list-row").filter({ hasText: "Eggs on toast K7" }).first();
  await row.getByRole("button", { name: "Open" }).first().click();
  const v = page.getByTestId("item-view");
  await expect(v.getByTestId("view-meal")).toContainText("Egg K7 × 2");
  await expect(v.getByTestId("view-meal")).toContainText("Toast K7 × 2");
  await v.screenshot({ path: "test-results/v21010-shots/k7-view.png" });
  await v.getByRole("button", { name: "Edit meal" }).click();
  await expect(page.getByLabel("Quantity of Egg K7")).toHaveValue("2");
  await expect(page.getByLabel("Quantity of Toast K7")).toHaveValue("2");
});

test("pick the combination in My Eating with Portions 2 → double (640 kcal)", async ({ page }) => {
  const { mb, ul } = await setUp(page);
  await add(mb, "Egg K7"); await add(mb, "Toast K7");
  await mb.getByLabel("Quantity of Egg K7").fill("2"); await mb.getByLabel("Quantity of Toast K7").fill("2");
  await mb.getByLabel("Meal name").fill("Eggs on toast K7");
  await mb.getByRole("button", { name: "Next" }).click();
  await ul.getByRole("button", { name: "Save", exact: true }).click();
  await expect.poll(async () => (await saved())?.jcKcal).toBe(320);
  const id = (await saved()).id;
  await page.getByTestId("picker-trigger").filter({ hasText: /Add breakfast/ }).first().click();
  await page.getByTestId("picker-sheet").getByText("Eggs on toast K7 (320 kcal)").first().click();
  const f = page.getByTestId("pick-confirm-form");
  await f.getByTestId("snap-portions").getByRole("button", { name: "2", exact: true }).click();
  await expect(f.getByTestId("snap-qty-total")).toHaveText("= 640 kcal");
  await f.getByTestId("pick-confirm").click();
  await expect.poll(async () => { const d = await get(week().childKey); const c = d && Object.values(d.children || {}).find((x) => x.parentId === id); return c && c.nutrition.kcal; }).toBe(640);
});
