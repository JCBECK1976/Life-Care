import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";
import { seedFb, field, box, accept, stored, logValues, E } from "./fbnext-helpers.js";

// v2.122.0 (E7, Architect 11 Dec 21:55): the feedback box shows the same fields as the Log form for every exercise type the
// Log supports; Accept writes those fields and the Log pre-fill uses them. One test per type: feedback box → Accept → Log.
const REC = (name, next, extra) => Object.assign({ name, verdict: "Good.", icon: "arrow", newStatus: "ready to progress", recommendation: "Build on it next time", alternative: "", loadChange: "increase", next }, extra || {});
const T = [
  // [type, exercise, logged week (w, r, sets), the Companion's numbers, box labels, box values, Accept label, Log values]
  ["weights", { name: "Chest Press", exType: "weights", current: "40kg", reps: "12x3", sets: 3 }, [40, 12, 3], { weight: 42.5, reps: 10 }, ["Weight (kg)", "Reps"], ["42.5", "10"], "Accept 42.5 kg × 10", ["42.5", "10", "42.5", "10", "42.5", "10"]],
  ["weights by plate", { name: "Lat Pulldown", exType: "weights", current: "Plate 7", reps: "12x3", sets: 3 }, ["Plate 7", 12, 3], { plate: 8, reps: 10 }, ["Plate", "Reps"], ["8", "10"], "Accept Plate 8 × 10", ["8", "10", "8", "10", "8", "10"]],
  ["bodyweight", { name: "Push Ups", exType: "bodyweight", current: "BW", reps: "12x3", sets: 3 }, ["BW", 12, 3], { reps: 14 }, ["Reps"], ["14"], "Accept 14 reps", ["14", "14", "14"]],
  ["timed_hold", { name: "Plank", exType: "timed_hold", current: "BW", reps: "40", sets: 3 }, ["BW", 40, 3], { seconds: 45 }, ["Duration (sec)"], ["45"], "Accept 45 sec", ["45", "45", "45"]],
  ["stretching", { name: "Hamstring Stretch", exType: "stretching", current: "BW", reps: "30", sets: 3 }, ["BW", 30, 3], { seconds: 40 }, ["Duration (sec)"], ["40"], "Accept 40 sec", ["40", "40", "40"]],
  ["cardio", { name: "Exercise Bike", exType: "cardio", current: "20", reps: "8", sets: 1 }, ["20", 8, 1], { minutes: 25, km: 10 }, ["Duration (min)", "Distance (km)"], ["25", "10"], "Accept 25 min · 10 km", ["25", "10"]],
  ["walking", { name: "Brisk Walk", exType: "walking", current: "30", reps: "3", sets: 1 }, ["30", 3, 1], { minutes: 40, km: 3.5 }, ["Duration (min)", "Distance (km)"], ["40", "3.5"], "Accept 40 min · 3.5 km", ["40", "3.5"]],
  ["sports", { name: "Badminton", exType: "sports", current: "60", reps: "", sets: 1 }, ["60", "", 1], { minutes: 75 }, ["Duration (min)"], ["75"], "Accept 75 min", ["75"]],
];
for (const [type, ex, [w, r, n], next, labels, vals, label, logV] of T) {
  test("E7: " + type + " — the box has the Log form's fields, pre-filled from the Companion; Accept → the Log pre-fill", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    const { errors } = await openApp(page);
    await seedFb(page, (wk) => [Object.assign({ status: "consolidating", prog: [E(wk - 1, w, r, n)] }, ex)], [REC(ex.name, next)]);
    expect(await box(page).locator("label").allInnerTexts()).toEqual(labels);
    const ids = labels.length === 2 ? ["m1", "m2"] : [next.reps || next.seconds ? "m2" : "m1"];
    for (let i = 0; i < ids.length; i++) await expect(field(page, 0, ids[i])).toHaveValue(vals[i]);
    await expect(accept(page)).toHaveText(label);
    const hh = await accept(page).evaluate((e) => [e.getBoundingClientRect().height, parseFloat(getComputedStyle(e).lineHeight) || 16]);
    expect(hh[0]).toBeLessThan(hh[1] * 1.5 + 12);                          // the label on one line at 360 px
    await page.locator('[id^="rec-0-"]').screenshot({ path: "test-results/v21220-shots/e7-" + type.replace(/\s+/g, "-") + "-360.png" });
    await accept(page).click();
    await expect.poll(async () => !!(await stored()).next).toBe(true);
    const lv = await logValues(page);
    expect(lv.v).toEqual(logV);
    expect([...new Set(lv.ph)]).toEqual(type === "weights by plate" ? ["Weight", "Reps"] : labels.map((l) => l.replace(/\s*\(.*\)/, "")));   // the Log form's own fields
    expect(errors).toEqual([]);
  });
}

test("E7: cardio advice in words only — time from the advice goes in Duration, never in Distance", async ({ page }) => {
  await openApp(page);
  const ex = { name: "Exercise Bike", exType: "cardio", status: "consolidating", current: "20", reps: "8", sets: 1 };
  const rec = { name: "Exercise Bike", verdict: "Steady.", icon: "arrow", newStatus: "ready to progress", recommendation: "Add 5 minutes", alternative: "", targetWeight: "", targetReps: "25 min" };
  await seedFb(page, (wk) => [Object.assign({ prog: [E(wk - 1, "20", 8, 1)] }, ex)], [rec]);
  await expect(field(page, 0, "m2")).toHaveValue("8");                    // last distance, not "25"
  await expect(field(page, 0, "m1")).toHaveValue("25");
});
