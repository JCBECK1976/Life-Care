import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { resultFrom } from "../src/lib/barcode.js";

// v2.71.0 (30 Nov B7): barcodes — the phone reads the barcode from the photo (BarcodeDetector; hidden where missing),
// Open Food Facts gives the product: values per serving, per-100 g known (C1) and its additives (C2). Not found → say so.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const PRODUCT = { code: "5000000000001", product_name: "Test Smoked Ham", brands: "TestCo", serving_quantity: 30, serving_size: "30 g",
  nutriments: { "energy-kcal_100g": 110, proteins_100g: 20, fat_100g: 3, "saturated-fat_100g": 1, sugars_100g: 1, salt_100g: 2.2 }, additives_tags: ["en:e250", "en:e301"] };
const detector = (code) => { window.BarcodeDetector = class { constructor() {} async detect() { return code ? [{ rawValue: code, format: "ean_13" }] : []; } }; };

async function share(page, found) {
  await page.route("**/api/v2/product/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(found ? { status: 1, product: PRODUCT } : { status: 0 }) }));
  await page.evaluate((b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    window.dispatchEvent(new CustomEvent("lc-whatisthis", { detail: { files: [new File([u], "p.png", { type: "image/png" })], source: "share" } })); }, PNG.toString("base64"));
  await page.getByTestId("wit-opt-food").click();
}

test("the OFF product → per serving (30 g), with its additives", () => {
  const r = resultFrom(PRODUCT);
  expect(r).toMatchObject({ name: "Test Smoked Ham (TestCo)", kcal: 33, protein: 6, salt: 0.7, totalGrams: 30, assumed: "30 g", source: "barcode" });
  expect(r.additives_tags).toEqual(["en:e250", "en:e301"]);
});

test("box → Food Checker → Read barcode → the product, salt coloured, Add. 2 in amber (E250 high risk)", async ({ page }) => {
  await page.addInitScript(detector, PRODUCT.code);
  const { errors } = await openApp(page); await share(page, true);
  await page.getByTestId("wit-food-barcode").click();
  const r = page.getByTestId("wit-food-result");
  await expect(r).toContainText("Test Smoked Ham (TestCo)");
  await expect(r).toContainText("Per 30 g · from Open Food Facts");
  await expect(r.getByTestId("additives-chip")).toContainText("Add. 2");
  await expect(r.getByTestId("additives-chip")).toHaveCSS("color", "rgb(146, 64, 14)");
  await r.getByTestId("additives-chip").click();
  await expect(r.getByTestId("additives-list")).toContainText("E250 Sodium nitrite · high risk of over exposure");
  await expect(r.getByTestId("additives-list")).toContainText("Open Food Facts contributors (ODbL)");
  expect(errors).toEqual([]);
});

test("not in Open Food Facts → says so; the photo check is still there", async ({ page }) => {
  await page.addInitScript(detector, "5000000000002");
  await openApp(page); await share(page, false);
  await page.getByTestId("wit-food-barcode").click();
  await expect(page.getByTestId("wit-food-form").getByRole("alert")).toContainText("isn't in Open Food Facts");
  await expect(page.getByTestId("wit-food-check")).toBeVisible();
});

test("no barcode reader on this phone → no barcode buttons (box and My Shop)", async ({ page }) => {
  await page.addInitScript(() => { delete window.BarcodeDetector; });
  await openApp(page); await share(page, true);
  await expect(page.getByTestId("wit-food-barcode")).toHaveCount(0);
  await page.getByTestId("wit-food-form").getByRole("button", { name: "Cancel" }).click();
  await tab(page, "My Shop");
  await expect(page.getByTestId("food-choose")).toBeVisible();
  await expect(page.getByTestId("food-barcode")).toHaveCount(0);
});
