import fs from "node:fs";
import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";

// The version base, read from the app so tests don't need editing for each release.
const BASE = fs.readFileSync("src/constants/version.js", "utf8").match(/APP_VERSION_BASE = "(v[\d.]+)"/)[1];

// Runs against a dev server started with VITE_APP_ENV=build (see playwright.config.js).
test("build environment: BUILD badge, tab title prefix, -build version, noindex", async ({ page }) => {
  const { errors } = await openApp(page);
  await expect(page.getByTestId("env-badge")).toHaveText("BUILD");
  await expect(page).toHaveTitle("BUILD · Lifecare Companion™");
  await expect(page.getByText(BASE + "-build.test123", { exact: true })).toBeAttached();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
  expect(errors).toEqual([]);
});

test("build environment: the badge sits under the Help and Settings buttons", async ({ page }) => {
  await openApp(page);
  const help = await page.getByRole("button", { name: /Help/ }).first().boundingBox();
  const badge = await page.getByTestId("env-badge").boundingBox();
  expect(badge.y).toBeGreaterThan(help.y + help.height - 1);
  const gear = await page.locator("button").nth(1).boundingBox(); // Settings gear, right of Help
  // v2.75.0 (Architect 1 Dec 09:05, approved): the first name sits next to the BUILD pill (below it when tight), right-aligned under the buttons
  const name = await page.getByTestId("header-name").boundingBox();
  expect(name.y).toBeGreaterThan(help.y + help.height - 1);
  expect(Math.abs(name.x + name.width - (gear.x + gear.width))).toBeLessThan(2);
  expect(badge.x + badge.width <= name.x + 1 || badge.y + badge.height <= name.y + 1).toBe(true);   // left of it, or above it
});

test("build environment: its own installable app (name, scope, tinted icons)", async ({ request }) => {
  const m = await (await request.get("manifest.webmanifest")).json();
  expect(m).toMatchObject({ name: "Lifecare BUILD", short_name: "LC Build", id: "/Life-Care/build/", start_url: "/Life-Care/build/", scope: "/Life-Care/build/" });
  for (const i of m.icons) expect(i.src.startsWith("/Life-Care/build/brand/build/")).toBe(true);
});

// v2.7.1: Backup/Restore are environment-aware at build time. The Build app also backs up and restores its own copy.
test("build environment: Download backup has data + data_build; Full restore targets data_build", async ({ page }) => {
  const { errors } = await openApp(page);
  await page.getByTestId("goal-setup").getByRole("button", { name: "Later" }).click();   // v2.18.0: the build copy's default people have no goal yet
  await page.locator("button").nth(1).click();                                 // Settings
  await page.getByRole("button", { name: "Open Data viewer" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "⬇️ Download backup" }).click()]);
  expect(dl.suggestedFilename()).toMatch(/^lifecare_backup_build_\d{4}-\d{2}-\d{2}-\d{4}\.json$/);
  const file = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
  expect(Object.keys(file)).toEqual(["data", "data_build"]);
  await expect(page.getByTestId("backup-msg")).toContainText(", data_build ");
  await page.locator("#restore-json").fill(JSON.stringify(file));
  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByTestId("restore-preview")).toContainText("Found: backup file (data + 1 more section)");
  await expect(page.getByRole("button", { name: "Full restore of data_build (this test app)" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("build environment: its share target posts to its own /build/ URL (v2.11.0 F8)", async ({ request }) => {
  const m = await (await request.get("manifest.webmanifest")).json();
  expect(m.share_target).toMatchObject({ action: "/Life-Care/build/share-target", method: "POST", enctype: "multipart/form-data" });
});
