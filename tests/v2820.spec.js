import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { proposalFor, applyProposal, parseClasses, needsRefresh } from "../src/lib/refreshAdditives.js";

// v2.82.0 (F7, Architect 1 Dec 23:45 + 23:40): Update Lists → "🧪 Refresh additives": every list item whose additives
// aren't known is classified (home-made / whole → "–") or matched on Open Food Facts by brand + name. Proposals are shown;
// only ticked ones are saved; a WEAK match is never offered; ratings never change. Re-rate all lists / Re-check nutrition
// refresh additives too (same rules, confident only).
const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const get = async (k) => { const v = await (await fetch(KEY(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(KEY(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const reply = (text) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }) });
const HIT = { product_name: "Ready Salted Crisps", brands: "Walkers", code: "1", nutriments: { "energy-kcal_100g": 530 }, additives_tags: ["en:e621", "en:e330"] };
const ITEMS = [
  { id: "s_crisps", name: "Walkers Ready Salted Crisps", jcKcal: 130, beckKcal: 130, rating: "AMBER", ragFreq: "Weekly" },
  { id: "s_apple", name: "Apple", jcKcal: 60, beckKcal: 60, rating: "GOOD", ragFreq: "Daily" },
  { id: "s_bar", name: "Mystery protein bar", jcKcal: 200, beckKcal: 200, rating: "AMBER", ragFreq: "Weekly" },
];

test("unit: whole food → '–' ticked; confident match ticked; weak/none never offered; only the additives change", () => {
  const na = proposalFor(ITEMS[1], { packaged: false, brand: "" }, null);
  expect(na).toMatchObject({ kind: "na", tick: true });
  const m = proposalFor(ITEMS[0], { packaged: true, brand: "Walkers" }, [HIT]);
  expect(m).toMatchObject({ kind: "match", tick: true, match: "Walkers Ready Salted Crisps" });
  expect(proposalFor(ITEMS[2], { packaged: true, brand: "" }, [HIT])).toMatchObject({ kind: "none", tick: false });
  const saved = applyProposal(ITEMS[0], m);
  expect(saved).toMatchObject({ rating: "AMBER", ragFreq: "Weekly", jcKcal: 130, additivesSource: "off-match", additives: ["en:e621", "en:e330"] });
  expect(applyProposal(ITEMS[2], proposalFor(ITEMS[2], null, null))).toBe(ITEMS[2]);
  expect(needsRefresh(ITEMS[0])).toBe(true); expect(needsRefresh(saved)).toBe(false);
  expect(parseClasses('[{"i":0,"packaged":true,"brand":"Walkers"},{"i":1,"packaged":false}]', 3)).toEqual([{ packaged: true, brand: "Walkers", additives: null, additivesSource: "" }, { packaged: false, brand: "", additives: null, additivesSource: "" }, null]);   // v2.85.0: + additives
});

test("Update Lists → Refresh additives: proposals shown, weak not offered, ticked saved, ratings unchanged", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  await put("custom_snacks", ITEMS);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await page.route("https://api.anthropic.com/**", (r) => { const t = r.request().postData() || ""; if (!/branded or packaged\/processed product/.test(t)) return r.fallback();
    const text = JSON.parse(t).messages[0].content, foods = [...text.split("Foods: ")[1].matchAll(/(\d+)\. ([^;]+)/g)];
    return r.fulfill(reply(JSON.stringify(foods.map(([, i, n]) => ({ i: +i, packaged: !/^Apple$/.test(n.trim()), brand: /Walkers/.test(n) ? "Walkers" : "" }))))); });
  await page.route(/openfoodfacts\.org/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ products: [HIT] }) }));
  await tab(page, "My Eating");
  await page.getByRole("button", { name: "Update Eating Lists" }).click();
  await page.getByTestId("refresh-additives").click();
  const rev = page.getByTestId("refresh-additives-review");
  await expect(rev).toBeVisible();
  const row = (n) => rev.getByTestId("refresh-row").filter({ hasText: n });
  await expect(row("Walkers Ready Salted Crisps")).toContainText("Add. 2: matched Walkers Ready Salted Crisps");   // v2.85.0 (G1) wording
  await expect(row("Apple")).toContainText("Add. –");
  await expect(row("Mystery protein bar")).toHaveCount(0);                                // v2.85.0 (G1): nothing to propose → only counted
  await expect(rev.getByTestId("refresh-unknown")).toContainText("unknown — kept as ?");
  await page.screenshot({ path: "test-results/v2820-shots/f7-refresh-additives.png", fullPage: false });
  await row("Apple").getByRole("checkbox").uncheck();                                   // the person decides
  await page.getByTestId("refresh-additives-save").click();
  await expect(page.getByTestId("refresh-additives-msg")).toContainText("Additives saved for 1 item");
  const after = await get("custom_snacks");
  const by = Object.fromEntries(after.map((x) => [x.id, x]));
  expect(by.s_crisps).toMatchObject({ additivesSource: "off-match", additives: ["en:e621", "en:e330"], rating: "AMBER", ragFreq: "Weekly" });
  expect(by.s_apple.additivesSource).toBeUndefined();                                    // unticked → unchanged
  expect(by.s_bar.additivesSource).toBeUndefined();
  expect(errors).toEqual([]);
});
