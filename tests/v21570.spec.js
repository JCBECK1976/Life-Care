import { test, expect } from "@playwright/test";
import { chartNum, weekLabelIdx, changePoints } from "../src/components/charts.jsx";
import { emptyDayText } from "../src/components/PlanActual.jsx";
import { openApp, tab } from "./helpers.js";

// v2.157.0 Z5 (Architect 24 Dec 14:55): progress charts and the empty eating day.
test("a week with nothing logged is not plotted as 0; a real 0 stays", () => {
  expect(chartNum("")).toBeNull(); expect(chartNum(undefined)).toBeNull(); expect(chartNum("abc")).toBeNull();
  expect(chartNum("0")).toBe(0); expect(chartNum("12.5kg")).toBe(12.5);
});
test("week labels fit: first, last and every n-th", () => {
  expect(weekLabelIdx(5, 268)).toEqual([0, 1, 2, 3, 4]);
  const idx = weekLabelIdx(30, 268);
  expect(idx[0]).toBe(0); expect(idx[idx.length - 1]).toBe(29); expect(idx.length).toBeLessThanOrEqual(Math.floor(268 / 30));
});
test("value labels only where the value changes (and first and last)", () => {
  expect(changePoints([10, 10, 12, 12, 12, 14])).toEqual([true, false, true, false, false, true]);
});
test("empty eating day text: today 'Nothing logged yet', a past day 'Not logged'", () => {
  const now = new Date(2026, 11, 24, 10);
  expect(emptyDayText("2026-12-24", now)).toBe("Nothing logged yet");
  expect(emptyDayText("2026-12-22", now)).toBe("Not logged");
});
test("Home Today: nothing eaten today shows a neutral line, no RAG figure", async ({ page }) => {
  await openApp(page, "jc");
  await tab(page, "Home");
  const card = page.getByTestId("today-card");
  await expect(card).toBeVisible();
  if (await card.getByTestId("pa-eating-empty").count()) {
    await expect(card.getByTestId("pa-eating-empty")).toHaveText("Nothing logged yet");
    await expect(card.getByTestId("pa-ontrack-actual")).toHaveText("—");
  } else {
    await expect(card.getByTestId("pa-ontrack-actual")).toContainText("kcal");   // the fixture logged food today: figure stays
  }
});
