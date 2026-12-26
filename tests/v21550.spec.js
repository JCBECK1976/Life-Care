import { test, expect } from "@playwright/test";
import fs from "fs";
import { openApp, tab, collectErrors } from "./helpers.js";

// v2.155.0 (night run 3 item 3, re-tested night run 4): every section except Home is loaded on first open.
// The visual baselines are pixel-identical (threshold 0, two runs each side); first download 1.89 MB -> 1.23 MB.

test("v2.155.0: the seven sections are lazy-loaded, Home is not", () => {
  const src = fs.readFileSync("src/App.jsx", "utf8");
  for (const s of ["Data", "Settings", "Health", "Shop", "Body", "Exercise", "Eating"]) {
    expect(src, s).toMatch(new RegExp("const " + s + "Section = React\\.lazy\\("));
    expect(src, s).not.toMatch(new RegExp("^import " + s + "Section ", "m"));
  }
  expect(src).not.toMatch(/HomeSection = React\.lazy/);
});

test("v2.155.0: each section opens from its tab with no errors and the loading placeholder goes away", async ({ page }) => {
  const errors = collectErrors(page);
  await openApp(page, "jc");
  for (const [name, text] of [["My Body", /Weigh In/], ["My Exercise", /Week \d+/], ["My Eating", /Daily Eating Tracker/], ["My Shop", /My Shop/], ["My Health", /Medications/]]) {
    await tab(page, name);
    await expect(page.getByTestId("section-loading")).toHaveCount(0, { timeout: 15000 });
    await expect(page.getByText(text).first()).toBeVisible();
  }
  expect(errors).toEqual([]);
});
