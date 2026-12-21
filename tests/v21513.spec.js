import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.151.3 (Architect 21 Dec 07:15, answer 2; found by the night-run tester journey): the My Profile set-up fields had a
// <label> that wasn't tied to its box (no htmlFor/id), so a screen reader announced the boxes without their names
// (WCAG 1.3.1 Info and Relationships, 4.1.2 Name, Role, Value). Now every label is linked. No visual change.
const TABS = ["My Profile", "My Details", "My Family", "Personality", "Lifestyle", "Food & Drink", "Wellbeing", "My Health"];

test("My Profile: every field label on every set-up tab is linked to its box", async ({ page }) => {
  const { errors } = await openApp(page, "jc");
  await tab(page, "Home");
  await page.getByRole("button", { name: "▼ My Profile" }).click();
  const bar = page.getByRole("button", { name: "Lifestyle", exact: true }).first().locator("xpath=../..");   // the set-up tab bar (two rows) ("My Health" is also a main tab)
  for (const t of TABS) {
    await bar.getByRole("button", { name: t, exact: true }).click();
    const unlinked = await page.evaluate(() => [...document.querySelectorAll("label")]
      .filter((l) => l.offsetParent && /^(INPUT|SELECT|TEXTAREA)$/.test((l.nextElementSibling || {}).tagName || "") && !l.control)
      .map((l) => l.textContent.trim()));
    expect(unlinked, t).toEqual([]);
  }
  await bar.getByRole("button", { name: "Lifestyle", exact: true }).click();
  await expect(page.getByLabel(/Equipment/).first()).toBeVisible();
  expect(errors).toEqual([]);
});
