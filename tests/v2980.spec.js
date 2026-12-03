import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.98.0 (K3, Architect 3 Dec 10:45): leaving My Eating resets its panels. Switching to another tab closes Update Eating
// Lists, the Nutrition Overview (Day / Week Full Breakdown) and any open picker; coming back shows My Eating collapsed.
// Root cause: those panels' open/closed state lives in App (it outlives the My Eating section), and the tab buttons
// didn't reset it.
const dayEye = (page) => page.getByRole("button", { name: /Day full breakdown$/ });
const weekEye = (page) => page.getByRole("button", { name: /Week full breakdown$/ });
async function openEverything(page) {
  await tab(page, "My Eating");
  await page.getByRole("button", { name: "Update Eating Lists" }).click();
  await expect(page.locator("#update-lists")).toBeVisible();
  await dayEye(page).click(); await expect(dayEye(page)).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText(/Nutrition Overview \(g\)/).first()).toBeVisible();
  await page.getByRole("button", { name: "📋 Copy Day" }).click();
  await expect(page.getByRole("button", { name: "📋 Copy Day" })).toHaveCount(0);
}
async function collapsed(page) {
  await expect(page.locator("#update-lists")).toHaveCount(0);
  await expect(page.getByText(/Nutrition Overview \(g\)/)).toHaveCount(0);
  await expect(dayEye(page)).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("button", { name: "📋 Copy Day" })).toBeVisible();                // Copy Day closed
  await expect(page.getByTestId("picker-sheet")).toHaveCount(0);
}

test("leave My Eating for another tab and come back: Update Lists, the Full Breakdowns and Copy Day are closed", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  await openEverything(page);
  await page.screenshot({ path: "test-results/v2980-shots/k3-before-leaving-360.png" });
  await tab(page, "Home");
  await tab(page, "My Eating");
  await collapsed(page);
  await page.screenshot({ path: "test-results/v2980-shots/k3-back-collapsed-360.png" });
  expect(errors).toEqual([]);
});

test("the same however you leave (another tab, Settings, a Home shortcut), and an open picker is closed too", async ({ page }) => {
  const { errors } = await openApp(page);
  await openEverything(page);
  await tab(page, "My Body");
  await tab(page, "My Eating");
  await collapsed(page);
  await openEverything(page);
  await page.locator('button[title="Settings"]').first().click();
  await tab(page, "My Eating");
  await collapsed(page);
  await page.getByTestId("picker-trigger").first().click();
  await expect(page.getByTestId("picker-sheet")).toBeVisible();
  await page.evaluate(() => window._lcGo("overview"));                                         // e.g. a shortcut or the phone's back
  await tab(page, "My Eating");
  await collapsed(page);
  expect(errors).toEqual([]);
});

test("the Week view: its Full Breakdown (Nutrition Overview) and Copy Week are closed when you come back", async ({ page }) => {
  const { errors } = await openApp(page);
  await tab(page, "My Eating");
  await page.getByRole("button", { name: "Week", exact: true }).first().click();
  await weekEye(page).click(); await expect(weekEye(page)).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText(/Week — Nutrition Overview/)).toBeVisible();
  await page.getByRole("button", { name: "📋 Copy Week" }).click();
  await tab(page, "Home");
  await tab(page, "My Eating");
  await expect(page.getByText(/Nutrition Overview \(g\)/)).toHaveCount(0);
  await expect(weekEye(page)).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("button", { name: "📋 Copy Week" })).toBeVisible();
  expect(errors).toEqual([]);
});
