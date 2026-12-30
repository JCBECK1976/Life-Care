import { test, expect } from "@playwright/test";
import { Z6 } from "./z6-tokens.js";
import { openApp, tab } from "./helpers.js";

// v2.55.0 (Architect night batch 25 Nov, PART 4): a matched exercise is the main action ("Running · Cardio", one label),
// "Add custom" is secondary; Sessions as tall as Type; while the Companion prepares the plan the measures are EMPTY and
// disabled with the status ABOVE them (never in Progression Rules); slow/failed → a friendly message + Try again / Fill in myself.
const aiJson = (obj) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify(obj) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }) });
const RUN = { exerciseType: "cardio", sets: 1, metric1: 25, metric2: 4, progressionNotes: "Add 2 minutes a week.", equipmentNotes: "" };

async function search(page, q) {
  await tab(page, "My Exercise");
  await page.getByRole("button", { name: "+ Add Exercise" }).first().click();
  await page.getByPlaceholder("Search exercises or type new name...").fill(q);
}

test("search 'Running': the match is a full-width main button 'Running · Cardio' (one label); 'Add custom' is below it, navy like every Add (UI_CHANGES_v2 #6)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  await search(page, "Running");
  const m = page.getByTestId("ex-match").filter({ hasText: /^Running · / }).first();
  await expect(m).toHaveText("Running · Cardio");
  const c = page.getByTestId("ex-add-custom");
  await expect(c).toHaveText("Add custom: Running");
  const [mb, cb] = [await m.boundingBox(), await c.boundingBox()];
  expect(mb.height).toBeGreaterThanOrEqual(44); expect(mb.y).toBeLessThan(cb.y);
  expect(await m.evaluate((e) => getComputedStyle(e).backgroundImage)).toContain("gradient");             // main button style
  expect(await c.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe("rgb(30, 58, 95)");       // UI_CHANGES_v2 #6 (Architect 27 Dec 18:05): navy, like every Add
  await page.screenshot({ path: "test-results/v2550-shots/exercise-search-360.png" });
  expect(errors).toEqual([]);
});

// v2.142.0 (X6, Architect 17 Dec 09:25): superseded — the manual form opens at once (no "preparing" state, no Companion call).
test("matched Running: the form opens at once — measures empty and enabled, nothing in Progression Rules; Sessions = Type height", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { aiCalls } = await openApp(page);
  await search(page, "Running");
  await page.getByTestId("ex-match").filter({ hasText: /^Running · / }).first().click();
  await expect(page.getByTestId("ex-generating")).toHaveCount(0);
  const f = page.locator("fieldset[data-testid=ex-add-fields]");
  await expect(f).toBeEnabled();
  expect(await f.locator("input:not([type=number])").evaluateAll((els) => els.map((e) => e.value))).toEqual(["", ""]);   // Duration / Distance empty
  await expect(f.locator("textarea").first()).toHaveValue("");
  const [tb, sb] = [await f.getByTestId("ex-type").boundingBox(), await f.locator("input[type=number]").boundingBox()];
  expect(Math.abs(tb.height - sb.height)).toBeLessThanOrEqual(1);                                         // Sessions as tall as Type
  expect(aiCalls.filter((c) => /New exercise:/.test(JSON.stringify(c || {}))).length).toBe(0);
});

// v2.142.0 (X6): superseded — nothing is generated, so nothing can be slow; a custom name shows "Choose the type first".
test("custom Zumba Gold: no waiting, no Try again — the form is free to fill in, the type first", async ({ page }) => {
  await openApp(page);
  await search(page, "Zumba Gold");
  await page.getByTestId("ex-add-custom").click();
  await expect(page.getByTestId("ex-gen-failed")).toHaveCount(0);
  await expect(page.locator("[data-testid=ex-add-fields][disabled]")).toHaveCount(0);
  await expect(page.getByTestId("ex-gen-type-first")).toContainText("Choose the type first");
});
