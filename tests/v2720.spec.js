import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.72.0 (Architect 30 Nov 19:05): "Help Me with What to Eat" — an option in the "What is this?" box (Home Snap and
// share-in) that opens INSIDE the box (same request as My Eating's Help Me), C1 colours + Add. ? on its result, Add to
// today's eating → My Eating with the row highlighted. My Eating's Help Me gets 🖼 Choose from photos.
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };
const HELP = { isFood: true, name: "Test Grilled Chicken Salad", kcal: 420, protein: 38, fat: 14, satFat: 7, addedSugar: 3, carbs: 20, fibre: 6, salt: 1.1, rating: "GREAT", recommendation: "Best protein for the calories.", alternatives: "Soup of the day" };

test("Home Snap → photo → Help me with what to eat (in the box) → result → Add to today's lunch → My Eating, row highlighted", async ({ page }) => {
  const { errors } = await openApp(page);
  const sent = [];
  await page.route("https://api.anthropic.com/**", (r) => { const b = r.request().postData() || ""; if (!/This person needs help choosing a/.test(b)) return r.fallback(); sent.push(b);
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ content: [{ type: "text", text: JSON.stringify(HELP) }] }) }); });
  await page.getByTestId("home-snap-tile").click();
  await page.getByTestId("wit-choose").locator("input").setInputFiles(PNG);
  await page.getByTestId("wit-opt-help").click();
  const f = page.getByTestId("wit-help-form");
  await f.locator("#wit-help-cat").selectOption("lunch");
  await f.getByLabel("Where are you").fill("Test Services");
  await page.getByTestId("wit-help-ask").click();
  const r = page.getByTestId("wit-help-result");
  await expect(r).toContainText("Test Grilled Chicken Salad");
  expect(sent[0]).toContain("help choosing a lunch option. The user is at or considering: Test Services.");
  await expect(r.getByTestId("nut-satFat")).toHaveAttribute("data-level", "high");      // > 6 g in the portion
  await expect(r.getByTestId("nut-protein")).toHaveAttribute("data-level", "good");
  await expect(r.getByTestId("additives")).toHaveText("Add. ?");
  await page.getByTestId("wit-help-add").click();
  await expect(page.getByTestId("share-picker")).toHaveCount(0);
  await expect(page.locator('[data-testid="picker-trigger"][data-flash="true"]')).toContainText("Test Grilled Chicken Salad");
  expect(errors).toEqual([]);
});

test("My Eating → Help Me: 📷 camera, 🖼 Choose from photos; the result's numbers are coloured, Add. ? shown", async ({ page }) => {
  await openApp(page);
  await page.route("https://api.anthropic.com/**", (r) => /This person needs help choosing a/.test(r.request().postData() || "")
    ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ content: [{ type: "text", text: JSON.stringify(HELP) }] }) }) : r.fallback());
  await tab(page, "My Eating");
  await page.getByText("🍽 Help Me with What to Eat").scrollIntoViewIfNeeded();
  await page.getByText("🍽 Help Me with What to Eat").locator("xpath=..").getByRole("button", { name: /^lunch$/i }).click();
  const choose = page.getByTestId("help-choose");
  expect(await choose.locator("input").getAttribute("capture")).toBeNull();
  await choose.locator("input").setInputFiles(PNG);
  await expect(page.getByTestId("help-additives")).toContainText("Add. ?");
  await expect(page.getByTestId("nut-satFat").last()).toHaveAttribute("data-level", "high");
});
