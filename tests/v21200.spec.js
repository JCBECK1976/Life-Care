import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";
import { seedFb, box, field, accept, stored, logValues, E } from "./fbnext-helpers.js";

// v2.120.0 (E5, Architect 11 Dec 21:55): one button, not two. The "Set" button beside the "Set my next session" boxes goes;
// Accept saves exactly what is in the boxes, and its label shows it live ("Accept 27.5 kg × 8"). Decline and Undo unchanged.
const PRESS = (wk) => ({ name: "Chest Press", exType: "weights", status: "consolidating", current: "29kg", reps: "12x3", sets: 3, prog: [E(wk - 2, 27, 12), E(wk - 1, 29, 12)] });
const REC = { name: "Chest Press", verdict: "Strong session.", icon: "star", newStatus: "ready to progress", recommendation: "Move up to 31kg for 10 reps", targetWeight: "31kg", targetReps: "10" };

test("E5: no Set button; Accept shows what it will save and follows the boxes as they change", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  await seedFb(page, (wk) => [PRESS(wk)], [REC]);
  await expect(box(page)).toBeVisible();
  await expect(box(page).getByRole("button", { name: "Set", exact: true })).toHaveCount(0);
  await expect(accept(page)).toHaveText("Accept 31 kg × 10");
  await field(page, 0, "m1").fill("30"); await field(page, 0, "m2").fill("11");
  await expect(accept(page)).toHaveText("Accept 30 kg × 11");
  await page.locator('[id^="rec-0-"]').screenshot({ path: "test-results/v21200-shots/e5-accept-label-360.png" });
  await accept(page).click();
  await expect.poll(async () => (await stored()).next).toMatchObject({ m1: "30", m2: "11" });
  await expect(page.getByTestId("ex-headline").first()).toHaveText("Set for this session: 30kg × 11 × 3");
  const { v } = await logValues(page);
  expect(v).toEqual(["30", "11", "30", "11", "30", "11"]);
  expect(errors).toEqual([]);
});

test("E5: an edit far from last time shows the rules' advice as a hint, and Accept still saves exactly the boxes", async ({ page }) => {
  await openApp(page);
  await seedFb(page, (wk) => [PRESS(wk)], [REC]);
  await field(page, 0, "m1").fill("34");
  await expect(box(page).getByTestId("set-next-advice")).toContainText("more");
  await expect(box(page).getByRole("button", { name: "Keep my choice" })).toHaveCount(0);   // a hint, not a second step
  await accept(page).click();
  await expect.poll(async () => (await stored()).next).toMatchObject({ m1: "34", m2: "10" });
});

test("E5: boxes cleared → 'Accept (no target)'; Decline is unchanged", async ({ page }) => {
  await openApp(page);
  await seedFb(page, (wk) => [PRESS(wk)], [REC]);
  await field(page, 0, "m1").fill(""); await field(page, 0, "m2").fill("");
  await expect(accept(page)).toHaveText("Accept (no target)");
  await page.getByRole("button", { name: "Decline", exact: true }).click();
  await expect(page.getByText("Declined — no changes made")).toBeVisible();
  expect((await stored()).next).toBeUndefined();
});
