import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.147.0 — Y5 (Architect 18 Dec 19:45, JC): space above "My comments (optional)" under the My Profile summary panel
// (Home → My Profile, before My Companion Recommendations), matching the space above the other "My comments" boxes.
const gapAbove = (page, id) => page.getByTestId("my-comments-" + id).evaluate((el) => {
  const prev = el.previousElementSibling;
  return Math.round(el.getBoundingClientRect().top - prev.getBoundingClientRect().bottom);
});

test("My Profile: the My comments box has space above it, like the others", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  await tab(page, "Home");
  const home = await gapAbove(page, "home");
  await page.getByRole("button", { name: "▼ My Profile" }).click();
  await expect(page.getByTestId("my-comments-plan")).toBeVisible();
  const plan = await gapAbove(page, "plan");
  expect(plan).toBeGreaterThanOrEqual(8);
  expect(Math.abs(plan - home)).toBeLessThanOrEqual(2);
  await page.getByTestId("my-comments-plan").evaluate((el) => el.scrollIntoView({ block: "center" }));
  await page.screenshot({ path: "test-results/v21470-shots/my-profile-comments-360.png" });
  expect(errors).toEqual([]);
});
