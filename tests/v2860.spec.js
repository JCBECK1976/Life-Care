import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { pickDemoWeek, shiftChildren, demoWeekValue, thisWeekStart } from "../src/lib/demoWeek.js";
import { scrub, counts } from "../scripts/make-lookaround.mjs";
import { makeFixture } from "../scripts/make-fixture.mjs";

// v2.86.0 (G4, JC 2 Dec): the Look around snapshot also carries body measurements (all history), the shopping defaults
// and weekly defaults, and "this week" shows real eating: the most recent COMPLETE week is shown with its dates shifted.
const doc = (week, days) => ({ v: 1, empty: [], notes: {}, children: Object.fromEntries(days.map((d, i) => { const date = week.slice(0, 8) + String(+week.slice(8) + i).padStart(2, "0"); return ["c_" + date + "_b", { id: "c_" + date + "_b", date, weekday: d, slot: "b", snapshot: { name: "Porridge", kcal: 300 } }]; })) });
const ALL = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

test("unit: the most recent COMPLETE week wins over a newer partial one; shifted onto this week (dates + ids)", () => {
  const flat = { "eat_children:jc:2026-11-15": JSON.stringify(doc("2026-11-15", ALL)), "eat_children:jc:2026-11-22": JSON.stringify(doc("2026-11-22", ALL.slice(0, 3))), "eat_children:becks:2026-11-22": JSON.stringify(doc("2026-11-22", ALL)) };
  const w = pickDemoWeek(flat, "jc");
  expect(w).toMatchObject({ week: "2026-11-15", kind: "children", days: 7 });
  const moved = shiftChildren(JSON.parse(flat[w.key]), "2026-11-15", "2026-11-29");
  expect(Object.keys(moved.children)).toContain("c_2026-11-29_b");
  expect(moved.children["c_2026-11-29_b"].date).toBe("2026-11-29");
  const snap = { ...flat, _demoEatWeek: JSON.stringify(w) };
  const now = new Date(2026, 11, 2, 12);   // Wed 2 Dec → week of Sun 29 Nov
  expect(thisWeekStart(now)).toBe("2026-11-29");
  expect(JSON.parse(demoWeekValue(snap, "eat_children:jc:2026-11-29", "jc", now)).children["c_2026-12-02_b"].weekday).toBe("wednesday");
  expect(demoWeekValue(snap, "eat_children:jc:2026-11-08", "jc", now)).toBeUndefined();             // only THIS week
});

test("the scrub keeps measurements (all history), shop + meal defaults, and marks the demo week", () => {
  const f = makeFixture(), d = JSON.parse(f["dashboard:data"]);
  d.jc.measurements = { waist: [{ wk: 1, v: 100 }, { wk: 20, v: 95 }], chest: [{ wk: 1, v: 110 }] };
  f["dashboard:data"] = JSON.stringify(d);
  f.shop_defaults = JSON.stringify(["Milk", "Eggs"]);
  f["eat_children:jc:2026-11-15"] = JSON.stringify(doc("2026-11-15", ALL));
  const { out } = scrub(f), c = counts(out);
  expect(JSON.parse(out["dashboard:data"]).jc.measurements.waist).toHaveLength(2);
  expect(c.measurements).toBe(2); expect(c.shopDefaults).toBe(1); expect(c.mealDefaults).toBe(1);
  expect(JSON.parse(out._demoEatWeek)).toMatchObject({ week: "2026-11-15", days: 7 }); expect(c.demoEatWeekDays).toBe(7);
});

test("Look around: My Eating this week shows the demo week's food (not empty rows)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ useLookAround: true })));
  await page.goto("./");
  await page.getByTestId("look-around").click();
  await tab(page, "My Eating");
  // the synthetic plan covers only some days: find a day of THIS week with food on it
  let filled = 0;
  for (const d of ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]) {
    await page.getByRole("button", { name: new RegExp("^" + d + "( \\d+)?$") }).first().click();
    await page.waitForTimeout(300);
    filled = await page.getByTestId("picker-trigger").evaluateAll((els) => els.filter((e) => !/^\s*Add /.test(e.innerText)).length);
    if (filled) break;
  }
  expect(filled).toBeGreaterThan(0);
  await page.screenshot({ path: "test-results/v2860-shots/g4-look-around-this-week.png" });
});
