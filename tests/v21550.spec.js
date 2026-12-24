// v2.155.0 (Z3, Architect 24 Dec 09:20): (1) every "+ Add …" button has exactly the style of the "Open" buttons on
// Home → My Day: same border, corner radius, height, font size, weight, text colour (and background); only the label
// differs; disabled still looks disabled. (2) "My comments (optional)" reads "My Comments (optional)" everywhere.
import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

const look = (loc) => loc.evaluate((el) => {
  const s = getComputedStyle(el); const r = el.getBoundingClientRect();
  return { border: s.borderTopWidth + " " + s.borderTopStyle + " " + s.borderTopColor, radius: s.borderTopLeftRadius, height: Math.round(r.height),
    fontSize: s.fontSize, fontWeight: s.fontWeight, color: s.color, background: s.backgroundColor, image: s.backgroundImage };
});

test('"+ Add" buttons look exactly like My Day\'s Open buttons (Z3)', async ({ page }) => {
  const { errors } = await openApp(page, "jc");
  await tab(page, "Home");
  const myDay = page.getByRole("button", { name: /My Day/ }).first();
  if (!(await page.getByRole("button", { name: /Open$/ }).count())) await myDay.click();
  const open = await look(page.getByRole("button", { name: /Open$/ }).first());
  const journal = page.getByRole("button", { name: "+ Add Journal Entry" });
  const got = { "+ Add Journal Entry": await look(journal) };
  await expect(journal, "empty journal: disabled").toBeDisabled();
  expect(Number(await journal.evaluate((el) => getComputedStyle(el).opacity)), "and visibly so").toBeLessThan(1);
  await tab(page, "My Exercise");
  await page.getByRole("button", { name: "Sun", exact: true }).click();
  got["+ Add Exercise"] = await look(page.getByRole("button", { name: "+ Add Exercise", exact: true }));
  await page.getByRole("button", { name: / progress$/ }).first().click();
  got["+ Add Week"] = await look(page.getByRole("button", { name: "+ Add Week", exact: true }));
  await tab(page, "My Body");
  await page.getByRole("button", { name: "Measurements", exact: true }).click();
  got["+ Add Body Measurement"] = await look(page.getByRole("button", { name: "+ Add Body Measurement" }));
  for (const [name, s] of Object.entries(got)) {
    expect({ ...s, height: undefined }, name + " = Open").toEqual({ ...open, height: undefined });
    expect(Math.abs(s.height - open.height), name + " height " + s.height + " vs Open " + open.height).toBeLessThanOrEqual(1);
  }
  expect(errors).toEqual([]);
});

test('"My Comments (optional)" everywhere (Z3)', async ({ page }) => {
  const { errors } = await openApp(page, "jc");
  await tab(page, "Home");
  await expect(page.getByTestId("my-comments-home")).toContainText("My Comments (optional)");
  await tab(page, "My Eating");
  await expect(page.getByTestId("eat-day-comments")).toContainText("My Comments (optional)");
  await expect(page.getByText("My comments (optional)", { exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});
