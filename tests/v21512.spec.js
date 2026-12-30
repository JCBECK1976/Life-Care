import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.151.2 (Architect 21 Dec 07:15, answer 1; found by the night-run tester journey): an exercise added by hand
// (+ Add Exercise → match → starting Weight/Reps → Add Exercise) didn't set its first target, so its first Log form
// showed "No previous session" with empty boxes. Now the starting values are the first target for this week, exactly as
// a generator Add (addToDays): the card and the Log form show "Set for this session" and the Log is pre-filled.
test("manual Add Exercise: the starting weight/reps fill the first Log and show as Set for this session", async ({ page }) => {
  const { errors } = await openApp(page, "jc");
  await tab(page, "My Exercise");
  await page.getByRole("button", { name: "+ Add Exercise", exact: true }).first().click();
  await page.getByPlaceholder("Search exercises or type new name...").fill("Dumbbell");
  await page.getByTestId("ex-match").first().click();
  await expect(page.getByTestId("ex-add-fields")).toBeEnabled();
  await page.getByText("Weight (kg)", { exact: true }).locator("xpath=following::input[1]").fill("12");
  await page.getByText("Reps", { exact: true }).locator("xpath=following::input[1]").fill("10");
  await page.getByRole("button", { name: "Add Exercise", exact: true }).click();
  await expect(page.getByText("Dumbbell Bench Press", { exact: true }).first()).toBeVisible();
  await page.getByTestId("ex-row").filter({ hasText: "Dumbbell Bench Press" }).getByRole("button", { name: "📋 Log", exact: true }).first().click();   // Z9.2-2b: the row Log button
  await expect(page.getByTestId("log-set-line")).toContainText("Set for this session: 12kg × 10");
  await expect(page.getByPlaceholder("Weight", { exact: true }).first()).toHaveValue("12");
  await expect(page.getByPlaceholder("Reps", { exact: true }).first()).toHaveValue("10");
  expect(errors).toEqual([]);
});
