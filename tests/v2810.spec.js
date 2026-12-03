import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { openApp, tab } from "./helpers.js";
import { matchScore, confidentMatch, decideAdditives, addOf, withAdditiveRule, ADDITIVE_RULE } from "../src/lib/additives.js";
import { addTotalText } from "../src/components/Additives.jsx";

// v2.81.0 (F6 + the 23:40 addition, Architect 1 Dec): additives are a standard part of every nutrition result —
// additives + additivesSource (label | off-match | n/a | unknown). Packaged → Open Food Facts by brand + name, kept only on a
// CONFIDENT match ("matched: …" on tap); home-made / whole food → "–"; otherwise "?". Day totals: "?" only for a packaged unknown.
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };
const reply = (obj) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify(obj) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }) });
const CRISPS = { isFood: true, name: "Ready Salted Crisps", packaged: true, brand: "Walkers", basis: "item", portionsOf: 1, kcal: 130, protein: 1.6, fat: 7.9, satFat: 0.6, addedSugar: 0, carbs: 12, fibre: 1, salt: 0.36, countSeen: 1 };
const PORRIDGE = { isFood: true, name: "Porridge with banana", packaged: false, brand: "", basis: "item", portionsOf: 1, kcal: 310, protein: 9, fat: 6, satFat: 1.2, addedSugar: 0, carbs: 52, fibre: 6, salt: 0.1, countSeen: 1 };
const OFF_HIT = { product_name: "Ready Salted Crisps", brands: "Walkers", code: "5000328", nutriments: { "energy-kcal_100g": 530 }, additives_tags: ["en:e621", "en:e330"] };

async function photoAnswers(page, obj, offProducts) {
  const bodies = [];
  await page.route("https://api.anthropic.com/**", (r) => { const t = r.request().postData() || ""; if (!/"type":"image"/.test(t)) return r.fallback(); bodies.push(JSON.parse(t)); return r.fulfill(reply(obj)); });
  await page.route(/openfoodfacts\.org/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ products: offProducts || [] }) }));
  return bodies;
}
async function homeSnap(page) {
  await page.getByTestId("home-snap-tile").click();
  await page.getByTestId("wit-choose").locator("input").setInputFiles(PNG);
  await page.getByTestId("share-eat").click();
  await page.getByTestId("wit-eat-check").click();
  await expect(page.getByTestId("wit-eat-result")).toBeVisible();
  return page.getByTestId("wit-eat-form");
}

test("unit: confident name + brand match only; brand mismatch or a loose match is never kept", () => {
  expect(matchScore("Ready Salted Crisps", "Walkers", OFF_HIT)).toBeGreaterThanOrEqual(0.75);
  expect(confidentMatch("Ready Salted Crisps", "Walkers", [OFF_HIT]).product.code).toBe("5000328");
  expect(confidentMatch("Ready Salted Crisps", "Tesco", [OFF_HIT])).toBeNull();                       // another brand
  expect(confidentMatch("Salt and vinegar rice cakes", "", [OFF_HIT])).toBeNull();                    // weak
  expect(addOf(decideAdditives(PORRIDGE, null))).toEqual({ tags: null, source: "n/a", match: "" });
  expect(addOf(decideAdditives({ ...CRISPS }, [OFF_HIT]))).toEqual({ tags: ["en:e621", "en:e330"], source: "off-match", match: "Walkers Ready Salted Crisps" });
  expect(addOf(decideAdditives({ ...CRISPS }, []))).toMatchObject({ tags: null, source: "unknown" });
  expect(addOf(decideAdditives({ name: "x", source: "barcode", additives_tags: ["en:e300"] }, null))).toMatchObject({ source: "off-match" });   // barcode = the product on OFF (v2.84.0 G2)
  expect(addOf({ name: "older item" })).toMatchObject({ source: "unknown" });
  expect(addOf({ name: "older barcode item", additives_tags: [] })).toMatchObject({ source: "label", tags: [] });
});

test("unit: the rule goes into every nutrition request (kcal) and nowhere else; day totals say '?' only for a packaged unknown", () => {
  const food = JSON.stringify({ model: "m", system: [{ type: "text", text: "cached", cache_control: { type: "ephemeral" } }], messages: [{ role: "user", content: "Give kcal for porridge. Return ONLY JSON: {}" }] });
  const withRule = JSON.parse(withAdditiveRule(food));
  expect(withRule.messages[0].content).toContain(ADDITIVE_RULE.trim().slice(0, 30));
  expect(withRule.system).toEqual([{ type: "text", text: "cached", cache_control: { type: "ephemeral" } }]);   // the cached part untouched
  const help = JSON.stringify({ model: "m", messages: [{ role: "user", content: "How many kcal is my goal?" }] });
  expect(withAdditiveRule(help)).toBe(help);                                                             // not a food result
  const other = JSON.stringify({ model: "m", messages: [{ role: "user", content: "Summarise my week of exercise" }] });
  expect(withAdditiveRule(other)).toBe(other);
  const na = { additivesSource: "n/a" }, pk = { additivesSource: "off-match", additives: ["en:e621", "en:e330"] }, unk = { additivesSource: "unknown", packaged: true };
  expect(addTotalText([na, pk])).toBe("2");
  expect(addTotalText([na, na])).toBe("0");
  expect(addTotalText([na, pk, unk])).toBe("2 +?");
});

