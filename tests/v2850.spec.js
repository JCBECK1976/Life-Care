import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { parseClasses, proposalFor, BATCH } from "../src/lib/refreshAdditives.js";

// v2.85.0 (G1 + G5, JC 2 Dec, Architect 07:10/07:08).
// G1 root cause: Refresh additives sent ALL items in ONE request and parsed the reply all-or-nothing; a real list (100+
// items) is cut off at the token limit, so every item came back "Not sure what it is → stays ?". Now batches of BATCH,
// every complete row counts, and the same request returns the additives (G2). Proposals ticked by default; nothing to
// propose → a count "N unknown — kept as ?". G5: the item card and the My Eating row card show an Additives row.
const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const get = async (k) => { const v = await (await fetch(KEY(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(KEY(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
// the open.spec helpers (a selection for today)
const NS = "?ns=life-care-app-64d04-default-rtdb";
const url = (k) => "http://127.0.0.1:9000/data/" + k + ".json" + NS;
const getKey = async (k) => { const v = await (await fetch(url(k), { headers: { Authorization: "Bearer owner" } })).json(); return v == null ? null : JSON.parse(v); };
const setKeyO = (k, obj) => fetch(url(k), { method: "PUT", headers: { Authorization: "Bearer owner" }, body: JSON.stringify(JSON.stringify(obj)) });
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
function thisWeek() { const base = new Date(2026, 6, 19), now = new Date(); const ws = new Date(base); ws.setDate(ws.getDate() + Math.floor((now - base) / (7 * 864e5)) * 7); return { key: "mealplan:" + ymd(ws) + ":jc", today: DAYS[now.getDay()], childKey: "eat_children:jc:" + ymd(ws), date: ymd(now) }; }
async function childOf(day, slot) { const w = thisWeek(); const doc = await getKey(w.childKey); return doc ? doc.children["c_" + w.date + "_" + slot] || null : null; }
async function freshReload(page) { await page.waitForTimeout(300); await fetch(url(thisWeek().childKey), { method: "DELETE", headers: { Authorization: "Bearer owner" } }); await page.reload(); }

const reply = (text, stop) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text }], stop_reason: stop || "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }) });
const KNOWN = { "KitKat 2-Finger": { packaged: true, brand: "Nestle", additives: ["E322", "E500"], additivesSource: "estimate" }, "Porridge with berries": { packaged: false, additives: [], additivesSource: "n/a" },
  "2 boiled eggs": { packaged: false, additives: [], additivesSource: "n/a" }, "Brooklea Protein Pudding": { packaged: true, brand: "Brooklea", additives: ["E1442", "E407", "E955"], additivesSource: "estimate" },
  "Grenade Carb Killa": { packaged: true, brand: "Grenade", additives: ["E322", "E955", "E422"], additivesSource: "estimate" } };

test("unit (the root cause): a reply cut off at the token limit, or with text after the array, still gives every complete row", () => {
  const rows = Array.from({ length: 30 }, (_, i) => ({ i, packaged: i % 2 === 0, brand: "", additives: i % 2 ? [] : ["E322"], additivesSource: i % 2 ? "n/a" : "estimate" }));
  const full = JSON.stringify(rows);
  expect(parseClasses(full.slice(0, Math.floor(full.length * 0.6)), 30).filter(Boolean).length).toBeGreaterThan(15);   // v2.83.0: 0
  expect(parseClasses("Here:\n```json\n" + full + "\n```\nNote: [i] is the index.", 30).filter(Boolean).length).toBe(30);   // v2.83.0: 0
  expect(BATCH).toBeLessThanOrEqual(25);
  expect(proposalFor({ name: "KitKat 2-Finger" }, { packaged: true, brand: "Nestle", additives: ["E322", "E500"], additivesSource: "estimate" }, [])).toMatchObject({ kind: "estimate", tick: true, text: "Add. 2 (est.): E322, E500" });
  expect(proposalFor({ name: "Porridge" }, { packaged: false }, null)).toMatchObject({ kind: "na", tick: true, text: "Add. – home-made/whole" });
});

test("Refresh additives with 45 items (3 batches): KitKat est., porridge/eggs –, pudding est., Grenade est.; ticked by default; unknowns collapsed; saved", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  const names = Object.keys(KNOWN).concat(Array.from({ length: 40 }, (_, i) => "Mystery item " + (i + 1)));
  await put("custom_snacks", names.map((n, i) => ({ id: "s" + i, name: n, jcKcal: 100, beckKcal: 100, rating: "AMBER", ragFreq: "Weekly" })));
  for (const k of ["custom_breakfasts", "custom_lunches", "custom_meals"]) await put(k, []);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  const batches = [];
  await page.route("https://api.anthropic.com/**", (r) => { const t = r.request().postData() || ""; if (!/For each food below decide/.test(t)) return r.fallback();
    const text = JSON.parse(t).messages[0].content, foods = [...text.split("Foods: ")[1].matchAll(/(\d+)\. ([^;]+)/g)]; batches.push(foods.length);
    const rows = foods.map(([, i, n]) => Object.assign({ i: +i }, KNOWN[n.trim()] || { packaged: null, brand: "", additives: null, additivesSource: "" }));
    return r.fulfill(reply(JSON.stringify(rows))); });
  await page.route(/openfoodfacts\.org/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"products":[]}' }));
  await tab(page, "My Eating");
  await page.getByRole("button", { name: "Update Eating Lists" }).click();
  await page.getByTestId("refresh-additives").click();
  const rev = page.getByTestId("refresh-additives-review");
  await expect(rev.getByTestId("refresh-additives-explain")).toContainText("home-made and whole foods get");
  expect(batches.every((n) => n <= 20)).toBe(true); expect(batches.length).toBeGreaterThanOrEqual(3);
  const row = (n) => rev.getByTestId("refresh-row").filter({ hasText: n });
  await expect(row("KitKat 2-Finger")).toContainText("Add. 2 (est.): E322, E500");
  await expect(row("Porridge with berries")).toContainText("Add. – home-made/whole");
  await expect(row("2 boiled eggs")).toContainText("Add. – home-made/whole");
  await expect(row("Brooklea Protein Pudding")).toContainText("(est.)");
  await expect(row("Grenade Carb Killa")).toContainText("(est.)");
  for (const n of Object.keys(KNOWN)) await expect(row(n).getByRole("checkbox")).toBeChecked();
  await expect(rev.getByTestId("refresh-unknown")).toHaveText("40 unknown — kept as ?");
  await expect(rev.getByTestId("refresh-row")).toHaveCount(5);
  await page.screenshot({ path: "test-results/v2850-shots/g1-refresh.png" });
  await page.getByTestId("refresh-additives-save").click();
  await expect(page.getByTestId("refresh-additives-msg")).toContainText("Additives saved for 5 items");
  const by = Object.fromEntries((await get("custom_snacks")).map((x) => [x.name, x]));
  expect(by["KitKat 2-Finger"]).toMatchObject({ additivesSource: "estimate", additives: ["en:e322", "en:e500"], rating: "AMBER" });
  expect(by["2 boiled eggs"].additivesSource).toBe("n/a");
  expect(by["Mystery item 1"].additivesSource).toBeUndefined();
  expect(errors).toEqual([]);
});

test("G5: the item card shows an Additives row after Nutrition (N: E-numbers / – / ?), and the My Eating row card too", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page);
  await put("custom_snacks", [
    { id: "a1", name: "KitKat 2-Finger", jcKcal: 107, beckKcal: 107, rating: "AMBER", additives: ["en:e322", "en:e500"], additives_tags: ["en:e322", "en:e500"], additivesSource: "estimate" },
    { id: "a2", name: "Apple", jcKcal: 60, beckKcal: 60, rating: "GOOD", additivesSource: "n/a" },
    { id: "a3", name: "Old item", jcKcal: 100, beckKcal: 100, rating: "AMBER" }]);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Eating");
  await page.getByRole("button", { name: "Update Eating Lists" }).click();
  const open = async (n) => { await page.getByText(n, { exact: false }).first().locator("xpath=ancestor::*[.//button[normalize-space()='Open']][1]").getByRole("button", { name: "Open" }).first().click(); return page.getByTestId("item-view"); };
  let v = await open("KitKat 2-Finger (107 kcal)");
  await expect(v.getByTestId("view-additives")).toContainText("2: E322");
  await expect(v.getByTestId("view-additives")).toContainText("(est.)");
  const order = await v.locator("[data-testid]").evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")));
  expect(order.indexOf("view-additives")).toBeGreaterThan(order.indexOf("view-kcal"));
  await v.screenshot({ path: "test-results/v2850-shots/g5-item-card.png" });
  const shut = async () => { await page.getByTestId("item-view").getByRole("button", { name: /close/i }).first().click(); await expect(page.getByTestId("item-view")).toHaveCount(0); };
  await shut();
  v = await open("Apple (60 kcal)"); await expect(v.getByTestId("view-additives")).toContainText("– home-made/whole");   // + the H2 box (v2.90.0)
  await shut();
  v = await open("Old item (100 kcal)"); await expect(v.getByTestId("view-additives")).toContainText("? not known yet");
  // the My Eating row card ("Change snack" etc.) of a selection of that item
  await shut();
  const { key, today } = thisWeek();
  await put("custom_meals", [{ id: "m1", name: "KitKat dinner test", jcKcal: 107, beckKcal: 107, rating: "AMBER", additives: ["en:e322", "en:e500"], additives_tags: ["en:e322", "en:e500"], additivesSource: "estimate" }]);
  await setKeyO(key, { [today]: { d: "m1" } });
  await freshReload(page); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 }); await tab(page, "My Eating");
  await page.locator('[data-testid=picker-trigger]:has([data-testid=row-icon]:text-is("✎"))').first().click(); await page.getByTestId("act-edit").click();
  const ar = page.getByTestId("pick-edit-form").getByTestId("additives-row");                     // v2.97.0 (K1): the shared card
  await expect(ar).toContainText("Add. 2 (est.)");
  await ar.getByTestId("additives-chip").click();
  await expect(ar.getByTestId("additives-list")).toContainText("E322");
});
