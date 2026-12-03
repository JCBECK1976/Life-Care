import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { openApp, tab } from "./helpers.js";
import { normTags, decideAdditives, addOf, withAdditiveRule, aiAdd, ADDITIVE_RULE } from "../src/lib/additives.js";

// v2.84.0 (G2, JC 2 Dec): additives come back WITH the nutrition values, in the SAME AI call — additivesSource
// label (read on a label / ingredients) | estimate (what the product usually contains) | n/a (home-made / whole). An Open
// Food Facts match (barcode, or a confident brand + name match) overrides it as off-match. Estimates show "Add. N (est.)".
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };
const reply = (obj) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify(obj) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }) });
const PUDDING = { isFood: true, name: "Brooklea Protein Pudding", packaged: true, brand: "Brooklea", additives: ["E1442 modified starch", "E407", "E955"], additivesSource: "estimate", basis: "item", portionsOf: 1, kcal: 140, protein: 20, fat: 1.5, satFat: 1, addedSugar: 6, carbs: 12, fibre: 0.5, salt: 0.3, countSeen: 1 };
const OFF_PUD = { product_name: "Protein Pudding Chocolate", brands: "Brooklea", code: "9", nutriments: { "energy-kcal_100g": 70 }, additives_tags: ["en:e1442", "en:e407", "en:e955", "en:e339"] };

test("unit: E-numbers in any form; the AI's estimate/label kept; OFF (barcode or confident match) overrides; home-made → n/a", () => {
  expect(normTags(["E322", "e500 sodium bicarbonate", "en:e330", "E 471", "E160a", "E322"])).toEqual(["en:e322", "en:e500", "en:e330", "en:e471", "en:e160a"]);
  expect(addOf(decideAdditives({ ...PUDDING }, []))).toEqual({ tags: ["en:e1442", "en:e407", "en:e955"], source: "estimate", match: "" });
  expect(addOf(decideAdditives({ ...PUDDING, additivesSource: "label" }, []))).toMatchObject({ source: "label" });
  expect(addOf(decideAdditives({ ...PUDDING }, [OFF_PUD]))).toMatchObject({ source: "off-match", tags: ["en:e1442", "en:e407", "en:e955", "en:e339"] });
  expect(addOf(decideAdditives({ name: "Porridge", packaged: false, additives: [], additivesSource: "n/a" }, null)).source).toBe("n/a");
  expect(addOf(decideAdditives({ name: "Kit Kat", source: "barcode", additives_tags: ["en:e322"] }, null))).toMatchObject({ source: "off-match", tags: ["en:e322"] });
  expect(addOf(decideAdditives({ name: "Snack", packaged: true }, []))).toMatchObject({ source: "unknown" });
  expect(aiAdd({ additives: ["E1"], additivesSource: "estimate", kcal: 5 })).toEqual({ additives: ["E1"], additivesSource: "estimate" });
});

test("unit: the rule asks for additives in the same call, for food requests only", () => {
  expect(ADDITIVE_RULE).toContain("\"additives\""); expect(ADDITIVE_RULE).toContain("\"estimate\"");
  const food = JSON.stringify({ messages: [{ role: "user", content: "Analyze kcal. Return ONLY JSON: {}" }] });
  expect(withAdditiveRule(food, "snap")).toContain("additivesSource");
  expect(withAdditiveRule(food, "aiFeedback")).toBe(food);                                         // goals / exercise / health never
  const own = JSON.stringify({ system: "Reply with ONLY a JSON object … perPortion kcal", messages: [{ role: "user", content: "lasagne" }] });
  expect(withAdditiveRule(own, "myOwnItem")).toContain("additivesSource");                          // "ONLY a JSON object" counts
});

test("guard: every place a result is built from the AI reply keeps the additives (aiAdd)", () => {
  for (const f of ["src/lib/foodCheck.js", "src/lib/helpEat.js", "src/sections/Shop.jsx", "src/lib/clarify.js"]) expect(fs.readFileSync(f, "utf8"), f).toMatch(/aiAdd\(/);
  const eat = fs.readFileSync("src/sections/Eating.jsx", "utf8");
  expect((eat.match(/aiAdd\(/g) || []).length).toBeGreaterThanOrEqual(5);   // Help Me ×2, list photo review, bulk, Re-check nutrition
});

test("Snap a packaged product with no OFF match → the AI's estimate: 'Add. 3 (est.)'; with a confident OFF match → OFF wins", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page);
  let off = [];
  await page.route("https://api.anthropic.com/**", (r) => { const t = r.request().postData() || ""; if (!/"type":"image"/.test(t)) return r.fallback(); return r.fulfill(reply(PUDDING)); });
  await page.route(/openfoodfacts\.org/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ products: off }) }));
  const snap = async () => {
    await page.getByTestId("home-snap-tile").click();
    await page.getByTestId("wit-choose").locator("input").setInputFiles(PNG);
    await page.getByTestId("share-eat").click(); await page.getByTestId("wit-eat-check").click();
    return page.getByTestId("wit-eat-form");
  };
  let f = await snap();
  await expect(f.getByTestId("additives-chip")).toContainText("Add. 3 (est.)");
  await f.getByTestId("additives-chip").click();
  await expect(f.getByTestId("additives-estimate")).toBeVisible();
  await f.screenshot({ path: "test-results/v2840-shots/g2-estimate.png" });
  await f.getByRole("button", { name: "Cancel", exact: true }).click();
  off = [OFF_PUD];
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });   // a fresh search (searches are cached per page)
  f = await snap();
  await expect(f.getByTestId("additives-chip")).toContainText("Add. 4");
  await expect(f.getByTestId("additives-chip")).not.toContainText("est.");
});

test("Help Me photo: the AI's estimate shows; Food Checker typed: the same", async ({ page }) => {
  await openApp(page);
  await page.route("https://api.anthropic.com/**", (r) => { const t = r.request().postData() || ""; if (!/Brooklea|"type":"image"/.test(t)) return r.fallback(); return r.fulfill(reply({ ...PUDDING, recommendation: "ok" })); });
  await tab(page, "My Eating");
  await page.getByRole("button", { name: /^dinner$/i }).last().click();
  await page.getByTestId("help-take").locator("input").setInputFiles(PNG);
  await expect(page.getByTestId("help-additives").getByTestId("additives-chip")).toContainText("(est.)");
  await tab(page, "My Shop");
  await page.getByLabel("Food description").first().fill("Brooklea Protein Pudding");
  await page.getByRole("button", { name: "Check", exact: true }).first().click();
  await expect(page.getByTestId("additives-row").getByTestId("additives-chip")).toContainText("(est.)");
});