test("guard: every nutrition-producing code path attaches additives", () => {
  const must = { "src/lib/snapCheck.js": /withAdditives\(/, "src/lib/foodCheck.js": /withAdditives\(/, "src/lib/helpEat.js": /withAdditives\(/,
    "src/sections/Shop.jsx": /withAdditives\(|decideAdditives\(/, "src/sections/Eating.jsx": /withAdditives\(/, "src/components/BoxForms.jsx": /decideAdditives\(/, "src/lib/api.js": /withAdditiveRule\(/ };
  for (const [f, re] of Object.entries(must)) expect(re.test(fs.readFileSync(f, "utf8")), f).toBe(true);
  const eat = fs.readFileSync("src/sections/Eating.jsx", "utf8");
  expect((eat.match(/setHelpEatResult\(await withAdditives\(/g) || []).length).toBe(2);
  for (const f of ["src/components/SnapEatForm.jsx", "src/components/BoxForms.jsx", "src/sections/Eating.jsx", "src/sections/Shop.jsx"]) expect(fs.readFileSync(f, "utf8"), f).not.toMatch(/<Additives tags=/);
});

test("Snap a packaged product → Open Food Facts by brand + name → 'Add. 2', tap → 'matched: Walkers Ready Salted Crisps'", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page);
  const bodies = await photoAnswers(page, CRISPS, [OFF_HIT]);
  const f = await homeSnap(page);
  await expect(f.getByTestId("additives-chip")).toContainText("Add. 2");
  await f.getByTestId("additives-chip").click();
  await expect(f.getByTestId("additives-matched")).toHaveText("matched: Walkers Ready Salted Crisps");
  expect(JSON.stringify(bodies[0].messages)).toContain("for a branded or packaged/processed product");   // the rule went with the request
  await f.screenshot({ path: "test-results/v2810-shots/f6-snap-off-match.png" });
});

test("Snap a home-made / whole food → 'Add. –'; Confirm → My Eating day table shows '–' and its total is not '?'", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page);
  await photoAnswers(page, PORRIDGE);
  const f = await homeSnap(page);
  await expect(f.getByTestId("additives")).toHaveText("Add. –");
  await f.getByTestId("wit-eat-confirm").click();
  await expect(page.locator('[data-testid="picker-trigger"][data-flash="true"]')).toContainText("Porridge with banana");
  // saved WITH the food: the child's snapshot in the database carries additivesSource "n/a"
  const NS = "?ns=life-care-app-64d04-default-rtdb", H = { Authorization: "Bearer owner" };
  const keys = Object.keys(await (await fetch("http://127.0.0.1:9000/data.json" + NS + "&shallow=true", { headers: H })).json()).filter((k) => /eat_children/.test(k) && /jc/.test(k));
  const found = [];
  for (const k of keys) { let v = await (await fetch("http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json" + NS, { headers: H })).json(); v = typeof v === "string" ? JSON.parse(v) : v;
    Object.values((v && v.children) || {}).forEach((c) => { if (c.snapshot && c.snapshot.name === "Porridge with banana") found.push(c.snapshot.additivesSource); }); }
  expect(found).toEqual(["n/a"]);
});

test("Food Checker photo of a packaged product with no confident match → 'Add. ?' (never guessed)", async ({ page }) => {
  await openApp(page);
  await photoAnswers(page, { ...CRISPS, brand: "Unknownbrand", name: "Mystery snack" }, [OFF_HIT]);
  await tab(page, "My Shop"); await page.getByTestId("food-take").locator("input").setInputFiles(PNG);
  await expect(page.getByTestId("additives-row").getByTestId("additives")).toHaveText("Add. ?");
});

test("Help Me photo of a whole food → 'Add. –'", async ({ page }) => {
  await openApp(page);
  await photoAnswers(page, { ...PORRIDGE, recommendation: "A good choice" });
  await tab(page, "My Eating");
  await page.getByRole("button", { name: /^dinner$/i }).last().click();
  await page.getByTestId("help-take").locator("input").setInputFiles(PNG);
  await expect(page.getByTestId("help-additives").getByTestId("additives")).toHaveText("Add. –");
});
