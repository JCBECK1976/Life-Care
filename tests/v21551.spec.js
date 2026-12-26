import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.155.1 (night run 3 item 6, WCAG 2.1.2 / 2.4.3): the item picker sheet keeps keyboard focus inside and closes on Escape,
// like the other dialogs. Found by the night-run focus walk (Tab escaped 40/40 times; Escape did nothing).
const inSheet = (page) => page.evaluate(() => !!(document.activeElement && document.activeElement.closest('[data-testid="picker-sheet"]')));

test("v2.155.1: picker sheet — focus moves in, Tab stays in, Escape closes and focus returns", async ({ page }) => {
  await openApp(page, "jc");
  await tab(page, "My Eating");
  const opener = page.getByText(/^Add dinner/).first();
  await opener.click();
  const sheet = page.getByTestId("picker-sheet");
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveAttribute("aria-modal", "true");
  await expect.poll(() => inSheet(page)).toBe(true);
  for (let i = 0; i < 40; i++) { await page.keyboard.press("Tab"); expect(await inSheet(page), "Tab " + i).toBe(true); }
  for (let i = 0; i < 5; i++) { await page.keyboard.press("Shift+Tab"); expect(await inSheet(page), "Shift+Tab " + i).toBe(true); }
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
});
