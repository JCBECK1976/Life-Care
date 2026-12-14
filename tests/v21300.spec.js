import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";
import { seedFb, field, accept, stored, E } from "./fbnext-helpers.js";

// v2.130.0 (Architect 13 Dec 22:00, K6): "Use alternative" is removed (JC: nothing visibly happened and it isn't wanted).
// Kept: the boxes pre-filled from the advice, editable; Accept saves exactly what is in the boxes; the alternative stays as
// text. Synthetic data only.
const FACE = (wk) => ({ name: "Face Pull", exType: "weights", status: "consolidating", current: "36kg", reps: "12x3", sets: 3, prog: [E(wk - 3, 32, 12), E(wk - 2, 34, 12), E(wk - 1, 36, 12)] });
const F_REC = { name: "Face Pull", verdict: "Solid.", icon: "arrow", newStatus: "ready to progress", recommendation: "Increase load by 2.5–5%, bring reps back to 10–12×3", alternative: "Stay at 36 kg for one more week at 15×3 — more reps in the bank first", targetWeight: "+2.5–5%", targetReps: "10–12x3" };

test("no 'Use alternative' button; the alternative is still shown as text; the boxes are pre-filled and editable; Accept saves what's in them", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  await seedFb(page, (wk) => [FACE(wk)], [F_REC]);
  await expect(page.getByTestId("fb-use-alt")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Use alternative" })).toHaveCount(0);
  await expect(page.getByTestId("fb-alternative")).toHaveText("Alternative: Stay at 36 kg for one more week at 15×3 — more reps in the bank first");
  await expect(field(page, 0, "m1")).toHaveValue("38");
  await expect(field(page, 0, "m2")).toHaveValue("10");
  await field(page, 0, "m1").fill("36");
  await field(page, 0, "m2").fill("15");
  await expect(accept(page)).toHaveText("Accept 36 kg × 15");
  await page.locator('[id^="rec-0-"]').screenshot({ path: "test-results/v21300-shots/k6-no-use-alternative-360.png" });
  await accept(page).click();
  await expect.poll(async () => (await stored()).next).toMatchObject({ m1: "36", m2: "15" });
  expect(errors).toEqual([]);
});
