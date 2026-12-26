import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.59.0 → v2.62.0 (Architect 30 Nov, B1/B2): Home's Snap tile beside Companion Energy (same height, the My Day gap,
// edges aligned) now takes/picks a photo and opens the SAME "What is this?" overlay as share-in, showing ONLY the options
// with a Snap feature. "Add to today's eating" works INSIDE the overlay; Confirm → My Eating today, the new row scrolled to
// and highlighted; Cancel → the overlay closes, Home as it was. Silver+ (Bronze sees the plan prompt).
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const box = (loc) => loc.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right }; });
const photo = async (page) => { await page.getByTestId("home-snap-tile").click(); await page.getByTestId("wit-choose").locator("input").setInputFiles({ name: "p.png", mimeType: "image/png", buffer: PNG }); };   // v2.65.0: the overlay opens first

for (const width of [360, 768]) test(`layout at ${width} px: Energy + Snap tile on one row, same height, the My Day gap, edges aligned`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  const { errors } = await openApp(page);
  const tile = page.getByTestId("home-snap-tile"), energy = page.getByTestId("energy-box");
  await expect(tile).toHaveAccessibleName("Snap a photo of your food");
  const [e, t] = [await box(energy), await box(tile)];
  expect(Math.abs(e.h - t.h)).toBeLessThanOrEqual(1); expect(Math.abs(e.y - t.y)).toBeLessThanOrEqual(1);
  if (!(await page.getByTestId("myday-eating").count())) await page.getByRole("button", { name: /My Day/ }).first().click();
  const eat = page.getByTestId("myday-eating").locator("xpath=.."), ex = eat.locator("xpath=following-sibling::*[1]");
  const [a, b] = [await box(eat), await box(ex)];
  expect(Math.round(t.x - e.r)).toBe(Math.round(b.x - a.r));
  // Z7 C11/N1 (UI_BASELINE.md): Energy + Snap are content cards on a theme box in their own Section; that Section's
  // edges line up with the My Day Section's
  const card = await box(eat.locator("xpath=ancestor::*[@data-layer='section'][1]"));
  const top = await box(page.getByTestId("home-top-row").locator("xpath=ancestor::*[@data-layer='section'][1]"));
  expect(Math.abs(top.x - card.x)).toBeLessThanOrEqual(1); expect(Math.abs(top.r - card.r)).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});

test("Home Snap → the overlay with ONLY Snap options → Add to today's eating inside it → Dinner → Confirm → My Eating, the dinner row scrolled to and highlighted", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  await photo(page);
  const o = page.getByTestId("share-picker");
  await expect(o).toBeVisible();
  await expect(o.getByRole("button", { name: /Add to today's eating/ })).toBeVisible();
  await expect(o.getByRole("button", { name: /Food Checker/ })).toBeVisible();
  for (const n of [/Body measurements/, /Progress photo/]) await expect(o.getByRole("button", { name: n })).toHaveCount(0);   // not Snap features
  for (const n of [/Body stats/, /Health/]) await expect(o.getByRole("button", { name: n })).toBeVisible();   // v2.78.0 (E3): Snap features now
  await expect(page.getByTestId("home-snap-panel")).toHaveCount(0);                                  // nothing inline on Home
  await o.getByTestId("share-eat").click();
  const form = o.getByTestId("wit-eat-form");
  await expect(form.locator("#wit-eat-cat")).toBeVisible();
  expect((await box(form)).y).toBeGreaterThan((await box(o.getByText("What is this?"))).y);         // below the option, in the overlay
  await form.locator("#wit-eat-cat").selectOption("d");
  await form.getByTestId("wit-eat-check").click();
  await expect(form.getByTestId("snap-qty")).toHaveValue("1");
  await o.screenshot({ path: "test-results/v2590-shots/home-snap-overlay-360.png" });
  const name = (await form.locator("b").first().innerText()).replace(/^📷 /, "");
  await form.getByTestId("wit-eat-confirm").click();
  await expect(o).toHaveCount(0);
  const row = page.locator('[data-testid="picker-trigger"][data-flash="true"]');
  await expect(row).toContainText(name);
  await expect.poll(async () => { const r = await box(row); return r.y >= 0 && r.y + r.h <= 800; }).toBe(true);   // off screen before → scrolled into view
  await expect(page.getByTestId("picker-trigger").filter({ hasText: /Add dinner…/ })).toHaveCount(1);   // + the trailing blank row
  expect(errors).toEqual([]);
});

test("Home Snap → Cancel: the overlay closes, still on Home, nothing added", async ({ page }) => {
  const { aiCalls } = await openApp(page);
  await photo(page);
  const o = page.getByTestId("share-picker");
  await o.getByTestId("share-eat").click();
  await o.getByTestId("wit-eat-form").getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(o).toHaveCount(0);
  await expect(page.getByTestId("home-snap-tile")).toBeVisible();
  await photo(page); await page.getByTestId("wit-cancel").click();
  await expect(page.getByTestId("share-picker")).toHaveCount(0);
  expect(aiCalls.filter((c) => JSON.stringify(c).includes("Analyze this food portion")).length).toBe(0);
});

test("Home Snap → Food Checker: opens INSIDE the box (v2.70.0), Cancel closes it", async ({ page }) => {
  await openApp(page);
  await photo(page);
  await page.getByTestId("share-picker").getByRole("button", { name: /Food Checker/ }).click();
  await expect(page.getByTestId("wit-food-form")).toBeVisible();
  await page.getByTestId("wit-food-form").getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByTestId("share-picker")).toHaveCount(0);
});

test("Bronze: the tile shows the plan prompt, no overlay, nothing sent", async ({ page }) => {
  await fetch("http://127.0.0.1:9000/apps/lifecare.json?ns=life-care-app-64d04-default-rtdb", { method: "PUT", headers: { Authorization: "Bearer owner" }, body: "null" });
  await page.addInitScript(() => { localStorage.setItem("lc_flags", JSON.stringify({ useTiers: true })); localStorage.removeItem("lc_plan_preview"); });
  const { aiCalls } = await openApp(page, "member");
  await page.waitForFunction(() => window._lcPlan && window._lcPlan.loaded);
  const n = aiCalls.length;
  await page.getByTestId("home-snap-tile").click();
  await expect(page.getByTestId("plan-gate-snap")).toBeVisible();
  await expect(page.getByTestId("share-picker")).toHaveCount(0);
  expect(aiCalls.length).toBe(n);
});
