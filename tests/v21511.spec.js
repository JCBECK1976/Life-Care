import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// v2.151.1 (night run item 6, axe at 360 px; JC OK 21 Dec 07:12): the sign-in line "Sign in to use Lifecare Companion™" was #94a3b8 on the
// #f1f5f9 page — 2.34:1, failing WCAG 2.2 1.4.3 Contrast (Minimum), which needs 4.5:1 for 14 px text. Now #475569 (7.2:1).
// The other five screens scanned (Home, My Exercise, My Eating, My Body, Settings) had no axe violations.
test("sign-in screen: no WCAG 2.2 AA axe violations at 360 px (1.4.3 contrast of the 'Sign in to use' line); the email hint is centred, a line below", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("./");
  await page.getByTestId("sign-in").waitFor({ timeout: 20000 });
  const line = page.getByTestId("sign-in").getByText("Sign in to use Lifecare Companion™");
  await expect(line).toHaveCSS("color", "rgb(71, 85, 105)");
  // JC (21 Dec 07:12): a line space between the two lines, and the second line centred like the first
  const hint = page.getByTestId("household-email-hint");
  await expect(hint).toHaveCSS("text-align", "center");
  const a = await line.boundingBox(), b = await hint.boundingBox();
  expect(b.y - (a.y + a.height)).toBeGreaterThanOrEqual(12);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
});
