import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.61.0 (Architect 30 Nov, B5): a photo of several of the same item → the Companion gives ONE item's values + countSeen;
// the result has a Portions box (default 1, "N seen in photo"); saved = per-portion × Portions. "1 biscuit" in the notes is
// never overridden by the photo count.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const BISCUIT = { isFood: true, name: "Digestive biscuit", kcal: 80, protein: 1, fat: 3.5, satFat: 1.5, addedSugar: 4, carbs: 10, fibre: 0.5, salt: 0.1, components: [{ name: "biscuit", grams: 16 }], totalGrams: 16, countSeen: 7 };
const reply = (o) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify(o) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }) });

async function snap(page, rowText, desc, qty) {
  await page.getByTestId("picker-trigger").filter({ hasText: rowText }).first().click();
  await page.getByTestId("act-snap").click();
  const box = page.getByTestId("picker-snap");
  if (desc) await box.getByLabel("Photo description").first().fill(desc);
  await box.getByTestId("snap-take").locator("input[type=file]").setInputFiles({ name: "p.png", mimeType: "image/png", buffer: PNG });
  await expect(box.getByTestId("snap-count-seen")).toHaveText("7 seen in photo");
  await expect(box.getByTestId("snap-qty")).toHaveValue("1");                                          // never set from the photo
  if (qty) await box.getByTestId("snap-qty").fill(String(qty));
  await expect(box.getByTestId("snap-qty-total")).toHaveText("= " + 80 * (qty || 1) + " kcal");
  await box.getByRole("button", { name: "Confirm", exact: true }).click();
  const no = page.getByTestId("yesno-no");                                                             // v2.116.0 (F4): in-app Yes/No → No (don't add to the list)
  await expect.poll(async () => (await no.count()) > 0 || (await page.getByTestId("picker-sheet").count()) === 0).toBe(true);
  if (await no.count()) await no.click();
  await expect(page.getByTestId("picker-sheet")).toHaveCount(0);
}

test("7 biscuits: Portions 1 → 80 kcal (not 560); Portions 3 → 240; '1 biscuit' kept; the prompt asks for ONE item + countSeen", async ({ page }) => {
  page.on("dialog", (d) => d.dismiss());                                                               // don't add to the list
  const { errors } = await openApp(page);
  const prompts = [];
  await page.route("https://api.anthropic.com/**", (r) => { const b = r.request().postData() || ""; if (!/Analyze this food portion/.test(b)) return r.fallback(); prompts.push(b); return r.fulfill(reply(BISCUIT)); });
  await tab(page, "My Eating"); await page.getByRole("button", { name: /^Sun( \d+)?$/ }).first().click();
  await snap(page, "Add breakfast…", "1 biscuit");
  await expect(page.getByTestId("day-summary").getByTestId("sum-day")).toHaveText("Day Calories: 80");
  await snap(page, "Add snack…", "", 3);
  await expect(page.getByTestId("day-summary").getByTestId("sum-day")).toHaveText("Day Calories: 320");
  expect(prompts[0]).toContain("ONE single item only"); expect(prompts[0]).toContain("countSeen");
  expect(prompts[0]).toContain("1 biscuit");
  expect(errors).toEqual([]);
});
