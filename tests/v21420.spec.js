import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.142.0 — X6 (Architect 17 Dec 09:25, JC): "+ Add Exercise" is a MANUAL form for everyone — pick or type the exercise,
// the form appears at once and the person fills it in; no Companion recommendation is generated on this path (Silver and up
// get recommendations from "My Companion Generate Exercises", X1–X5). My Eating → Update Lists → "My own" is hidden on
// Bronze, with a small "Available on Silver" note. Synthetic data only; AI mocked.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const put = (path, v) => fetch("http://127.0.0.1:9000/" + path + ".json" + NS, { method: "PUT", headers: H, body: JSON.stringify(v) });
const dash = async () => JSON.parse(await (await fetch("http://127.0.0.1:9000/data/dashboard:data.json" + NS, { headers: H })).json());
const ME = "test-uid-member";
const genCalls = (calls) => calls.filter((c) => /New exercise:/.test(JSON.stringify(c || {}))).length;

test("manual Add Exercise: a database match opens the form at once with its type — no Companion call, nothing generating; Add saves what was typed", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors, aiCalls } = await openApp(page);
  await tab(page, "My Exercise");
  await page.getByRole("button", { name: "+ Add Exercise", exact: true }).first().click();
  await page.getByPlaceholder("Search exercises or type new name...").fill("Running");
  await page.getByTestId("ex-match").filter({ hasText: "Running" }).first().click();
  await expect(page.getByText("Confirm: Running")).toBeVisible();
  await expect(page.getByTestId("ex-generating")).toHaveCount(0);
  await expect(page.getByTestId("ex-add-fields")).toBeEnabled();
  await expect(page.getByTestId("ex-type")).toContainText("Cardio");
  await page.getByText("Duration (min)", { exact: true }).locator("xpath=following::input[1]").fill("25");
  await page.getByText("Distance (km)", { exact: true }).locator("xpath=following::input[1]").fill("4");
  await page.screenshot({ path: "test-results/v21420-shots/manual-add-form-360.png" });
  await page.getByRole("button", { name: "Add Exercise", exact: true }).click();
  await expect.poll(async () => Object.values((await dash()).jc.exercises).flat().find((e) => e.name === "Running")).toMatchObject({ exType: "cardio", current: "25" });
  expect(genCalls(aiCalls)).toBe(0);
  expect(errors).toEqual([]);
});

test("manual Add Exercise: a custom name opens a blank form (choose the type, then fill in) — no Companion call", async ({ page }) => {
  const { errors, aiCalls } = await openApp(page);
  await tab(page, "My Exercise");
  await page.getByRole("button", { name: "+ Add Exercise", exact: true }).first().click();
  await page.getByPlaceholder("Search exercises or type new name...").fill("Synthetic Test Lift");
  await page.getByTestId("ex-add-custom").click();
  await expect(page.getByText("Confirm: Synthetic Test Lift")).toBeVisible();
  await expect(page.getByTestId("ex-generating")).toHaveCount(0);
  await expect(page.getByTestId("ex-gen-failed")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Add Exercise", exact: true })).toBeDisabled();   // the type first
  await page.waitForTimeout(500);
  expect(genCalls(aiCalls)).toBe(0);
  expect(errors).toEqual([]);
});

async function asTier(page, tier) {
  await put("apps/lifecare", { entitlements: { [ME]: { tier, source: "admin" } } });
  await page.addInitScript(() => { localStorage.setItem("lc_flags", JSON.stringify({ useTiers: true })); });
  const r = await openApp(page, "member");
  await page.waitForFunction(() => window._lcPlan && window._lcPlan.loaded);
  return r;
}
test.afterAll(async () => { await put("apps/lifecare", null); });

test("Bronze: Update Lists shows Single item and Build a meal only, with 'My own: available on Silver'", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await asTier(page, "bronze");
  await tab(page, "My Eating");
  await page.getByRole("button", { name: "Update Eating Lists" }).click();
  const tabs = page.getByTestId("ul-tabs");
  await expect(tabs.getByRole("tab")).toHaveText(["Single item", "Build a meal"]);
  await expect(page.getByTestId("ul-own-gate")).toHaveText("My own: available on Silver");
  await page.getByTestId("update-lists").screenshot({ path: "test-results/v21420-shots/bronze-update-lists-360.png" });
  expect(errors).toEqual([]);
});

test("Silver: Update Lists shows all three tabs and no note", async ({ page }) => {
  const { errors } = await asTier(page, "silver");
  await tab(page, "My Eating");
  await page.getByRole("button", { name: "Update Eating Lists" }).click();
  await expect(page.getByTestId("ul-tabs").getByRole("tab")).toHaveText(["Single item", "Build a meal", "My own"]);
  await expect(page.getByTestId("ul-own-gate")).toHaveCount(0);
  expect(errors).toEqual([]);
});
