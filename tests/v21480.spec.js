import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { put } from "./fbnext-helpers.js";

// v2.148.0 — Y6 (Architect 18 Dec 19:48, JC): My Eating → "Help Me with What to Eat".
// Layout: the text box on its own full-width row, the picture buttons on the row below, all visible at 360 px (wrapping if
// needed), no sideways overflow. Under the intro: "Otherwise, just describe what you fancy eating." A description alone
// (no place, no photo) always returns an option: their own list first, then a general idea that fits their targets and
// what's left today — never an empty result or a refusal (a code fallback if the Companion's answer is unusable).
// Synthetic data only; AI mocked.
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };
const ANSWER = (name, extra = {}) => ({ isFood: true, name, kcal: 420, protein: 30, fat: 12, satFat: 4, addedSugar: 3, carbs: 40, fibre: 6, salt: 1.1, rating: "GREAT", recommendation: "Fits what's left today.", alternatives: "", ...extra });
const TEXT_PH = "e.g. M&S services, hotel buffet, Pizza Express...";
const LUNCHES = [
  { id: "t_soup", name: "Synthetic Spicy Lentil Soup", kcal: 320, protein: 16, fat: 6, satFat: 1, carbs: 45, fibre: 9, salt: 1.2, rating: "GREAT" },
  { id: "t_wrap", name: "Synthetic Chicken Wrap", kcal: 480, protein: 32, fat: 14, satFat: 4, carbs: 50, fibre: 5, salt: 1.6, rating: "AMBER" },
];

async function open(page, answer) {
  await page.setViewportSize({ width: 360, height: 800 });
  const r = await openApp(page);
  await put("custom_lunches", LUNCHES);
  const sent = [];
  await page.route("https://api.anthropic.com/**", (route) => {
    const b = route.request().postData() || "";
    if (!/This person needs help choosing a/.test(b)) return route.fallback();
    sent.push(b);
    const a = typeof answer === "function" ? answer(b) : answer;
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ content: [{ type: "text", text: typeof a === "string" ? a : JSON.stringify(a) }] }) });
  });
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Eating");
  const box = page.getByText("🍽 Help Me with What to Eat").locator("xpath=..");
  await box.scrollIntoViewIfNeeded();
  await box.getByRole("button", { name: /^lunch$/i }).click();
  return Object.assign(r, { sent, box });
}

test("layout at 360 px: the text box has its own full-width row; every picture button is visible below it; no sideways overflow; the new intro line", async ({ page }) => {
  await page.addInitScript(() => { window.BarcodeDetector = class { constructor() {} async detect() { return []; } }; });   // every button shown
  const { errors, box } = await open(page, ANSWER("x"));
  await expect(box).toContainText("Otherwise, just describe what you fancy eating.");
  const g = await box.evaluate((el) => {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    const inner = { l: r.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth), rt: r.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth) };
    const input = el.querySelector('input[placeholder^="e.g. M&S services"]').getBoundingClientRect();
    const btns = Array.from(el.querySelectorAll('[data-testid="help-buttons"] label')).map((b) => b.getBoundingClientRect());
    return { inner, input: { l: input.left, rt: input.right, bottom: input.bottom }, btns: btns.map((b) => ({ l: b.left, rt: b.right, top: b.top, w: b.width })), sw: document.documentElement.scrollWidth };
  });
  expect(g.input.rt - g.input.l).toBeGreaterThanOrEqual(g.inner.rt - g.inner.l - 2);   // full width
  expect(g.btns.length).toBe(3);   // Snap, Upload, Bar Code
  for (const b of g.btns) { expect(b.top).toBeGreaterThanOrEqual(g.input.bottom); expect(b.rt).toBeLessThanOrEqual(g.inner.rt + 1); expect(b.l).toBeGreaterThanOrEqual(g.inner.l - 1); expect(b.w).toBeGreaterThan(30); }
  expect(g.sw).toBeLessThanOrEqual(360);
  await box.screenshot({ path: "test-results/v21480-shots/help-eat-layout-360.png" });
  expect(errors).toEqual([]);
});

test("a description alone returns an option: the prompt carries their own list and what's left today and asks for their list first", async ({ page }) => {
  const { errors, sent, box } = await open(page, ANSWER("Synthetic Spicy Lentil Soup", { fromList: true }));
  await box.getByPlaceholder(TEXT_PH).fill("something warm and spicy");
  await box.getByRole("button", { name: "Find Best Option" }).click();
  await expect(box).toContainText("🍽 Synthetic Spicy Lentil Soup");
  expect(sent[0]).toContain("something warm and spicy");
  expect(sent[0]).toContain("THEIR OWN LUNCH LIST: Synthetic Spicy Lentil Soup");
  expect(sent[0]).toContain("Synthetic Chicken Wrap");
  expect(sent[0]).toMatch(/LEFT TODAY: /);
  expect(sent[0]).toContain("from THEIR OWN LIST first");
  expect(sent[0]).toContain("never refuse");
  await box.screenshot({ path: "test-results/v21480-shots/help-eat-description-360.png" });
  expect(errors).toEqual([]);
});

for (const [label, bad] of [["a refusal", "Sorry, I need to know where you are to help."], ["an empty answer", { name: "", kcal: 0 }]]) {
  test(`a description alone never ends empty: after ${label}, their own list gives the option`, async ({ page }) => {
    const { errors, box } = await open(page, bad);
    await box.getByPlaceholder(TEXT_PH).fill("lentil soup");
    await box.getByRole("button", { name: "Find Best Option" }).click();
    await expect(box).toContainText("🍽 Synthetic Spicy Lentil Soup");
    await expect(box).toContainText("From your lunch list");
    expect(errors).toEqual([]);
  });
}

test("a place alone still works", async ({ page }) => {
  const { errors, sent, box } = await open(page, ANSWER("Test Margherita (half)"));
  await box.getByPlaceholder(TEXT_PH).fill("Pizza Express");
  await box.getByRole("button", { name: "Find Best Option" }).click();
  await expect(box).toContainText("🍽 Test Margherita (half)");
  expect(sent[0]).toContain("Pizza Express");
  expect(errors).toEqual([]);
});

test("a photo alone still works (mocked)", async ({ page }) => {
  const { errors, sent, box } = await open(page, ANSWER("Test Grilled Chicken Salad"));
  await page.getByTestId("help-choose").locator("input").setInputFiles(PNG);
  await expect(box).toContainText("🍽 Test Grilled Chicken Salad");
  expect(sent[0]).toContain('"type":"image"');
  expect(errors).toEqual([]);
});
