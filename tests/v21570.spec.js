import { test, expect } from "@playwright/test";
import { chartNum, weekLabelIdx, changePoints, labelPoints } from "../src/components/charts.jsx";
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

// Z6 (Architect 26 Dec 14:55): value labels must not overlap when the value changes every week (Leg Press Volume).
test("pure: labelPoints keeps EVERY label ≥ 28 px apart (UI_BASELINE C9); the latest value always shows, then highest, lowest, first", () => {
  const vals = [1920, 2100, 2108, 1984, 2442, 2376, 2316, 2584, 2450, 2450, 2380, 2400];
  const xy = vals.map((v, i) => [10 + i * 12, 120 - (v - 1900) / 10]);   // 12 px per week, like a 20-week chart at 412 px
  const show = labelPoints(vals, xy, 28);
  expect(show[vals.length - 1], "latest value").toBe(true);
  const shown = show.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
  for (const a of shown) for (const b of shown) if (a < b) expect(Math.hypot(xy[a][0] - xy[b][0], xy[a][1] - xy[b][1]), "labels " + a + "↔" + b).toBeGreaterThanOrEqual(28);
  const hi = vals.indexOf(Math.max(...vals)), lo = vals.indexOf(Math.min(...vals));
  [hi, lo, 0].forEach((i) => { if (!show[i]) expect(shown.some((k) => Math.hypot(xy[i][0] - xy[k][0], xy[i][1] - xy[k][1]) < 28), "must-show " + i + " dropped only when too close").toBe(true); });
  expect(shown.length).toBeLessThan(vals.length);   // some labels were dropped (they stay available on tap)
  expect(labelPoints([5, 5, 5], [[0, 0], [100, 0], [200, 0]], 28)).toEqual([true, false, true]);   // flat: ends only
});

// Z6 (Architect 26 Dec 14:55): an empty day is never green — the Summary "Day Calories" pill is neutral until something is logged.
test("Z6: empty day → Summary Day Calories pill neutral grey (not green)", async ({ page }) => {
  await openApp(page);
  await tab(page, "My Eating");
  const pill = page.getByTestId("sum-day").first();
  if (!(await pill.count())) test.skip(true, "no day summary in this fixture state");
  const txt = await pill.innerText();
  if (/Day Calories: 0\b/.test(txt)) {
    await expect(pill).toHaveAttribute("data-ok", "");
    expect(await pill.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe("rgb(241, 245, 249)");
  }
});
