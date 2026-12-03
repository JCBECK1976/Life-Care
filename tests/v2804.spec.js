import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.80.4 (F3, Architect 1 Dec 23:45): Re-check shows the SAME "Checking…" state as the first check — the button disabled and
// reading "⏳ Checking…" while the Companion looks — in every place Re-check exists: Home overlay, My Eating, Food Checker,
// Help Me (the last two offer Re-check when no food was found). The AI reply is HELD so the in-between state can be seen.
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };
const CHECKING = "⏳ Checking…";
async function hold(page) {   // later routes win: photo calls wait here until released, then go to the normal mock
  let release; const gate = new Promise((r) => { release = r; });
  const h = async (route) => { await gate; await route.fallback(); };
  await page.route("https://api.anthropic.com/**", h);
  return async () => { release(); await page.unroute("https://api.anthropic.com/**", h); };
}
const noFood = (page) => page.route("https://api.anthropic.com/**", (r) => { const t = r.request().postData() || ""; if (!/"type":"image"/.test(t)) return r.fallback();
  return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify({ isFood: false, name: "a table", kcal: 0, protein: 0, satFat: 0, addedSugar: 0 }) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }) }); });

test("Home overlay: first check AND Re-check — button disabled, '⏳ Checking…'; the result stays on screen during Re-check", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  const { errors } = await openApp(page);
  await page.getByTestId("home-snap-tile").click();
  await page.getByTestId("wit-choose").locator("input").setInputFiles(PNG);
  await page.getByTestId("share-eat").click();
  const form = page.getByTestId("wit-eat-form");
  let release = await hold(page);
  await form.getByTestId("wit-eat-check").click();
  await expect(form.getByTestId("wit-eat-check")).toHaveText(CHECKING); await expect(form.getByTestId("wit-eat-check")).toBeDisabled();
  await release();
  const re = form.getByTestId("wit-eat-recheck");
  await expect(re).toHaveText("↻ Re-check");
  release = await hold(page);
  await re.click();
  await expect(re).toHaveText(CHECKING); await expect(re).toBeDisabled();
  await expect(form.getByTestId("wit-eat-result")).toBeVisible();
  await page.screenshot({ path: "test-results/v2804-shots/f3-home-recheck-checking.png" });
  await release();
  await expect(re).toHaveText("↻ Re-check"); await expect(re).toBeEnabled();
  expect(errors).toEqual([]);
});

test("My Eating Snap: Re-check — '⏳ Checking…', disabled, the result kept on screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await openApp(page);
  await tab(page, "My Eating");
  await page.getByTestId("picker-trigger").first().click(); await page.getByTestId("act-snap").click();
  const box = page.getByTestId("picker-sheet").getByTestId("picker-snap");
  await box.getByTestId("snap-take").locator("input[type=file]").setInputFiles(PNG);
  const re = box.getByTestId("snap-recheck");
  await expect(re).toHaveText("↻ Re-check");
  const release = await hold(page);
  await re.click();
  await expect(re).toHaveText(CHECKING); await expect(re).toBeDisabled();
  await expect(box.getByTestId("snap-actions")).toBeVisible();
  await page.screenshot({ path: "test-results/v2804-shots/f3-my-eating-recheck-checking.png" });
  await release();
  await expect(re).toHaveText("↻ Re-check");
});

test("Food Checker and Help Me (no food found → Re-check): '⏳ Checking…', disabled", async ({ page }) => {
  await openApp(page);
  await noFood(page);
  await tab(page, "My Shop"); await page.getByTestId("food-take").locator("input").setInputFiles(PNG);
  let box = page.getByTestId("checker-no-food");
  const re = box.getByRole("button", { name: "Re-check" });
  await expect(re).toBeEnabled();                      // the first check has answered
  let release = await hold(page);
  await re.click();
  await expect(box.getByRole("button", { name: CHECKING })).toBeDisabled();
  await release();
  await expect(box.getByRole("button", { name: "Re-check" })).toBeEnabled();
  await box.getByRole("button", { name: "Cancel" }).click();
  await tab(page, "My Eating");
  await page.getByRole("button", { name: /^dinner$/i }).last().click();
  await page.getByTestId("help-take").locator("input").setInputFiles(PNG);
  box = page.getByTestId("help-eat-no-food");
  await expect(box.getByRole("button", { name: "Re-check" })).toBeEnabled();
  release = await hold(page);
  await box.getByRole("button", { name: "Re-check" }).click();
  await expect(box.getByRole("button", { name: CHECKING })).toBeDisabled();
  await release();
  await expect(box.getByRole("button", { name: "Re-check" })).toBeEnabled();
});
