import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.150.0 — Y12 (Architect 20 Dec 23:00): My Eating's "My Notes" (it sat inside Help Me with What to Eat) moves into its own
// card below the meals, laid out like My Exercise: "My comments (optional)" right above "My Companion Eating Feedback", with a
// clear gap from Help Me. Same behaviour: it is the day's note (_note), saved and used by eating feedback (7 Dec decision).
// Synthetic data only.
const helpMe = (page) => page.getByText("🍽 Help Me with What to Eat", { exact: true }).locator("..");

test("Y12: the day's comments box is its own card, right above My Companion Eating Feedback — not inside Help Me", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  await tab(page, "My Eating");
  const card = page.getByTestId("eat-day-feedback-card");
  await expect(card).toBeVisible();
  const box = card.getByLabel("My comments (optional)");
  await expect(box).toHaveAttribute("placeholder", "e.g. Ate out, exam stress, birthday...");
  await expect(helpMe(page).getByPlaceholder("e.g. Ate out, exam stress, birthday...")).toHaveCount(0);   // out of Help Me
  await expect(page.getByText("My Notes", { exact: true })).toHaveCount(0);
  const btn = card.getByRole("button", { name: "My Companion Eating Feedback" });
  const b = await box.boundingBox(), f = await btn.boundingBox(), h = await helpMe(page).boundingBox(), c = await card.boundingBox();
  expect(f.y).toBeGreaterThan(b.y + b.height - 1);                               // box directly above the button
  expect(f.y - (b.y + b.height)).toBeLessThan(40);   // Z9.2-4: the field sits in a grey Form box inside a white card
  expect(c.y - (h.y + h.height)).toBeGreaterThanOrEqual(16);                     // a clear gap from Help Me
  await card.scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/v21500-shots/eating-comments-card-360.png", clip: { x: 0, y: Math.max(0, (await helpMe(page).boundingBox()).y - 10), width: 360, height: Math.min(700, (c.y + c.height) - h.y + 20) } });
  expect(errors).toEqual([]);
});

test("Y12: what's typed is still the day's note — saved for that day", async ({ page }) => {
  const { errors } = await openApp(page);
  await tab(page, "My Eating");
  const box = page.getByTestId("eat-day-feedback-card").getByLabel("My comments (optional)");
  await box.fill("synthetic: ate out tonight");
  await box.blur();
  await page.waitForTimeout(800);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Eating");
  await expect(page.getByTestId("eat-day-feedback-card").getByLabel("My comments (optional)")).toHaveValue("synthetic: ate out tonight");
  expect(errors).toEqual([]);
});
