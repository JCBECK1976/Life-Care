import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.68.0 (C1): Snap's numbers are coloured by FSA level (text only, level in words for screen readers); kcal never.
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };

test("Snap result: sat fat HIGH (red), sugar MEDIUM (amber), protein 'high in' (green); kcal plain", async ({ page }) => {
  const { errors } = await openApp(page);
  await page.route("https://api.anthropic.com/**", (r) => /Analyze this food portion/.test(r.request().postData() || "")
    ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ content: [{ type: "text", text: JSON.stringify({ isFood: true, name: "Test Bar", kcal: 200, protein: 12, satFat: 3, addedSugar: 5, totalGrams: 50, countSeen: 1 }) }] }) })
    : r.fallback());
  await tab(page, "My Eating"); await page.getByRole("button", { name: /^Sun( \d+)?$/ }).first().click();
  await page.getByTestId("picker-trigger").first().click(); await page.getByTestId("act-snap").click();
  const box = page.getByTestId("picker-snap");
  await box.getByTestId("snap-choose").locator("input").setInputFiles(PNG);
  const v = box.getByTestId("snap-values");
  await expect(v.getByTestId("nut-satFat")).toHaveAttribute("data-level", "high");      // 6 g / 100 g
  await expect(v.getByTestId("nut-satFat")).toHaveCSS("color", "rgb(185, 28, 28)");
  await expect(v.getByTestId("nut-satFat")).toContainText("(High)");
  await expect(v.getByTestId("nut-addedSugar")).toHaveAttribute("data-level", "medium"); // 10 g / 100 g
  await expect(v.getByTestId("nut-protein")).toHaveAttribute("data-level", "good");      // 48 of 200 kcal
  await expect(v.locator("b").first()).toHaveText("200");                               // kcal: no colour, no level
  expect(errors).toEqual([]);
});
